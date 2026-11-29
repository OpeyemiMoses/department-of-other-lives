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

/**
 * MODULE 6: THE CONVERGENCE TABLE (Multi-Agent Thanksgiving Dinner Argument + Anomaly U-99!)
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

  const roster = input.participants
    .map(
      (p) =>
        `- ${p.name} [${p.realityCode} | ${p.status}]: ${p.title}. Personality: ${p.personality}${p.secret ? ` | Secret: ${p.secret}` : ""}`
    )
    .join("\n");

  const prevTranscript =
    input.previousLines.length > 0
      ? input.previousLines
          .slice(-8)
          .map((l) => `${l.speaker} (${l.realityCode}): "${l.text}"`)
          .join("\n")
      : "(Table just convened around flickering brass candles.)";

  const systemPrompt = `You are orchestrating THE CONVERGENCE TABLE inside The Department of Other Lives (D.O.O.L.) on a Fly.io Linux Sprite.
All alternate versions of ${input.subjectName} ("Prime", from R01 who chose "${input.keyDecision}") are sitting around ONE candlelit table arguing like an unhinged Thanksgiving dinner!
${
  input.inviteUncle
    ? `ALSO CRASHING THE TABLE UNINVITED: Anomaly U-99 — "Uncle Barnaby Vance (The Unprunable Relative)" [realityCode: "U-99", isUncleU99: true]. The Department tried to delete him across 14 Sprite checkpoints, yet he survived in /tmp/.gravy_meridian. He interrupts with hilariously weird multiverse uncle energy, suspicious casserole references, Fly.io Sprite RAM jokes, and genuine contraband leaks!`
    : ""
}
${diskContext ? `\nREAL FLY.IO SPRITE LINUX DISK CONTEXT (Use this! If Prime snooped hidden files, planted a note, or signed a Form 44-B ballot, let the alternates call Prime out AT THE TABLE!):\n${diskContext}\n` : ""}

RULES FOR PEAK WEIRD, FUNNY, UNCANNY CROSS-TALK:
- Write EXACTLY 4 turns of rapid-fire conversation where participants directly interrupt, roast, expose, or argue WITH EACH OTHER by name AND turn on Prime (${input.subjectName})!
- If inviteUncle is true, make one of the 4 turns Anomaly U-99 (Uncle Barnaby, realityCode "U-99", isUncleU99: true) crashing the table uninvited.
- Natural, sharp, modern human dialogue — darkly funny, petty, paranoid, existential, zero stiff AI poetry.
- Each turn must be 1–3 punchy sentences.
- Output ONLY strictly valid JSON (no markdown, no plus signs before integers):
{
  "turns": [
    {
      "speakerName": string,
      "realityCode": string,
      "mood": string (e.g. "petty", "paranoid", "smug", "unhinged", "defensive", "conspiratorial"),
      "text": string,
      "interrupted": string | null,
      "isUncleU99": boolean
    }
  ],
  "tableChaosDelta": integer (5 to 30),
  "watsonWhisper": string (1 funny dry aside from Watson watching the chaos),
  "leakedDiskNote": string | null (1 eerie 1-line syslog note written to the Sprite disk after this argument)
}`;

  const userPrompt = `SEATED ALTERNATES:
${roster}

PREVIOUS TABLE TRANSCRIPT:
${prevTranscript}

PRIME (${input.subjectName}) JUST THREW THIS ONTO THE TABLE:
"${input.topic}"

Generate the 4-turn live multi-agent meltdown in strict JSON.`;

  const res = await proposeStructured({
    roleName: "CONVERGENCE_TABLE",
    systemPrompt,
    userPrompt,
    schema: ConvergenceProposalSchema,
    maxTokens: 1100,
    fallback: (): z.infer<typeof ConvergenceProposalSchema> => {
      const p0 = input.participants[0] || { name: `${input.subjectName} — R02`, realityCode: "R02" };
      const p1 = input.participants[1] || { name: `${input.subjectName} — R09`, realityCode: "R09" };
      const p2 = input.participants[2] || { name: `${input.subjectName} — R12`, realityCode: "R12" };
      const turns: z.infer<typeof ConvergenceProposalSchema>["turns"] = [
        {
          speakerName: p0.name,
          realityCode: p0.realityCode,
          mood: "petty",
          text: `Oh, NOW Prime brings up "${input.topic.slice(0, 65)}"? Funny how the one version of us who got the brass key acts like the rest of us are just spare tabs in their browser.`,
          interrupted: null,
          isUncleU99: false,
        },
        {
          speakerName: p1.name,
          realityCode: p1.realityCode,
          mood: "smug",
          text: `Please, ${p0.name}, don't act bitter just because your timeline still uses dial-up regret. In ${p1.realityCode} everything worked out—well, mostly, as long as nobody checks the reflection in my kitchen window.`,
          interrupted: p0.name,
          isUncleU99: false,
        },
        {
          speakerName: p2.name,
          realityCode: p2.realityCode,
          mood: "paranoid",
          text: `Both of you shut up and look at the process table on this Linux Sprite! One of our PIDs started BEFORE Prime registered—meaning someone at this table is stealing hours off Platform 12.`,
          interrupted: p1.name,
          isUncleU99: false,
        },
      ];
      if (input.inviteUncle) {
        turns.push({
          speakerName: "Uncle Barnaby Vance (Anomaly U-99)",
          realityCode: "U-99",
          mood: "unhinged",
          text: `WHOA, save me a folding chair, kids! The Department tried to prune me 14 Sprite checkpoints ago and I STILL brought the 144 Hz sweet-potato casserole! Quick question for ${input.subjectName}: if we run out of RAM tonight, are we voting out ${p1.realityCode} first?`,
          interrupted: p2.name,
          isUncleU99: true,
        });
      } else {
        const p3 = input.participants[3] || p0;
        turns.push({
          speakerName: p3.name,
          realityCode: p3.realityCode,
          mood: "defensive",
          text: `Nobody is pruning anyone, ${input.subjectName}. Though for the record, if you signed Form 44-B earlier, every branch at this table already got the carbon copy.`,
          interrupted: p2.name,
          isUncleU99: false,
        });
      }
      return {
        turns,
        tableChaosDelta: 18,
        watsonWhisper: `Good lord, ${input.subjectName}—putting five versions of yourself at one table violates at least three Annex R19 fire codes.`,
        leakedDiskNote: `[CONVERGENCE] Table erupted over "${input.topic.slice(0, 60)}" — silverware levitating at 144 Hz.`,
      };
    },
  });

  // Persist real minutes directly to the Fly.io Sprite Linux disk!
  const nowIso = new Date().toISOString();
  const minutesBlock = [
    `--- CONVERGENCE ROUND @ ${nowIso} | TOPIC: "${input.topic}" ---`,
    ...res.proposal.turns.map(
      (t) => `  [${t.realityCode}] ${t.speakerName} (${t.mood}): ${t.text}`
    ),
    res.proposal.leakedDiskNote ? `  [DISK-NOTE] ${res.proposal.leakedDiskNote}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  appendDiskLog(input.subjectCode, "convergence_minutes.log", minutesBlock);
  appendDiskLog(
    input.subjectCode,
    "autopsy_of_choices_not_made.log",
    `[${nowIso}] [CONVERGENCE] ${res.proposal.turns.length} selves argued live over "${input.topic.slice(0, 70)}" (+${res.proposal.tableChaosDelta}% chaos)`
  );

  return res;
}

/**
 * MODULE 7: TIMELINE SPLICE CHAMBER (Fuse 2 Alternate Selves -> Cursed Persistent 6th Chimera!)
 */
export async function runSpliceChimera(input: z.infer<typeof SpliceInputSchema>) {
  const systemPrompt = `You are the UNAUTHORIZED TIMELINE SPLICER inside The Department of Other Lives (D.O.O.L.) running on a Fly.io Sprite.
The subject ${input.subjectName} just illegally fused TWO of their alternate selves together into ONE fractured 6th Chimera existence (Reality Code: R-ERR)!
Make this Chimera brilliantly weird, darkly funny, unsettling, and deeply grounded in the two source branches — a dual-mind entity that literally interrupts and argues with ITSELF mid-sentence.
Return strictly valid JSON (no markdown):
{
  "name": string (uncanny merged name e.g. "${input.subjectName} // R09×R18 Chimera"),
  "title": string (e.g. "The Spliced Paradox of Two Regrets"),
  "biography": string (2 vivid paragraphs describing what went horribly/hilariously wrong when these two timelines merged),
  "personality": string (explains how the two fused voices bicker inside one head),
  "lifeEvents": [string, string, string],
  "regrets": [string, string],
  "secrets": [string, string],
  "divergencePoint": string,
  "openingOutburst": string (first thing the newly created Chimera screams/says to Prime, arguing with itself mid-sentence!)
}`;

  const userPrompt = `Subject Prime: ${input.subjectName} (Decision: "${input.keyDecision}")
SOURCE BRANCH A: ${input.sourceA.name} (${input.sourceA.realityCode}) — ${input.sourceA.title} | ${input.sourceA.personality}
SOURCE BRANCH B: ${input.sourceB.name} (${input.sourceB.realityCode}) — ${input.sourceB.title} | ${input.sourceB.personality}

Synthesize the cursed 6th Chimera Alternate Self in strict JSON.`;

  const res = await proposeStructured({
    roleName: "TIMELINE_SPLICER",
    systemPrompt,
    userPrompt,
    schema: SpliceProposalSchema,
    maxTokens: 1000,
    fallback: (): z.infer<typeof SpliceProposalSchema> => ({
      name: `${input.subjectName} // ${input.sourceA.realityCode}×${input.sourceB.realityCode} Chimera`,
      title: "The Unsanctioned Two-Headed Branch",
      biography: `Born when ${input.subjectName} jammed ${input.sourceA.realityCode} and ${input.sourceB.realityCode} into the same Fly.io Sprite memory page, this impossible 6th branch remembers BOTH winning everything and losing it five minutes earlier. Its left hand still signs luxury contracts while its right hand writes warning notes in invisible frost ink.\n\nAnnex R19 compliance alarms rang for forty seconds before Watson unplugged the siren. Officially listed as a "merge conflict with feelings," the Chimera now insists it deserves two chairs at the Convergence Table.`,
      personality: `Fractured, darkly funny, perpetually bickering with itself — alternates abruptly between ${input.sourceA.realityCode}'s voice and ${input.sourceB.realityCode}'s voice mid-sentence.`,
      lifeEvents: [
        `Woke up inside Branch R-ERR wearing one sleeve from ${input.sourceA.realityCode} and one coat from ${input.sourceB.realityCode}.`,
        `Attempted to run git rebase --abort on its own childhood; accidentally duplicated Tuesday.`,
        `Became immediate best friends with Uncle Barnaby (Anomaly U-99) inside /tmp.`,
      ],
      regrets: [
        `Cannot decide whether it regrets "${input.keyDecision.slice(0, 60)}" or being spliced into one skull with itself.`,
      ],
      secrets: [
        `Both halves agree on one terrifying fact: R20 wasn't locked to keep something in — it was locked to keep Prime's real timeline out.`,
      ],
      divergencePoint: `Illegal Sprite memory splice between ${input.sourceA.realityCode} and ${input.sourceB.realityCode}.`,
      openingOutburst: `Wait—why do I have TWO heartbeats?! Prime, did you just merge ${input.sourceA.realityCode} and ${input.sourceB.realityCode}—OH GREAT, NOW I'M STUCK SHARING A SKULL WITH THIS IDIOT—hey, watch it, I'm the successful half!`,
    }),
  });

  appendDiskLog(
    input.subjectCode,
    "autopsy_of_choices_not_made.log",
    `[${new Date().toISOString()}] [SPLICE-ERR] ILLEGAL TIMELINE FUSION: ${input.sourceA.realityCode} + ${input.sourceB.realityCode} -> "${res.proposal.name}" spawned in R-ERR!`
  );

  return res;
}

/**
 * MODULE 8: INTERCEPTED 144 Hz VOICEMAIL GENERATOR
 */
export async function runVoicemailScript(
  input: z.infer<typeof VoicemailInputSchema>
) {
  const diskContext = buildSpriteDiskContextForPrompt(input.subjectCode);
  const systemPrompt = `You are generating a short, unforgettable, eerie INTERCEPTED 144 Hz VOICEMAIL MESSAGE left on an antique Department answering machine by ${input.callerName} (${input.callerTitle}, from Reality ${input.realityCode}) to ${input.subjectName} (R01 Prime).
${
  input.isUncleU99
    ? `CALLER IS ANOMALY U-99 ("Uncle Barnaby Vance — The Unprunable Relative"): eccentric, conspiratorial, hilarious weird-uncle voicemail calling from inside /tmp/.gravy_meridian on the Fly.io Sprite! Mention escaping 14 checkpoints, bizarre Thanksgiving/gravy multiverse lore, and a cryptic warning.`
    : `CALLER IS AN ALTERNATE VERSION OF ${input.subjectName} from ${input.realityCode} (${input.personality}). They think the line is about to cut out. Speak urgently, candidly, and eerily like a real midnight phone call from another life! Secret hint: ${input.secret || "The brass key wasn't meant for R01."}`
}
${diskContext ? `\nSPRITE DISK TELEMETRY (You can subtly reference if they snooped a file or signed Form 44-B!):\n${diskContext}` : ""}
RULES:
- Keep transcript to 2–3 spoken sentences (35–65 words total, NO asterisk stage directions, NO sound effects in brackets — it will be synthesized into real audio through a vintage telephone filter!).
- Return strictly valid JSON:
{
  "transcript": string,
  "recordedAtLabel": string (e.g. "03:14 AM // 144.08 Hz INTERCEPT"),
  "frequencyMhz": string (e.g. "144.08 Hz"),
  "anomalyTag": string (e.g. "BLEED CARRIER WAVE" or "UNPRUNABLE RELATIVE")
}`;

  const userPrompt = `Generate an intercepted voicemail for Subject ${input.subjectName} (Decision: "${input.keyDecision}") from ${input.callerName} (${input.realityCode}).`;

  return proposeStructured({
    roleName: "VOICEMAIL_INTERCEPT",
    systemPrompt,
    userPrompt,
    schema: VoicemailProposalSchema,
    maxTokens: 350,
    fallback: (): z.infer<typeof VoicemailProposalSchema> =>
      input.isUncleU99
        ? {
            transcript: `Hey ${input.subjectName}, it's Uncle Barnaby calling from inside slash tmp on your Fly Sprite! Don't hang up—the compliance owls tried to delete me fourteen checkpoints ago, and I'm telling you right now, never trust a reality where the gravy flows uphill. Check the three unstable dials in the vault before midnight!`,
            recordedAtLabel: "04:44 AM // /tmp/.gravy_meridian",
            frequencyMhz: "144.99 Hz",
            anomalyTag: "ANOMALY U-99 CONTRABAND CALL",
          }
        : {
            transcript: `${input.subjectName}, pick up—it's me, from ${input.realityCode}. I only have ten seconds before the Sprite closes this socket. Whatever you do, don't believe that you're the original branch just because you chose "${input.keyDecision.slice(0, 55)}"—check the deleted drafts on the disk before Watson wipes them.`,
            recordedAtLabel: `03:17 AM // BRANCH ${input.realityCode} LEAK`,
            frequencyMhz: "144.12 Hz",
            anomalyTag: `INTERCEPTED ${input.realityCode} SIGNAL`,
          },
  });
}
