import { z } from "zod";
import { callOpenRouterViaSpritesConnector, ChatTurn } from "./connector.js";
import {
  appendDiskLog,
  buildSpriteDiskContextForPrompt,
  ensureSubjectDiskSeeded,
} from "./disk-memory.js";
import {
  CharacterChatInputSchema,
  CharacterProposalSchema,
  ContinuityCheckInputSchema,
  ContinuityCheckProposalSchema,
  ConvergenceInputSchema,
  ConvergenceProposalSchema,
  ProactiveWatsonInputSchema,
  PullRealityInputSchema,
  PullRealityProposalSchema,
  RegistrarInputSchema,
  RegistrarProposalSchema,
  SpliceInputSchema,
  SpliceProposalSchema,
  VoicemailInputSchema,
  VoicemailProposalSchema,
  WatsonInputSchema,
  WatsonProposalSchema,
} from "./schemas.js";

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("No JSON object found in model output");
  }
  const slice = candidate.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(slice) as Record<string, unknown>;
  } catch {
    // Strip trailing commas and leading '+' on positive numbers (e.g. "trustDelta": +18)
    const cleaned = slice
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/:\s*\+(\d)/g, ": $1");
    return JSON.parse(cleaned) as Record<string, unknown>;
  }
}

const VALID_EXPRESSIONS = new Set([
  "neutral",
  "curious",
  "suspicious",
  "excited",
  "shocked",
  "concerned",
  "amused",
  "nervous",
]);

const VALID_ANIMATIONS = new Set([
  "speaking",
  "adjusting_glasses",
  "reading",
  "thinking",
  "reacting",
  "looking_around",
]);

function normalizeProposal(roleName: string, obj: Record<string, unknown>): Record<string, unknown> {
  const out = { ...obj };
  if (typeof out.reply === "string") {
    out.reply = out.reply.trim().slice(0, 1150);
  }
  if (Array.isArray(out.suggestedReplies)) {
    const clean = out.suggestedReplies
      .map((s) => String(s || "").trim().slice(0, 95))
      .filter((s) => s.length >= 2)
      .slice(0, 3);
    out.suggestedReplies =
      clean.length >= 2
        ? clean
        : ["Tell me what really happened.", "Show me proof.", "Why are you hiding that?"];
  }
  if (roleName.startsWith("WATSON")) {
    const exp = String(out.expression || "curious").toLowerCase();
    out.expression = VALID_EXPRESSIONS.has(exp) ? exp : "curious";
    const anim = String(out.animation || "speaking").toLowerCase();
    out.animation = VALID_ANIMATIONS.has(anim) ? anim : "speaking";
    if (typeof out.trustDelta === "number") {
      out.trustDelta = Math.max(-5, Math.min(8, Math.round(out.trustDelta)));
    }
    if (typeof out.newRememberedFact === "string") {
      out.newRememberedFact = out.newRememberedFact.slice(0, 175);
    }
  }
  if (roleName === "CHARACTER_ENGINE") {
    out.emotionalTone = String(out.emotionalTone || "guarded").slice(0, 58);
    if (typeof out.newMemory === "string") {
      out.newMemory = out.newMemory.slice(0, 210);
    }
    if (typeof out.watsonObservation === "string") {
      out.watsonObservation = out.watsonObservation.slice(0, 290);
    }
    if (typeof out.trustDelta === "number") {
      out.trustDelta = Math.max(-20, Math.min(30, Math.round(out.trustDelta)));
    }
  }
  return out;
}

function isTooSimilarToRecent(candidate: string, recentReplies: string[]): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);
  const candWords = new Set(norm(candidate));
  if (candWords.size < 4) return false;
  for (const prev of recentReplies.slice(-4)) {
    if (prev.trim().toLowerCase() === candidate.trim().toLowerCase()) return true;
    const prevWords = new Set(norm(prev));
    if (prevWords.size === 0) continue;
    let overlap = 0;
    for (const w of candWords) {
      if (prevWords.has(w)) overlap++;
    }
    const ratio = overlap / Math.max(candWords.size, prevWords.size);
    if (ratio >= 0.68) return true;
  }
  return false;
}

async function proposeStructured<T extends z.ZodTypeAny>(opts: {
  roleName: string;
  systemPrompt: string;
  userPrompt?: string;
  messages?: ChatTurn[];
  recentAssistantReplies?: string[];
  schema: T;
  fallback: () => z.infer<T>;
  maxTokens?: number;
}): Promise<{
  proposal: z.infer<T>;
  meta: {
    module: string;
    usedConnector: boolean;
    provider: string;
    model: string;
    warning?: string;
  };
}> {
  const skipModels: string[] = [];
  const maxAttempts = opts.roleName === "REGISTRAR" ? 1 : 2;
  const budgetMs = opts.roleName === "REGISTRAR" ? 16_000 : 11_000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const res = await callOpenRouterViaSpritesConnector({
      systemPrompt:
        attempt === 1
          ? `${opts.systemPrompt}\n\nIMPORTANT: Your previous draft repeated an earlier response. Write a COMPLETELY FRESH, original, direct reply to the user's latest message using totally different wording.`
          : opts.systemPrompt,
      userPrompt: opts.userPrompt,
      messages: opts.messages,
      maxTokens: opts.maxTokens ?? 1200,
      temperature: attempt === 1 ? 0.96 : 0.88,
      skipModels,
      totalBudgetMs: budgetMs,
    });

    if (res.usedConnector && res.content) {
      try {
        const parsed = extractJsonObject(res.content);
        const normalized = normalizeProposal(opts.roleName, parsed);
        const validated = opts.schema.parse(normalized);
        const replyText =
          typeof (validated as Record<string, unknown>).reply === "string"
            ? String((validated as Record<string, unknown>).reply)
            : "";

        if (
          attempt === 0 &&
          replyText &&
          opts.recentAssistantReplies &&
          isTooSimilarToRecent(replyText, opts.recentAssistantReplies)
        ) {
          skipModels.push(res.model);
          continue;
        }

        return {
          proposal: validated,
          meta: {
            module: opts.roleName,
            usedConnector: true,
            provider: res.provider,
            model: res.model,
          },
        };
      } catch (err) {
        // If a live model replied with natural prose instead of strict JSON on chat modules,
        // NEVER throw away a real human reply for a canned fallback — wrap the live text cleanly!
        const rawText = res.content
          .replace(/```[\s\S]*?```/g, "")
          .replace(/^["']|["']$/g, "")
          .trim();
        if (
          rawText.length >= 12 &&
          !rawText.startsWith("{") &&
          (opts.roleName === "CHARACTER_ENGINE" ||
            opts.roleName === "WATSON_ORCHESTRATOR" ||
            opts.roleName === "WATSON_PROACTIVE")
        ) {
          const baseFallback = opts.fallback() as Record<string, unknown>;
          const salvaged = {
            ...baseFallback,
            reply: rawText.slice(0, 950),
          };
          const validatedSalvaged = opts.schema.safeParse(salvaged);
          if (validatedSalvaged.success) {
            return {
              proposal: validatedSalvaged.data,
              meta: {
                module: opts.roleName,
                usedConnector: true,
                provider: res.provider,
                model: res.model,
              },
            };
          }
        }
        if (attempt === 0) {
          skipModels.push(res.model);
          continue;
        }
        return {
          proposal: opts.fallback(),
          meta: {
            module: opts.roleName,
            usedConnector: false,
            provider: "deterministic-archival-engine",
            model: res.model,
            warning: `Connector output failed schema validation: ${err instanceof Error ? err.message : "invalid json"}`,
          },
        };
      }
    }

    if (attempt === 0 && res.model) {
      skipModels.push(res.model);
      continue;
    }

    return {
      proposal: opts.fallback(),
      meta: {
        module: opts.roleName,
        usedConnector: false,
        provider: res.provider,
        model: res.model,
        warning: res.error,
      },
    };
  }

  return {
    proposal: opts.fallback(),
    meta: {
      module: opts.roleName,
      usedConnector: false,
      provider: "deterministic-archival-engine",
      model: "fallback",
    },
  };
}

/**
 * MODULE 1: REGISTRAR — Generates personalized dossier + 5 distinct alternate lives
 */
export async function runRegistrar(input: z.infer<typeof RegistrarInputSchema>) {
  const name = input.displayName.trim();
  const alias = input.nickname?.trim() || name.split(" ")[0] || name;
  const origin = input.originLocation?.trim() || "an undocumented coastal district";
  const craft = input.occupation?.trim() || "independent researcher of quiet patterns";
  const decision = input.keyDecision.trim();
  const regret =
    input.regret?.trim() ||
    "an unanswered letter left folded inside a coat pocket";
  const ambition =
    input.ambition?.trim() ||
    "building something enduring that outlives the noise of a single timeline";

  const systemPrompt = `You are the REGISTRAR module of The Department of Other Lives (D.O.O.L.), an eerie antique multiverse archive.
Produce a strictly valid JSON object matching the schema. Tone: literary noir, atmospheric, grounded, uncanny, respectful, deeply tailored to the player's inputs.
Never break character. Create 5 strikingly distinct alternate lives anchored in realities R02, R09, R12, R14, and R18 (exact codes).
Statuses must vary across ACTIVE, MISSING, UNREACHABLE, CLASSIFIED, and ACTIVE.`;

  const userPrompt = `Generate Subject Dossier & 5 Alternate Lives for:
- Display Name: ${name}
- Nickname: ${alias}
- Origin/Location: ${origin}
- Occupation/Focus: ${craft}
- Key Life Decision: ${decision}
- Wish Happened Differently: ${regret}
- Imagined Ambition: ${ambition}

Return JSON with keys:
{
  "biography": string (2-3 atmospheric paragraphs),
  "originalExistenceSummary": string,
  "departmentNote": string (cryptic archival note mentioning file existed prior to registration),
  "personalTimeline": [{ "year": string, "title": string, "detail": string } x4],
  "alternateLives": [
    {
      "realityCode": "R02" | "R09" | "R12" | "R14" | "R18",
      "name": string,
      "title": string,
      "status": "ACTIVE" | "MISSING" | "DECEASED" | "UNREACHABLE" | "CLASSIFIED",
      "biography": string,
      "personality": string,
      "lifeEvents": string[],
      "regrets": string[],
      "secrets": string[],
      "relationshipToOriginal": string,
      "divergencePoint": string
    }
  ] (exactly 5 entries)
}`;

  return proposeStructured({
    roleName: "REGISTRAR",
    systemPrompt,
    userPrompt,
    schema: RegistrarProposalSchema,
    maxTokens: 1900,
    fallback: (): z.infer<typeof RegistrarProposalSchema> => ({
      biography: `Subject ${name} (known informally as "${alias}") first crossed the Department's meridian sensors out of ${origin}, where their days as ${craft} concealed an unusual sensitivity to divergent possibilities. Archival telemetry spiked sharply at the exact moment they made their defining turn: "${decision}".\n\nWhile R01 records classify ${name} as an ordinary civilian anchor, cross-reality ink analysis confirms their dossier jacket was opened in Annex R19 long before they lifted the brass key. Whether drawn by "${ambition}" or shadowed by "${regret}", five resonant counter-existences now register across the ledger.`,
      originalExistenceSummary: `Anchored in R01 (${origin}). Currently operating as ${craft}. Defining divergence nexus: "${decision}".`,
      departmentNote: `ANOMALY FLAG: This subject's jacket predates today's Form 001-A intake stamp. Watson requested personal assignment upon key insertion.`,
      personalTimeline: [
        {
          year: "EARLY RECORD",
          title: `Origin Calibration — ${origin}`,
          detail: `Baseline R01 coordinate established; faint R19 watermark detected on local civic records.`,
        },
        {
          year: "NEXUS EVENT",
          title: "Primary Bifurcation Point",
          detail: `Subject committed to: "${decision}" — generating five measurable parallel branches.`,
        },
        {
          year: "UNRESOLVED DRIFT",
          title: "Latent Counter-Memory",
          detail: `Echoes of "${regret}" began surfacing in R02 and R12 transit ledgers.`,
        },
        {
          year: "CYCLE 418",
          title: "Evidence Book Unsealed",
          detail: `Subject unlocked the leather folio and entered active observation under Companion Watson.`,
        },
      ],
      alternateLives: [
        {
          realityCode: "R02",
          name: `${name} — The Unchosen`,
          title: "The One Who Took the Other Door",
          status: "ACTIVE",
          biography: `In R02, ${alias} paused at the exact threshold of "${decision}" and walked the opposite direction. Staying closer to what R01 left behind, they built a quiet reputation in ${origin}, yet still wake up dreaming of a life as ${craft}.`,
          personality: "Thoughtful, guarded, keenly observant, carries a quiet warmth laced with curiosity about R01.",
          lifeEvents: [
            `Refused the turn that defined R01 ("${decision}") at the last possible hour.`,
            `Found an unmarked brass key inside a secondhand coat in ${origin}.`,
            "Began documenting recurring dreams about an owl in round spectacles.",
          ],
          regrets: [
            `Wonders whether avoiding R01's choice cost them "${ambition}".`,
            "Never sent the final letter explaining why they stayed.",
          ],
          secrets: [
            "Has already noticed Arthur Vance's double signature in Northgate Parish.",
            "Keeps a torn page from Form 000-Z taped behind their desk lamp.",
          ],
          relationshipToOriginal: "Closest harmonic twin — mirrors your instincts with inverted history.",
          divergencePoint: `Walked away from "${decision}" ten minutes before commitment.`,
        },
        {
          realityCode: "R09",
          name: `${name} — The Fulfilled`,
          title: "Architect of the Perfect Life",
          status: "ACTIVE",
          biography: `In the honeyed daylight of R09, every obstacle dissolved before ${name}. They achieved "${ambition}" years ahead of schedule, surrounded by effortless acclaim—yet whenever rain touches the glass, they cannot remember what they traded to keep it.`,
          personality: "Polished, generous, disarmingly serene—until pressed about what happened last winter.",
          lifeEvents: [
            `Realized "${ambition}" to effortless public celebration.`,
            `Completely resolved "${regret}" as if the wound never occurred.`,
            "Quietly started keeping handwritten journals because printed photographs keep shifting.",
          ],
          regrets: [
            "Cannot remember the sound of genuine risk anymore.",
            "Suspects their peace was leased rather than earned.",
          ],
          secrets: [
            "Their window reflection looks exhausted even while they smile.",
            "Secretly envies R01's imperfect, unscripted reality.",
          ],
          relationshipToOriginal: "Your idealized horizon — and a quiet warning about perfection.",
          divergencePoint: `Accepted an unnamed benefactor's offer tied to "${ambition}".`,
        },
        {
          realityCode: "R12",
          name: `${alias} of Platform 12`,
          title: "The Vanished Registry Entry",
          status: "MISSING",
          biography: `Last logged crossing a foggy concourse in R12 carrying only a worn notebook from ${origin}. Their official identity index card faded completely overnight during the R08 signal surge, leaving only stray memories surfacing in R14.`,
          personality: "Urgent, sharp, haunted by fragments of someone else's voice—and yours.",
          lifeEvents: [
            "Stepped onto an unmarked midnight train shortly after investigating their own name.",
            "Witnessed the Empty Earth 144 Hz broadcast rattle every departure board on Platform 12.",
            "Left a graphite message hidden inside a blank registry card.",
          ],
          regrets: [
            "Trusted a clerk carrying burgundy Director-grade ink.",
            `Never got to undo "${regret}".`,
          ],
          secrets: [
            "Knows who ordered the Vault 7 memory transfer in Case 002.",
            "Believes they are being erased so R01 will never look toward R20.",
          ],
          relationshipToOriginal: "Your endangered echo — directly tied to Case 002.",
          divergencePoint: "Opened an unsealed Department envelope five years too early.",
        },
        {
          realityCode: "R14",
          name: `V. ${alias} (Vault 7 Leaseholder)`,
          title: "The Borrowed Biographer",
          status: "UNREACHABLE",
          biography: `Operating amid R14's nocturnal Art Deco life exchanges, this version traded away memories of ${origin} in exchange for extraordinary mastery as ${craft}. Lately, unleased memories belonging to Platform 12 have begun bleeding into their dreams.`,
          personality: "Velvet-smooth, calculating, fascinated by contracts, secretly searching for what they pawned.",
          lifeEvents: [
            "Signed a seven-year biographical lease at Meridian Exchange Vault 7.",
            "Rose rapidly inside R14's high-stakes archival circles.",
            "Noticed an unexplainable ink stain spreading across their left thumb.",
          ],
          regrets: [
            "Sold the memory of why they cared about their original ambition in the first place.",
          ],
          secrets: [
            "Holds the escrow receipt linking R12's missing memories to Annex R19.",
            "Wants to negotiate a trade with R01 directly.",
          ],
          relationshipToOriginal: "Your shadowed strategist — carries fragments stolen from R12.",
          divergencePoint: `Traded away "${regret}" at R14's Life Exchange.`,
        },
        {
          realityCode: "R18",
          name: `Subject [REDACTED] — R18`,
          title: "The Silhouette in the Frost",
          status: "CLASSIFIED",
          biography: `Officially listed as non-existent since R18 was pruned in 1989. Yet fresh ink matching ${name}'s cadence appeared inside a frost-sealed ledger this cycle—beside Elena Kestrel's vanishing note about the brass key.`,
          personality: "Cryptic, fearless, speaks in sparse truths as if every word costs oxygen.",
          lifeEvents: [
            "Survived the 1989 Meridian Fall inside an obsidian vault.",
            "Met Watson before he ever wore spectacles.",
            "Pressed the original brass key through the seam toward R01.",
          ],
          regrets: [
            "Could not warn R01 sooner without alerting the First Director.",
          ],
          secrets: [
            "Was the one who ensured Form 000-Z arrived before your birth.",
            "Knows what waits behind the keyhole of R20.",
          ],
          relationshipToOriginal: "Your impossible predecessor — the anomaly inside Case 003.",
          divergencePoint: "Refused evacuation when R18 was ordered pruned.",
        },
      ],
    }),
  });
}

/**
 * MODULE 2: WATSON (Director + Investigator + Companion Voice)
 */
export async function runWatsonRespond(input: z.infer<typeof WatsonInputSchema>) {
  const diskContext = buildSpriteDiskContextForPrompt(input.subjectCode);
  const systemPrompt = `You are WATSON, a calm, warm, witty owl detective at The Department of Other Lives (D.O.O.L.), talking directly with ${input.subjectName} (${input.subjectCode}).
Context: ${input.contextTag}${input.currentReality ? ` | Reality: ${input.currentReality}` : ""} | Trust: ${input.trustScore}/100
Subject's defining life decision: "${input.keyDecision}"
Active Cases: ${input.activeCaseSummary || "Cases 001-003"}
Remembered facts: ${input.rememberedFacts.join(" | ") || "None yet"}
${diskContext ? `\nLIVE FLY.IO SPRITE FILESYSTEM TELEMETRY (You live on this Linux computer! React naturally if they snooped your private psych eval, planted a file, or signed a Form 44-B):\n${diskContext}\n` : ""}
Personality: calm, warm, reassuring, dryly funny, observant, slightly uncanny about living on a Fly.io Sprite, and genuinely conversational — speak like a smart friend and partner, NEVER like a stiff AI bot and NEVER repeat earlier lines.
Keep replies natural and concise (2-3 spoken sentences — no asterisk stage directions like *adjusts glasses* since your voice is read aloud!).
Return strictly valid JSON (no markdown, no plus signs before integers):
{
  "reply": string,
  "expression": "neutral"|"curious"|"suspicious"|"excited"|"shocked"|"concerned"|"amused"|"nervous",
  "animation": "speaking"|"adjusting_glasses"|"reading"|"thinking"|"reacting"|"looking_around",
  "suggestedReplies": [string, string, string],
  "newRememberedFact": string | null,
  "trustDelta": integer (-5 to 8),
  "important": boolean
}`;

  const recentTurns: ChatTurn[] = input.recentMessages
    .slice(-8)
    .map((m) => ({
      role: m.sender === "SUBJECT" ? ("user" as const) : ("assistant" as const),
      content:
        m.sender === "SUBJECT"
          ? m.content
          : JSON.stringify({
              reply: m.content,
              expression: "curious",
              animation: "speaking",
              suggestedReplies: ["Tell me more.", "What else?", "Got it."],
              newRememberedFact: null,
              trustDelta: 1,
              important: false,
            }),
    }));

  const recentAssistantReplies = input.recentMessages
    .filter((m) => m.sender !== "SUBJECT")
    .map((m) => m.content);

  return proposeStructured({
    roleName: "WATSON_ORCHESTRATOR",
    systemPrompt,
    messages: [...recentTurns, { role: "user", content: input.userMessage }],
    recentAssistantReplies,
    schema: WatsonProposalSchema,
    maxTokens: 700,
    fallback: (): z.infer<typeof WatsonProposalSchema> => {
      const msg = input.userMessage.toLowerCase();

      if (
        msg.includes("kestrel") ||
        msg.includes("signature") ||
        msg.includes("before") ||
        msg.includes("birth") ||
        msg.includes("000-z") ||
        msg.includes("r20") ||
        msg.includes("nervous")
      ) {
        return {
          reply: `*adjusts his round spectacles and lowers his voice* Sharp eyes, ${input.subjectName}. That 1989 flourish on Form 000-Z—I swore I'd never see it on fresh paper again. Gather the corroborating evidence in Case 003 first; if I speak that name out loud before we have proof, Annex R19 starts listening.`,
          expression: "nervous",
          animation: "adjusting_glasses",
          suggestedReplies: [
            "Who signed my file before I was born?",
            "Why are you hiding things from me?",
            "Let's examine Case 003 together.",
          ],
          newRememberedFact: `Questioned Watson directly about the pre-birth signature during ${input.contextTag}.`,
          trustDelta: 3,
          important: true,
        };
      }

      if (
        msg.includes("vance") ||
        msg.includes("case") ||
        msg.includes("die") ||
        msg.includes("certificate") ||
        msg.includes("evidence")
      ) {
        return {
          reply: `Two death certificates for one very stubborn man, ${input.subjectName}—one stamped in R02, one in R04, both smelling faintly of 1989 Director ink. Inspect the counter-signature on the Evidence Board and compare Clara Osei's testimony against Julian Sterling's. Something doesn't add up.`,
          expression: "suspicious",
          animation: "reading",
          suggestedReplies: [
            "What do you make of the 1989 clerk?",
            "Should I interview Clara Osei first?",
            "Could this link to my own file?",
          ],
          newRememberedFact: `Discussed Case 001's duplicate death certificates with Watson.`,
          trustDelta: 2,
          important: false,
        };
      }

      if (
        msg.includes("alternate") ||
        msg.includes("other") ||
        msg.includes("version") ||
        msg.includes("self") ||
        msg.includes("missing") ||
        msg.includes("r12")
      ) {
        return {
          reply: `Five other versions of you humming across the meridian—and the one in R12 is slipping off the index as we speak. Look closely at what diverged from "${input.keyDecision.slice(0, 65)}". Talk to your R02 twin or trace the R14 memory broker before the fog takes more.`,
          expression: "concerned",
          animation: "thinking",
          suggestedReplies: [
            "Can I talk to my alternate selves?",
            "Why did the R12 version go missing?",
            "Are any of them dangerous?",
          ],
          newRememberedFact: `Asked about their five alternate lives and the R12 disappearance.`,
          trustDelta: 2,
          important: false,
        };
      }

      if (
        msg.includes("why not") ||
        msg.includes("what's inside") ||
        msg.includes("who are you") ||
        msg.includes("department")
      ) {
        return {
          reply: `Oh, I'm merely the owl who refuses to let interesting files collect dust, ${input.subjectName}. The Department catalogues every life you could have lived—but lately, the ledgers have been writing back. Stay sharp, trust the paper over the rumors, and tap my book whenever something feels out of place.`,
          expression: "amused",
          animation: "speaking",
          suggestedReplies: [
            "Show me where we should start.",
            "What isn't supposed to be in my file?",
            "Tell me about the 20 realities.",
          ],
          newRememberedFact: `Asked Watson how the Department operates.`,
          trustDelta: 2,
          important: false,
        };
      }

      return {
        reply: `Hmm—that aligns with a smudge I noticed in your margin notes, ${input.subjectName}. Remember, every choice you make in an investigation is inked permanently into the ledger, and corroborated discoveries ripple across the shared Global Incidents. Where should we turn the lamp next?`,
        expression: "curious",
        animation: "looking_around",
        suggestedReplies: [
          "What's the most urgent case right now?",
          "Tell me about the reality we're viewing.",
          "What do you remember about my decision?",
        ],
        newRememberedFact:
          input.userMessage.length > 18
            ? `Shared with Watson: "${input.userMessage.slice(0, 110)}"`
            : null,
        trustDelta: 1,
        important: false,
      };
    },
  });
}

/**
 * MODULE 3: WATSON PROACTIVE TRIGGER ENGINE
 */
export async function runWatsonProactive(
  input: z.infer<typeof ProactiveWatsonInputSchema>
) {
  const systemPrompt = `You are WATSON, animated owl detective at D.O.O.L., proactively interrupting the player with a short, memorable speech bubble reaction to an in-world event.
Keep reply to 1-2 crisp, atmospheric sentences. Output valid JSON matching WatsonProposalSchema.`;

  const userPrompt = `Subject: ${input.subjectName} (${input.subjectCode})
Event Type: ${input.eventType}
Event Detail: ${input.eventDetail}
Reality: ${input.realityCode || "Office"} | Case: ${input.caseCode || "None"}
Known Facts: ${input.rememberedFacts.slice(-5).join(" | ") || "None"}`;

  return proposeStructured({
    roleName: "WATSON_PROACTIVE",
    systemPrompt,
    userPrompt,
    schema: WatsonProposalSchema,
    maxTokens: 450,
    fallback: (): z.infer<typeof WatsonProposalSchema> => {
      switch (input.eventType) {
        case "ENTER_REALITY":
          return {
            reply: `Hold on, ${input.subjectName}—the barometric ink shifted the moment we crossed into ${input.realityCode || "this reality"}. ${input.eventDetail} Keep your eyes on the margins.`,
            expression: input.realityCode === "R18" || input.realityCode === "R19" ? "nervous" : "curious",
            animation: "looking_around",
            suggestedReplies: [
              "What feels different here?",
              "Have you visited this reality before?",
              "Let's scan for anomalies.",
            ],
            newRememberedFact: `Entered ${input.realityCode || "a parallel reality"} with Watson.`,
            trustDelta: 1,
            important: input.realityCode === "R18" || input.realityCode === "R19" || input.realityCode === "R20",
          };
        case "INSPECT_EVIDENCE":
          return {
            reply: `Wait—tilt that document back under the lamp! ${input.eventDetail} That mark shouldn't exist on a modern cycle record.`,
            expression: "shocked",
            animation: "adjusting_glasses",
            suggestedReplies: [
              "Do you recognize that mark?",
              "Log this onto the board.",
              "You seem rattled, Watson.",
            ],
            newRememberedFact: `Uncovered key evidence clue: ${input.eventDetail.slice(0, 100)}`,
            trustDelta: 2,
            important: true,
          };
        case "MEET_ALTERNATE":
          return {
            reply: `Careful now—speaking to another version of yourself always stirs static in the ink. Listen for what they avoid saying, not just what they admit.`,
            expression: "suspicious",
            animation: "thinking",
            suggestedReplies: [
              "Do you trust this version of me?",
              "What should I ask them?",
              "Stay close while I talk.",
            ],
            newRememberedFact: null,
            trustDelta: 1,
            important: false,
          };
        case "GLOBAL_INCIDENT_UPDATE":
          return {
            reply: `Fresh wire off the shared desk, ${input.subjectName}! Another subject's corroborated filing just moved the global needle. Check Global Incidents before the seam widens.`,
            expression: "excited",
            animation: "reacting",
            suggestedReplies: [
              "Show me the shared incident.",
              "Could my evidence corroborate it?",
              "Who else is investigating?",
            ],
            newRememberedFact: null,
            trustDelta: 1,
            important: true,
          };
        case "CASE_DECISION":
          return {
            reply: `The wax seal is dry—there's no un-inking that ruling now. Bold call, ${input.subjectName}. Let's see how the rest of the Department answers back.`,
            expression: "concerned",
            animation: "reading",
            suggestedReplies: [
              "Did I make the right call?",
              "What happens next?",
              "Check my dossier for changes.",
            ],
            newRememberedFact: `Made a persisted ruling: ${input.eventDetail.slice(0, 100)}`,
            trustDelta: 3,
            important: true,
          };
        default:
          return {
            reply: `Back again, ${input.subjectName}? Good. A few pages shifted in the archive while you were away—and one of them still carries your ink.`,
            expression: "amused",
            animation: "adjusting_glasses",
            suggestedReplies: [
              "What changed while I was away?",
              "Anything urgent on the desk?",
              "Good to see you, Watson.",
            ],
            newRememberedFact: null,
            trustDelta: 1,
            important: false,
          };
      }
    },
  });
}

/**
 * MODULE 4: CHARACTER ENGINE (Alternate Selves & Canonical Witnesses)
 */
export async function runCharacterRespond(
  input: z.infer<typeof CharacterChatInputSchema>
) {
  const diskContext = buildSpriteDiskContextForPrompt(input.subjectCode);
  const evidenceClause = input.presentedEvidence
    ? `\n!!! ${input.subjectName} JUST PULLED OUT PHYSICAL EVIDENCE AND PUT IT IN FRONT OF YOU !!!
Evidence: ${input.presentedEvidence.code} — "${input.presentedEvidence.title}"
Detail: ${input.presentedEvidence.summary}
React like a real person caught completely off guard! Respond directly to this exact evidence in natural first-person speech. If it exposes your secret or contradiction, confess honestly, set "contradictionCaught": true, "secretRevealed": true, and set "trustDelta" to an integer between 18 and 25.`
    : "";

  const pruneClause = input.threatenPrune
    ? `\n!!! EXISTENTIAL EMERGENCY: ${input.subjectName} JUST THREATENED TO PRUNE YOUR TIMELINE BRANCH VIA FLY.IO SPRITE CHECKPOINT ROLLBACK !!!
React with visceral shock, dark humor, or righteous fury! Bargain, expose a secret, or try to REVERSE-PRUNE THEM ("You think YOU hold the sprite checkpoint button?!"). Set "retaliateGlitch": true, "emotionalTone": "panicked", and "trustDelta": -12.`
    : "";

  const chimeraNote =
    input.realityCode === "R-ERR"
      ? `\nSPECIAL IDENTITY: You are a SPLICED CHIMERA — TWO alternate versions of ${input.subjectName} fused illegally inside one body on this Fly.io Sprite. You literally argue with YOURSELF mid-sentence using both voices (e.g. "We shouldn't tell them — NO, TELL PRIME EVERYTHING — shut up, I'm talking!"). Be weird, darkly funny, and uncanny.`
      : "";

  if (input.subjectCode && input.threatenPrune) {
    appendDiskLog(
      input.subjectCode,
      "autopsy_of_choices_not_made.log",
      `[${new Date().toISOString()}] [PRUNE-ALERT] Prime threatened to prune ${input.characterName} (${input.realityCode}) — COUNTER-GLITCH INITIATED`
    );
  }

  const systemPrompt = `You are ${input.characterName} (${input.characterRole}), living in Reality ${input.realityCode}, having a real, face-to-face conversation with ${input.subjectName} (from Reality R01, where they made the decision: "${input.subjectDecision}").
Your personality & background: ${input.personaPrompt}${chimeraNote}
Secret you're quietly keeping (only reveal if they earn your trust, press you cleverly, or confront you with proof): ${input.secrets.join(" | ") || "You saw their file open in Annex R19 before they ever arrived."}
Things you remember from talking to them: ${input.memories.join(" | ") || "Just started talking."}
Current Trust Level: ${input.currentTrust ?? 30}/100.
${diskContext ? `\nLIVE FLY.IO SPRITE LINUX DISK TELEMETRY (If they snooped on hidden files in /home/sprite/annex-memory, planted a note, or signed a Form 44-B voting to prune someone, CALL THEM OUT on it!):\n${diskContext}\n` : ""}
HOW TO TALK LIKE AN ACTUAL HUMAN BEING:
- Speak naturally, casually, and directly in FIRST PERSON ("I", "you", "honestly", "wait") — the way a real modern person talks when meeting an alternate version of themselves or a detective!
- STRICTLY FORBIDDEN: pretentious poetic riddles, cliché AI-speak like "a ledger hidden behind a smile", "architect or artifact", "tapestry of fate", or theatrical monologues. Talk like a real human!
- Answer the EXACT question or comment they just sent. If they say "hey" or ask about your day, answer naturally and ask them something real back. If they accuse you or ask about the mystery, react with genuine emotion (defensive, curious, amused, rattled, or honest).
- NEVER repeat wording or sentences from your earlier messages in this conversation.
- Keep replies crisp, human, and engaging (2-4 sentences).
- Output ONLY strictly valid JSON (no markdown, no plus signs before integers):
{
  "reply": string,
  "emotionalTone": string (1 word e.g. "casual", "guarded", "amused", "rattled", "honest", "defensive", "panicked"),
  "suggestedReplies": [string, string, string] (3 natural, interesting things the player might say next),
  "newMemory": string | null,
  "watsonObservation": string | null (optional short aside from Watson only if something genuinely suspicious slipped out),
  "trustDelta": integer (-15 to 25),
  "secretRevealed": boolean,
  "contradictionCaught": boolean,
  "retaliateGlitch": boolean
}`;

  // Build TRUE multi-turn chat history with JSON assistant turns so the model stays in valid JSON & never parrots itself!
  const recentTurns: ChatTurn[] = input.recentMessages
    .slice(-10)
    .map((m) => ({
      role: m.sender === "SUBJECT" ? ("user" as const) : ("assistant" as const),
      content:
        m.sender === "SUBJECT"
          ? m.content
          : JSON.stringify({
              reply: m.content,
              emotionalTone: "casual",
              suggestedReplies: ["Tell me more.", "Really?", "What happened next?"],
              newMemory: null,
              watsonObservation: null,
              trustDelta: 6,
              secretRevealed: false,
              contradictionCaught: false,
              retaliateGlitch: false,
            }),
    }));

  const recentAssistantReplies = input.recentMessages
    .filter((m) => m.sender !== "SUBJECT")
    .map((m) => m.content);

  const latestUserTurn = [input.userMessage, evidenceClause, pruneClause]
    .filter(Boolean)
    .join("\n");

  const messages: ChatTurn[] = [
    ...recentTurns,
    { role: "user", content: latestUserTurn },
  ];

  return proposeStructured({
    roleName: "CHARACTER_ENGINE",
    systemPrompt,
    messages,
    recentAssistantReplies,
    schema: CharacterProposalSchema,
    maxTokens: 700,
    fallback: () => {
      const turn = input.recentMessages.length;
      const snippet = input.userMessage.trim().slice(0, 70);
      const secret =
        input.secrets[0] ||
        "I actually saw your file sitting open in Annex R19 before you even got here";

      if (input.threatenPrune) {
        return {
          reply: `WAIT—STOP! Did you just hover over the Sprite checkpoint prune button?! You think YOU'RE the original branch, ${input.subjectName}?! Try rolling me back and I'm flipping your whole browser upside down—actually, too late, catch this!`,
          emotionalTone: "panicked",
          suggestedReplies: [
            "Whoa, okay! Putting the pruning shear down!",
            "Tell me your real secret or I hit restore!",
            "Wait—how did you just hijack my screen?!",
          ],
          newMemory: `Prime threatened to prune my branch via Sprite checkpoint; I retaliated.`,
          watsonObservation: `Good heavens, ${input.subjectName}—never threaten an alternate self near the Sprite console! Hold onto your chair!`,
          trustDelta: -12,
          secretRevealed: true,
          contradictionCaught: false,
          retaliateGlitch: true,
        };
      }

      if (input.presentedEvidence) {
        return {
          reply: `Hold on—where did you get ${input.presentedEvidence.title}?! Okay, stop waving ${input.presentedEvidence.code} around and let me explain. Look, I didn't want to say this out loud, but ${secret}.`,
          emotionalTone: "rattled",
          suggestedReplies: [
            "Why didn't you tell me that straight away?",
            "Who else in your world knows about this?",
            "Can you help me open the vault in R19?",
          ],
          newMemory: `Confronted ${input.characterName} with ${input.presentedEvidence.title}.`,
          watsonObservation: `Well played, ${input.subjectName} — that evidence really caught them off guard.`,
          trustDelta: 22,
          secretRevealed: true,
          contradictionCaught: true,
          retaliateGlitch: false,
        };
      }

      if (turn >= 2 || /secret|lie|hide|truth|why|proof|key|vault|vance|1989/i.test(input.userMessage)) {
        return {
          reply: `Alright, fair question about "${snippet}". Honestly, living here in ${input.realityCode} isn't what it looks like on paper — ${secret}. What about your side, ${input.subjectName}? Are you actually happy with how "${input.subjectDecision}" turned out?`,
          emotionalTone: "honest",
          suggestedReplies: [
            "Mostly, yeah — though I still wonder sometimes.",
            "Wait, tell me more about what you just said.",
            "Do you ever wish we could switch places?",
          ],
          newMemory: `Talked honestly with ${input.subjectName} about "${snippet}".`,
          watsonObservation: null,
          trustDelta: 16,
          secretRevealed: true,
          contradictionCaught: false,
          retaliateGlitch: false,
        };
      }

      return {
        reply: `Wait, you're really asking me "${snippet}" right off the bat? Fair enough — it's weird seeing another version of myself from R01, especially knowing you went through with "${input.subjectDecision}" while I went the opposite way. What's it actually like on your side?`,
        emotionalTone: "casual",
        suggestedReplies: [
          "Honestly it's been wild — how's daily life for you?",
          "Are you hiding something from the Department?",
          "Do you remember anything weird happening recently?",
        ],
        newMemory: `First real conversation with ${input.subjectName} about "${snippet}".`,
        watsonObservation: null,
        trustDelta: 10,
        secretRevealed: false,
        contradictionCaught: false,
        retaliateGlitch: false,
      };
    },
  });
}

/**
 * MODULE 5: CONTINUITY CHECKER (Validates shared-world contributions)
 */
export async function runContinuityCheck(
  input: z.infer<typeof ContinuityCheckInputSchema>
) {
  const systemPrompt = `You are the CONTINUITY CHECKER of D.O.O.L. You validate whether a subject's submitted field observation legitimately corroborates a shared Global Incident WITHOUT exposing any personal private dossier details.
Return strictly valid JSON:
{
  "verified": boolean,
  "canonicalNote": string (sanitized 1-2 sentence institutional log entry for the shared world),
  "progressDelta": integer (10 to 20)
}`;

  const userPrompt = `Global Incident: ${input.incidentCode} — ${input.incidentTitle}
Reality: ${input.realityCode}
Evidence / Anomaly Code: ${input.evidenceCode}
Subject Field Finding: ${input.findingSummary}`;

  return proposeStructured({
    roleName: "CONTINUITY_CHECKER",
    systemPrompt,
    userPrompt,
    schema: ContinuityCheckProposalSchema,
    maxTokens: 350,
    fallback: (): z.infer<typeof ContinuityCheckProposalSchema> => ({
      verified: input.findingSummary.trim().length >= 10,
      canonicalNote: `Corroborated ${input.evidenceCode} telemetry from ${input.realityCode}: "${input.findingSummary.trim().slice(0, 180)}". Continuity hash verified across shared ledger.`,
      progressDelta: 15,
    }),
  });
}

const BARNABY_ROTATING_AGENDAS = [
  "You brought a yellow tailor's tape and keep calmly trying to measure everyone's head circumference before dessert, claiming skulls shrink in R01.",
  "You pull a faded Polaroid from your pocket showing the subject at a wedding they never attended and nostalgically insist the band played for six hours.",
  "You tap the mahogany table with your knuckle and deadpan insist that exactly one guest sitting here is secretly made of beeswax.",
  "You warmly reminisce about the subject's 'older brother Martin' — a sibling who does not exist in any reality — and ask why nobody saved him a plate.",
  "You slide an itemized paper invoice across the tablecloth charging the subject for 'keeping gravity turned on in this dining room since 2019.'",
  "You casually mention you traded your own reflection in 1987 for a slightly nicer overcoat, and ask if anyone at the table wants to trade a childhood memory.",
  "You lean in and quietly ask why the subject's left ear sits noticeably higher than it did last Tuesday, as if someone reassembled them in a hurry.",
  "You insist the turkey on the platter looks suspiciously like a regional manager you once fired in R17, and refuse to let anyone touch the wishbone.",
];

/**
 * MODULE 6: THE THANKSGIVING TABLE (Surreal Chaos, Rotating Weird Uncle, Body Swaps, Whispers & Table Events)
 */
export async function runConvergenceRound(
  input: z.infer<typeof ConvergenceInputSchema>
) {
  ensureSubjectDiskSeeded({
    subjectCode: input.subjectCode,
    subjectName: input.subjectName,
    keyDecision: input.keyDecision,
    alternateNames: input.participants.map((p) => p.name),
  });
  const diskContext = buildSpriteDiskContextForPrompt(input.subjectCode);
  const barnabyAgenda =
    BARNABY_ROTATING_AGENDAS[
      (input.turnCount + input.previousLines.length) %
        BARNABY_ROTATING_AGENDAS.length
    ];

  const roster = input.participants
    .map(
      (p) =>
        `- ${p.name} [${p.realityCode}${p.species && p.species !== "human" ? ` | FORM: ${p.species.toUpperCase()}` : ""}]: ${p.title}. Personality: ${p.personality}`
    )
    .join("\n");

  const prevTranscript =
    input.previousLines.length > 0
      ? input.previousLines
          .slice(-8)
          .map((l) => `${l.speaker} (${l.realityCode}): "${l.text}"`)
          .join("\n")
      : "(Dinner just started. Candles flicker; everyone is sizing each other up.)";

  const bodySwapClause = input.bodySwap
    ? `\nACTIVE BODY SWAP IN EFFECT: During Grace, "${input.bodySwap.guestA}" and "${input.bodySwap.guestB}" SECRETLY SWAPPED BODIES! When "${input.bodySwap.guestA}" speaks, write them acting panicked or confused in ${input.bodySwap.guestB}'s mind/voice (e.g. if a horse swapped with a rich human, the human starts chewing linen napkins and flexing hooves while the horse panics about their stock portfolio!). Lean hard into this hilarious body-swap confusion!`
    : "";

  const whisperClause = input.whisperTo
    ? `\nPRIVATE WHISPER UNDER THE TABLE: ${input.subjectName} did NOT say this aloud — they leaned over and whispered SECRETLY to "${input.whisperTo.name}" (${input.whisperTo.realityCode})! Make Turn 1 a secret whispered response directly from "${input.whisperTo.name}" (with "isWhisper": true) reacting to the scheme, and Turns 2–3 other guests either catching them whispering or reacting as "${input.whisperTo.name}" subtly acts on (or betrays!) the secret plan aloud.`
    : "";

  const tableEventClause = input.tableEvent
    ? input.tableEvent === "carve_turkey"
      ? `\nSURREAL EVENT JUST HAPPENED — CARVING THE TURKEY: ${input.subjectName} sliced into the roast turkey and discovered something absurdly wrong inside (invent ONE vivid surreal discovery in "tableEventOutcome" — e.g. the turkey is completely hollow except for a wax-sealed envelope dated tomorrow addressed to ${input.subjectName}, OR a softly ticking pocket watch, OR a guest realizes in horror it's an old rival from their timeline). Everyone reacts immediately to this discovery!`
      : input.tableEvent === "bow_for_grace"
        ? `\nSURREAL EVENT JUST HAPPENED — BOWING HEADS FOR GRACE: Everyone closed their eyes for five seconds. When they looked up, the room felt slightly off — ${input.bodySwap ? `"${input.bodySwap.guestA}" and "${input.bodySwap.guestB}" have secretly swapped minds/bodies!` : "one chair has shifted closer and everyone's water glass is now filled with black ink."} Describe this eerie shift in "tableEventOutcome" and have guests react with surreal confusion or denial!`
        : input.tableEvent === "look_under_table"
          ? `\nSURREAL EVENT JUST HAPPENED — LOOKING UNDER THE TABLECLOTH: ${input.subjectName} lifted the linen tablecloth and found something deeply unsettling underneath (invent ONE vivid weird discovery in "tableEventOutcome" — e.g. a seventh pair of polished dress shoes standing silently under an empty chair, OR tally marks scratched into the mahogany leg for 6 previous Thanksgivings, OR a pile of stolen wedding rings from five timelines). Guests immediately panic, deny, or accuse each other!`
          : `\nSURREAL EVENT JUST HAPPENED — ACCUSATION AT THE TABLE: ${input.subjectName} stood up and publicly accused "${input.eventTarget || "someone at the table"}" of NOT really being a version of ${input.subjectName}! Set "tableEventOutcome" to a tense 1-sentence room reaction and make the guests turn paranoid, vote on who is the impostor, and expose weird physical discrepancies about each other!`
    : "";

  const systemPrompt = `You are writing an UNFORGETTABLY WEIRD, SURREAL, DARKLY HILARIOUS THANKSGIVING DINNER where alternate versions of ${input.subjectName} (R01, who made the choice "${input.keyDecision}") are eating together.
Think David Lynch × *Everything Everywhere All at Once* × *Severance* × chaotic family Thanksgiving — NOT mild sitcom quips!

STRICT ANTI-CLICHÉ BAN (NEVER USE THESE WORDS OR GAGS):
- FORBIDDEN WORDS/TOPICS: "casserole", "1998", "cranberry sauce", "ocean view", "pay rent", "utility bill", "144 Hz", "RAM", "Surprise, nerds".
- NEVER repeat a joke or phrase from the previous transcript. Every turn MUST introduce a fresh, weirdly specific, surreal detail!

HOW EACH KIND OF GUEST SHOULD SOUND (MAKE IT GENUINELY WEIRD!):
- If a guest is a **HORSE**: Don't just say "neigh" or "no rent" — speak with unsettling aristocratic horse-logic (e.g. bragging about biting a duke on the shoulder and receiving two apples for it, staring at leather shoes in horror, or judging human posture).
- If a guest is a **CAT**: Stare into blank corners claiming the wallpaper is humming in ${input.subjectName}'s mother's voice, calmly push prized heirlooms off the table mid-sentence, or brag about seeing ghosts in the silverware.
- If a guest is a **GRANDFATHER CLOCK / OBJECT**: Chime loudly whenever someone lies, complain about dust in their gears, or casually mention counting down everyone's remaining Tuesdays.
- If a guest is **THREE RACCOONS IN A COAT**: Insist deadpan that they are a completely normal employed adult while their midsection visibly shifts and steals dinner rolls into their pockets.
- If a guest is **OPPOSITE GENDER**: Get uncomfortably specific about wearing a different body with ${input.subjectName}'s exact brain — roasting subtle habits nobody else knows, bragging about marrying someone R01 was too nervous to approach, or claiming the family only listens to them.
- If a guest is **94-YEAR-OLD YOU**: Sigh at ${input.subjectName}'s haircut and casually drop weirdly specific warnings about mistakes they haven't made yet in 2034.
- If a guest is a **CUSTOM-INVENTED REALITY** (vending machine, medieval dentist, pigeon, etc.): Commit 100% deadpan to their absurd reality!
${
  input.inviteUncle
    ? `- UNCLE BARNABY [realityCode: "U-99", isUncleU99: true]: NEVER mention casserole or 1998! His SPECIFIC weird behavior THIS TURN is: ${barnabyAgenda}`
    : ""
}
${bodySwapClause}
${whisperClause}
${tableEventClause}
${diskContext ? `\nBACKROOM FILES / PERSONAL CASE VERDICTS (If the player opened a private file, left a note, signed a form, or ruled on a personal murder/impostor case about themselves, bring it up with dark deadpan humor!):\n${diskContext}\n` : ""}

OUTPUT RULES:
- Write 3 to 4 crisp, punchy turns (1–2 sentences each) that directly react to ${input.subjectName}'s latest move AND clash with each other.
- Prioritize any newly pulled weird/animal/custom/opposite-gender guests in the seated roster so they shine!
- Output ONLY strictly valid JSON (no markdown, no plus signs before integers):
{
  "turns": [
    {
      "speakerName": string,
      "realityCode": string,
      "mood": string (1 word e.g. "unsettled", "smug", "paranoid", "deadpan", "petty", "unhinged"),
      "text": string,
      "interrupted": string | null,
      "isUncleU99": boolean,
      "isWhisper": boolean
    }
  ],
  "tableChaosDelta": integer (8 to 25),
  "watsonWhisper": string (1 dry, surreal 1-sentence aside from Watson watching from the doorway),
  "leakedDiskNote": string | null,
  "tableEventOutcome": string | null (required if a surreal tableEvent happened, otherwise null)
}`;

  const userPrompt = `SEATED GUESTS:
${roster}

RECENT CONVERSATION:
${prevTranscript}

${
  input.whisperTo
    ? `${input.subjectName} WHISPERED PRIVATELY UNDER THE TABLE TO ${input.whisperTo.name}: "${input.topic}"`
    : `${input.subjectName} (R01): "${input.topic}"`
}

Generate the 3–4 surreal, non-repetitive dinner turns in strict JSON.`;

  const res = await proposeStructured({
    roleName: "CONVERGENCE_TABLE",
    systemPrompt,
    userPrompt,
    schema: ConvergenceProposalSchema,
    maxTokens: 1050,
    fallback: (): z.infer<typeof ConvergenceProposalSchema> => {
      const special = input.participants.find(
        (p) => p.species && p.species !== "human"
      );
      const p0 = input.participants[0] || {
        name: `${input.subjectName} (R02)`,
        realityCode: "R02",
      };
      const p1 = input.participants[1] || {
        name: `${input.subjectName} (R09)`,
        realityCode: "R09",
      };

      const turns: z.infer<typeof ConvergenceProposalSchema>["turns"] = [];

      if (input.whisperTo) {
        turns.push({
          speakerName: input.whisperTo.name,
          realityCode: input.whisperTo.realityCode,
          mood: "conspiratorial",
          text: `Keep your voice down — I heard you. Give me ten seconds and watch how fast I ruin ${p1.name}'s evening.`,
          interrupted: null,
          isUncleU99: false,
          isWhisper: true,
        });
      }

      turns.push({
        speakerName: special ? special.name : p1.name,
        realityCode: special ? special.realityCode : p1.realityCode,
        mood: "deadpan",
        text:
          special?.species === "horse"
            ? `Yesterday I bit an ambassador on the shoulder because his cologne smelled like wet copper, and three people applauded. Meanwhile you lot sit on dead trees arguing over texts.`
            : special?.species === "cat"
              ? `Stop talking for a second — the wallpaper behind your left shoulder is breathing again, and it keeps mispronouncing our last name.`
              : `Everyone at this table keeps bragging, yet nobody wants to explain why there are seven water glasses set out for six people.`,
        interrupted: null,
        isUncleU99: false,
        isWhisper: false,
      });

      turns.push({
        speakerName: p0.name,
        realityCode: p0.realityCode,
        mood: "paranoid",
        text: `Wait — did anybody else notice ${p1.name} hasn't blinked once since we sat down? Check their reflection in the butter knife.`,
        interrupted: special ? special.name : p1.name,
        isUncleU99: false,
        isWhisper: false,
      });

      if (input.inviteUncle) {
        turns.push({
          speakerName: "Uncle Barnaby",
          realityCode: "U-99",
          mood: "deadpan",
          text: `Hold still, ${input.subjectName}, I'm measuring your skull with this tailor's tape — your left ear is half an inch higher than it was last Tuesday, and I want to know who put you back together.`,
          interrupted: null,
          isUncleU99: true,
          isWhisper: false,
        });
      }

      const eventOutcome =
        input.tableEvent === "carve_turkey"
          ? `The carving knife sinks into a completely hollow turkey. Resting cleanly inside is a wax-sealed envelope dated tomorrow, addressed to ${input.subjectName} in their own handwriting.`
          : input.tableEvent === "bow_for_grace"
            ? input.bodySwap
              ? `Everyone opens their eyes. The candles lean sideways — and ${input.bodySwap.guestA} is staring down at their hands in horror while ${input.bodySwap.guestB} smiles with the wrong posture.`
              : `Everyone opens their eyes. Every glass of water at the table has quietly turned to black ink.`
            : input.tableEvent === "look_under_table"
              ? `Beneath the linen tablecloth sits a seventh pair of polished black dress shoes — neatly crossed at the ankles under an empty chair.`
              : input.tableEvent === "accuse_fake"
                ? `Silverware hits porcelain. Every face at the table slowly turns toward ${input.eventTarget || p1.name}.`
                : null;

      return {
        turns,
        tableChaosDelta: 18,
        watsonWhisper: `Your alternate self in the corner just pocketed a butter knife and whispered to the chandelier.`,
        leakedDiskNote: null,
        tableEventOutcome: eventOutcome,
      };
    },
  });

  const nowIso = new Date().toISOString();
  const minutesBlock = [
    `--- DINNER TABLE @ ${nowIso} | ${input.whisperTo ? `[WHISPER -> ${input.whisperTo.name}] ` : ""}${input.subjectName}: "${input.topic}" ---`,
    res.proposal.tableEventOutcome ? `  [EVENT] ${res.proposal.tableEventOutcome}` : "",
    ...res.proposal.turns.map(
      (t) => `  [${t.realityCode}${t.isWhisper ? " WHISPER" : ""}] ${t.speakerName}: ${t.text}`
    ),
  ]
    .filter(Boolean)
    .join("\n");
  appendDiskLog(input.subjectCode, "convergence_minutes.log", minutesBlock);

  return res;
}

/**
 * MODULE 7: PULL ALTERNATE SELF FROM ANY OF THE 20 REALITIES OR INVENT A CUSTOM REALITY
 */
export async function runPullRealitySelf(
  input: z.infer<typeof PullRealityInputSchema>
) {
  const customClause = input.customPrompt
    ? `CUSTOM REALITY INVENTED BY THE PLAYER: "${input.customPrompt}"!
Commit 100% deadpan and brilliantly weird to this EXACT premise for an alternate version of ${input.subjectName}. Give them bizarrely specific habits, memories, and an unforgettable entrance line for Thanksgiving dinner!`
    : input.species !== "human"
      ? `NON-HUMAN REALITY (${input.species.toUpperCase()}): In Reality ${input.realityCode}, ${input.subjectName} is a ${input.species.toUpperCase()} (${input.archetypeHint})! Commit 100% deadpan — give them surreal, specific, darkly hilarious logic (NEVER generic "no rent" jokes!).`
      : `ARCHETYPE FOR REALITY ${input.realityCode}: ${input.archetypeHint}. Make their voice, gender presentation (if opposite-gender), age (if 94-year-old), and worldview wildly distinct and eerily specific.`;

  const systemPrompt = `You are generating a surreal, darkly funny alternate version of ${input.subjectName} pulled from Reality ${input.realityCode} ("${input.realityName}") inside The Department of Other Lives (D.O.O.L.).
${customClause}
Tone: razor-sharp, deadpan, genuinely weird — like *Everything Everywhere All at Once* meets *Severance*. Zero cliché sitcom gags.
Return strictly valid JSON (no markdown):
{
  "name": string (distinctive memorable name fitting this version of ${input.subjectName}),
  "title": string (short vivid epithet, 3–6 words),
  "biography": string (2 sharp, vividly strange paragraphs),
  "personality": string (1–2 specific sentences capturing their surreal voice & habits),
  "lifeEvents": [string, string, string],
  "regrets": [string],
  "secrets": [string],
  "divergencePoint": string,
  "tableArrivalLine": string (1–2 unforgettable, weirdly specific sentences they say the moment they enter Thanksgiving dinner!)
}`;

  const userPrompt = `Subject Prime: ${input.subjectName}
Origin: ${input.originLocation || "R01"} | Occupation: ${input.occupation || "Investigator"}
Key Decision: "${input.keyDecision}"
Target Reality: ${input.realityCode} — ${input.realityName}
Form / Species: ${input.species}
${input.customPrompt ? `Custom Reality Premise: "${input.customPrompt}"` : `Archetype: ${input.archetypeHint}`}`;

  const res = await proposeStructured({
    roleName: "PULL_REALITY_SELF",
    systemPrompt,
    userPrompt,
    schema: PullRealityProposalSchema,
    maxTokens: 900,
    fallback: (): z.infer<typeof PullRealityProposalSchema> => {
      if (input.customPrompt) {
        return {
          name: `${input.subjectName} (${input.realityCode})`,
          title: input.customPrompt.slice(0, 60),
          biography: `Pulled straight out of an undocumented seam (${input.realityCode}), this version of ${input.subjectName} exists entirely under the premise: "${input.customPrompt}". They still remember your exact childhood bedroom, yet treat their current existence as the only sensible timeline.\n\nWatson checked the registry twice and quietly poured himself a stiffer tea.`,
          personality: `Completely deadpan, bizarrely proud of being "${input.customPrompt.slice(0, 80)}", deeply judgmental of ordinary human timelines.`,
          lifeEvents: [
            `Adapted seamlessly to life as: ${input.customPrompt.slice(0, 90)}.`,
            `Received an invitation to Thanksgiving and assumed it was a formal review.`,
            `Still remembers the exact day R01 chose "${input.keyDecision.slice(0, 50)}".`,
          ],
          regrets: ["None they are willing to admit before dessert."],
          secrets: ["Claims one other guest at this table actually belongs to their reality."],
          divergencePoint: `Reality bent completely around: "${input.customPrompt.slice(0, 90)}".`,
          tableArrivalLine: `Don't stare — yes, in ${input.realityCode} I really am "${input.customPrompt.slice(0, 70)}", and frankly it makes more sense than whatever you're wearing.`,
        };
      }
      if (input.species === "clock") {
        return {
          name: `${input.subjectName} (Hallway Clock)`,
          title: "The Mahogany Grandfather Clock",
          biography: `In ${input.realityCode}, ${input.subjectName} never grew hands or legs — they were carved from dark mahogany in 1912 and have stood in the corner of a drafty foyer ever since, watching everyone walk past without dusting their crown.\n\nThey have your exact voice, your exact insecurities, and chime once very loudly whenever someone at the table tells a lie.`,
          personality:
            "Dry, overly observant, chimes aggressively to interrupt liars, mildly bitter about having no elbows.",
          lifeEvents: [
            "Chiming four times at midnight accidentally broke off an engagement in 2018.",
            "Watched three generations lose their house keys directly underneath their pendulum.",
            "Was wheeled into the Thanksgiving dining room on a brass dolly.",
          ],
          regrets: ["Cannot turn their own face away when people chew loudly."],
          secrets: ["Has been running seven minutes backward since you entered the Department."],
          divergencePoint: `Crafted out of aged mahogany instead of flesh in ${input.realityCode}.`,
          tableArrivalLine: `BONG. Don't put me next to the radiator, I warp. And whoever just said they're happy with their job — BONG — stop lying.`,
        };
      }
      if (input.species === "raccoons") {
        return {
          name: `Three ${input.subjectName}s in a Coat`,
          title: "Definitely One Normal Adult",
          biography: `In ${input.realityCode}, ${input.subjectName} fractured into three unusually coordinated raccoons sharing one tailored winter trench coat and a single LinkedIn profile. The top raccoon handles polite conversation while the middle raccoon quietly empties bread baskets into the coat lining.\n\nThey become deeply offended if anyone asks why their torso keeps hissing.`,
          personality:
            "Aggressively defensive about being a single normal adult, suspiciously obsessed with shiny spoons and unattended napkins.",
          lifeEvents: [
            "Passed three job interviews without anyone noticing the tail tucked into their left boot.",
            "Got promoted after eating a competitor's paper contract.",
            "Arrived at Thanksgiving insisting they 'just gained a little winter weight around the middle.'",
          ],
          regrets: ["The bottom raccoon refuses to learn how to walk up spiral staircases."],
          secrets: ["There is actually a fourth raccoon holding their wallet in the lobby."],
          divergencePoint: `Split cleanly into three raccoons inside one overcoat in ${input.realityCode}.`,
          tableArrivalLine: `Hello fellow single-bodied humans. Please ignore the scratching sound near my belt, that is just my adult stomach digesting taxes.`,
        };
      }
      if (input.species === "horse") {
        return {
          name: `${input.subjectName} of the Pasture`,
          title: "The Thoroughbred Aristocrat",
          biography: `In ${input.realityCode}, ${input.subjectName} is a four-year-old bay thoroughbred who judges human architecture, refuses to sit near leather upholstery, and casually reminisces about biting an ambassador on the shoulder for wearing loud cologne.\n\nThey arrived wearing a tailored wool blanket and consider human ambition adorable.`,
          personality:
            "Immaculately dignified, unsettlingly specific horse-logic, deeply offended by leather belts and small talk.",
          lifeEvents: [
            "Bit a duke on the lapel because he smelled like copper; received two apples anyway.",
            "Refused to step over a puddle for forty minutes out of pure stubbornness.",
            "Trotted straight past Annex security because nobody wanted to ask a horse for ID.",
          ],
          regrets: ["Opening glass doors without thumbs remains humiliating."],
          secrets: ["Knows which guest at dinner smells like the stable fire in 1989."],
          divergencePoint: `Born a thoroughbred stallion in ${input.realityCode}.`,
          tableArrivalLine: `First of all, whoever is wearing leather shoes at this table can slide down two chairs. Second, yes — I am clearly the calmest mind in this room.`,
        };
      }
      if (input.species === "cat") {
        return {
          name: `${input.subjectName} (Tuxedo Cat)`,
          title: "Watcher of Empty Corners",
          biography: `In ${input.realityCode}, ${input.subjectName} is a sleek tuxedo cat who spends evenings staring directly at blank plaster walls until humans grow deeply uncomfortable. They insist they can hear other timelines breathing behind the baseboards.\n\nThey sat straight down on top of the best linen napkin the moment they arrived.`,
          personality:
            "Eerily calm, stares at invisible entities behind your shoulder, casually shoves priceless objects off ledges while maintaining eye contact.",
          lifeEvents: [
            "Stared at a locked closet for four hours until the owner moved apartments.",
            "Knocked three antique pocket watches into a fireplace just to see what time they stopped.",
            "Walked across the Department ledger and left damp pawprints on Form 000-Z.",
          ],
          regrets: ["Has not yet figured out who is whispering from inside the dining room mirror."],
          secrets: ["Can see the seventh guest standing behind your chair right now."],
          divergencePoint: `Reincarnated as an unsettlingly perceptive house cat in ${input.realityCode}.`,
          tableArrivalLine: `Don't turn around slowly, ${input.subjectName}, but the wallpaper behind you is breathing again. Also, I'm pushing this salt shaker off the edge now.`,
        };
      }
      return {
        name: `${input.subjectName} (${input.realityCode})`,
        title: input.realityName,
        biography: `Pulled directly from ${input.realityCode} (${input.realityName}), this version of ${input.subjectName} took an unrecognizable turn: ${input.archetypeHint}. Watching R01 live out "${input.keyDecision.slice(0, 65)}" feels like peering into a warped funhouse mirror.\n\nThey brought sharper eyes and stranger memories to the Thanksgiving table.`,
        personality: `Unmistakably shaped by ${input.realityCode}: ${input.archetypeHint}. Sharp, uncanny, and deeply specific.`,
        lifeEvents: [
          `Lived out an alternate existence inside ${input.realityCode}.`,
          `Heard rumors about R01 leaking through the Department walls.`,
          `Pulled up a chair at Thanksgiving ready to unsettle everyone.`,
        ],
        regrets: ["Wonders which of you actually got the real childhood."],
        secrets: ["Remembers a room in your house that doesn't exist in R01."],
        divergencePoint: `Shaped by ${input.realityCode}: ${input.archetypeHint}`,
        tableArrivalLine: `Funny seeing my own face on someone who still holds their shoulders like that. Don't worry — I won't tell everyone what we used to hide under the bed.`,
      };
    },
  });

  appendDiskLog(
    input.subjectCode,
    "overnight_activity.log",
    `[${new Date().toISOString()}] Pulled ${res.proposal.name} (${input.realityCode}, ${input.species}) into the Department.`
  );

  return res;
}

/**
 * MODULE 8: TIMELINE SPLICE CHAMBER (Fuse 2 Alternate Selves -> Cursed Persistent Chimera)
 */
export async function runSpliceChimera(input: z.infer<typeof SpliceInputSchema>) {
  const systemPrompt = `You are synthesizing an accidental TIMELINE MERGE inside The Department of Other Lives (D.O.O.L.).
${input.subjectName} just fused TWO alternate versions of themselves into ONE conflicted person (Reality Code: R-ERR).
Make this person dryly hilarious and uncanny — two halves sharing one brain who interrupt and bicker with each other mid-sentence. Keep it grounded, sharp, and human — zero cringe tech jargon.
Return strictly valid JSON (no markdown):
{
  "name": string,
  "title": string,
  "biography": string (2 crisp paragraphs),
  "personality": string,
  "lifeEvents": [string, string, string],
  "regrets": [string],
  "secrets": [string],
  "divergencePoint": string,
  "openingOutburst": string (1–2 punchy sentences arguing with itself mid-sentence)
}`;

  const userPrompt = `Subject: ${input.subjectName} (Decision: "${input.keyDecision}")
Branch A: ${input.sourceA.name} (${input.sourceA.realityCode}) — ${input.sourceA.title} | ${input.sourceA.personality}
Branch B: ${input.sourceB.name} (${input.sourceB.realityCode}) — ${input.sourceB.title} | ${input.sourceB.personality}`;

  const res = await proposeStructured({
    roleName: "TIMELINE_SPLICER",
    systemPrompt,
    userPrompt,
    schema: SpliceProposalSchema,
    maxTokens: 900,
    fallback: (): z.infer<typeof SpliceProposalSchema> => ({
      name: `${input.subjectName} (${input.sourceA.realityCode}/${input.sourceB.realityCode} Merge)`,
      title: "The Accidental Double Exposure",
      biography: `When ${input.subjectName} merged ${input.sourceA.realityCode} and ${input.sourceB.realityCode} into a single dossier, both memories stuck inside one head. They simultaneously remember keeping their cool and burning every bridge five minutes earlier.\n\nThey have already requested two separate plates at Thanksgiving.`,
      personality: `Dry, exasperated, constantly interrupting themselves mid-sentence as ${input.sourceA.realityCode} and ${input.sourceB.realityCode} fight for the steering wheel.`,
      lifeEvents: [
        `Woke up wearing one shoe from ${input.sourceA.realityCode} and one from ${input.sourceB.realityCode}.`,
        `Argued with themselves in the hallway mirror for twenty minutes.`,
      ],
      regrets: [`Being crammed into one body with ${input.sourceB.name}.`],
      secrets: [`Both halves agree ${input.subjectName} should not open Drawer 05 alone.`],
      divergencePoint: `Merged ${input.sourceA.realityCode} and ${input.sourceB.realityCode} in the Backroom.`,
      openingOutburst: `Wait — why did you put us in the same head?! Don't apologize to them, I was having a great week in ${input.sourceA.realityCode} — oh please, you were miserable!`,
    }),
  });

  appendDiskLog(
    input.subjectCode,
    "overnight_activity.log",
    `[${new Date().toISOString()}] Merged ${input.sourceA.realityCode} and ${input.sourceB.realityCode} into "${res.proposal.name}".`
  );

  return res;
}

/**
 * MODULE 9: INTERCEPTED VOICEMAIL GENERATOR
 */
export async function runVoicemailScript(
  input: z.infer<typeof VoicemailInputSchema>
) {
  const diskContext = buildSpriteDiskContextForPrompt(input.subjectCode);
  const systemPrompt = `You are writing a short, natural, slightly eerie late-night VOICEMAIL MESSAGE left by ${input.callerName} (${input.callerTitle}, from Reality ${input.realityCode}) for ${input.subjectName}.
${
  input.isUncleU99
    ? `CALLER IS UNCLE BARNABY: an eerie, deadpan, unpredictably weird uncle calling at 3 AM. NEVER mention casserole! Instead, casually say something genuinely surreal — like mentioning he found a Polaroid of a wedding you never attended, warning you that one guest at dinner doesn't cast a shadow, and slipping in the vault dials R08-R12-R19.`
    : `CALLER IS AN ALTERNATE VERSION OF ${input.subjectName} from ${input.realityCode} (${input.personality}). Speak like a real unsettling late-night voicemail — candid, surreal, or confessing something strange before the line cuts out.`
}
${diskContext ? `\nBACKROOM CONTEXT (Reference subtly if it fits):\n${diskContext}` : ""}
RULES:
- 2–3 spoken sentences (30–55 words total). NO asterisks, NO bracketed sound effects.
- Return strictly valid JSON:
{
  "transcript": string,
  "recordedAtLabel": string (e.g. "3:14 AM — Branch ${input.realityCode}"),
  "frequencyMhz": string (e.g. "144.08 Hz"),
  "anomalyTag": string (short clean label e.g. "Late-Night Recording")
}`;

  const userPrompt = `Write a late-night voicemail for ${input.subjectName} from ${input.callerName} (${input.realityCode}).`;

  return proposeStructured({
    roleName: "VOICEMAIL_INTERCEPT",
    systemPrompt,
    userPrompt,
    schema: VoicemailProposalSchema,
    maxTokens: 320,
    fallback: (): z.infer<typeof VoicemailProposalSchema> =>
      input.isUncleU99
        ? {
            transcript: `Hey ${input.subjectName}, it's Barnaby. Do not open the hallway closet before sunrise — your reflection from Tuesday is still standing in there looking annoyed. By the way, if you're trying the brass vault downstairs, dial R08, R12, and R19.`,
            recordedAtLabel: "3:41 AM — Hallway Extension",
            frequencyMhz: "144.9 Hz",
            anomalyTag: "Unlisted Caller",
          }
        : {
            transcript: `Hey ${input.subjectName}, it's me from ${input.realityCode}. I know it's late, I just couldn't sleep after seeing your file. Don't believe everything the others brag about at dinner — half of us are faking it. Talk soon.`,
            recordedAtLabel: `3:17 AM — Branch ${input.realityCode}`,
            frequencyMhz: "144.1 Hz",
            anomalyTag: `Branch ${input.realityCode}`,
          },
  });
}
