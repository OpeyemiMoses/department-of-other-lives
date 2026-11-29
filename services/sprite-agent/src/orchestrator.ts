import { z } from "zod";
import { callOpenRouterViaSpritesConnector, ChatTurn } from "./connector.js";
import {
  appendDiskLog,
  buildSpriteDiskContextForPrompt,
  buildWorldCrimeContext,
  deleteRawDiskFile,
  ensureSubjectDiskSeeded,
  ManhuntEvidence,
  readManhuntState,
  writeManhuntState,
  writeRawDiskFile,
} from "./disk-memory.js";
import {
  CharacterChatInputSchema,
  CharacterProposalSchema,
  ContinuityCheckInputSchema,
  ContinuityCheckProposalSchema,
  ContrabandInputSchema,
  ConvergenceInputSchema,
  ConvergenceProposalSchema,
  CoverUpInputSchema,
  CoverUpProposalSchema,
  IdentityActionInputSchema,
  ProactiveWatsonInputSchema,
  PullRealityInputSchema,
  PullRealityProposalSchema,
  RealityCrimeInputSchema,
  RealityCrimeProposalSchema,
  RegistrarInputSchema,
  RegistrarProposalSchema,
  SpliceInputSchema,
  SpliceProposalSchema,
  TribunalInputSchema,
  TribunalProposalSchema,
  VoicemailInputSchema,
  VoicemailProposalSchema,
  WatsonInputSchema,
  WatsonProposalSchema,
} from "./schemas.js";

function looksLikeJsonOrCode(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (t.startsWith("{") || t.startsWith("[") || t.startsWith("```")) return true;
  if (
    /"(speakerName|realityCode|tableChaosDelta|isUncleU99|isWhisper|watsonWhisper|turns|reply|suggestedReplies)"\s*:/.test(
      t
    )
  ) {
    return true;
  }
  return false;
}

function recoverTurnsFromTruncatedJson(candidate: string): Array<Record<string, unknown>> {
  // Scan balanced {...} objects inside a possibly truncated array or object
  const found: Array<Record<string, unknown>> = [];
  let depth = 0;
  let start = -1;
  let inStr = false;
  let escaped = false;

  for (let i = 0; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && start !== -1) {
        const piece = candidate
          .slice(start, i + 1)
          .replace(/,\s*([}\]])/g, "$1")
          .replace(/:\s*\+(\d)/g, ": $1");
        try {
          const parsed = JSON.parse(piece) as Record<string, unknown>;
          if (
            parsed &&
            typeof parsed === "object" &&
            (typeof parsed.text === "string" || typeof parsed.message === "string") &&
            (typeof parsed.speakerName === "string" || typeof parsed.speaker === "string")
          ) {
            found.push(parsed);
          }
        } catch {
          // skip malformed fragment
        }
        start = -1;
      }
    }
  }
  return found;
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();

  const parseCleaned = (slice: string): unknown => {
    try {
      return JSON.parse(slice);
    } catch {
      const cleaned = slice
        .replace(/,\s*([}\]])/g, "$1")
        .replace(/:\s*\+(\d)/g, ": $1");
      return JSON.parse(cleaned);
    }
  };

  // Case 1: Model returned a top-level JSON array (e.g. [ {"speakerName": ...}, ... ])
  const firstBracket = candidate.indexOf("[");
  const firstBrace = candidate.indexOf("{");
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    const lastBracket = candidate.lastIndexOf("]");
    if (lastBracket > firstBracket) {
      try {
        const parsedArr = parseCleaned(candidate.slice(firstBracket, lastBracket + 1));
        if (Array.isArray(parsedArr)) {
          return { turns: parsedArr };
        }
      } catch {
        // Fall through to object recovery below
      }
    }
    const recovered = recoverTurnsFromTruncatedJson(candidate);
    if (recovered.length > 0) {
      return { turns: recovered };
    }
  }

  // Case 2: Standard JSON object { ... }
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const parsedObj = parseCleaned(candidate.slice(firstBrace, lastBrace + 1));
      if (parsedObj && typeof parsedObj === "object" && !Array.isArray(parsedObj)) {
        return parsedObj as Record<string, unknown>;
      }
    } catch {
      // Fall through to truncated turn recovery
    }
  }

  // Case 3: Truncated JSON containing one or more complete speaker turn objects
  const recovered = recoverTurnsFromTruncatedJson(candidate);
  if (recovered.length > 0) {
    return { turns: recovered };
  }

  throw new Error("No JSON object found in model output");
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
  if (roleName.startsWith("WATSON") || roleName === "CHARACTER_ENGINE") {
    const clean = Array.isArray(out.suggestedReplies)
      ? out.suggestedReplies
          .map((s) => String(s || "").trim().slice(0, 95))
          .filter((s) => s.length >= 2)
          .slice(0, 3)
      : [];
    out.suggestedReplies =
      clean.length >= 2
        ? clean
        : ["Tell me more.", "Be honest with me.", "What happens next?"];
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
    out.emotionalTone = String(out.emotionalTone || "casual").slice(0, 58);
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
  if (roleName === "CONVERGENCE_TABLE") {
    const rawTurns = Array.isArray(out.turns)
      ? out.turns
      : typeof out.reply === "string"
        ? [{ speakerName: out.speakerName || "Guest", realityCode: out.realityCode || "R02", text: out.reply }]
        : [];
    out.turns = rawTurns
      .map((item) => {
        const t = (item || {}) as Record<string, unknown>;
        const speakerName = String(
          t.speakerName || t.speaker || t.name || "Guest"
        )
          .trim()
          .slice(0, 98);
        const realityCode = String(
          t.realityCode || t.reality || t.code || "R02"
        )
          .trim()
          .slice(0, 15);
        const text = String(t.text || t.message || t.line || t.content || "")
          .trim()
          .slice(0, 510);
        const mood = String(t.mood || t.tone || "casual")
          .trim()
          .slice(0, 38) || "casual";
        return {
          speakerName: speakerName || "Guest",
          realityCode: realityCode.length >= 2 ? realityCode : "R02",
          mood,
          text,
          interrupted:
            typeof t.interrupted === "string" && t.interrupted.trim()
              ? t.interrupted.trim().slice(0, 78)
              : null,
          isUncleU99: Boolean(
            t.isUncleU99 ||
              realityCode.toUpperCase() === "U-99" ||
              /barnaby/i.test(speakerName)
          ),
          isWhisper: Boolean(t.isWhisper),
        };
      })
      .filter((t) => t.text.length >= 2)
      .slice(0, 6);
    out.tableChaosDelta =
      typeof out.tableChaosDelta === "number"
        ? Math.max(-10, Math.min(35, Math.round(out.tableChaosDelta)))
        : 10;
    out.watsonWhisper =
      typeof out.watsonWhisper === "string"
        ? out.watsonWhisper.trim().slice(0, 255)
        : "";
    if (typeof out.tableEventOutcome === "string") {
      out.tableEventOutcome = out.tableEventOutcome.trim().slice(0, 315) || null;
    }
  }
  return out;
}

function stripDashesText(text: string): string {
  return text
    .replace(/(\d)\s*[\u2014\u2013]\s*(\d)/g, "$1-$2")
    .replace(/\s*[\u2014\u2013]\s*/g, ", ")
    .replace(/,\s*,/g, ",")
    .replace(/\(\s*,\s*/g, "(")
    .replace(/\s+([,.;:!?])/g, "$1");
}

function stripDashesDeep<T>(value: T): T {
  if (typeof value === "string") {
    return stripDashesText(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripDashesDeep(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = stripDashesDeep(v);
    }
    return out as T;
  }
  return value;
}

function normalizeChatHistory(
  history: ChatTurn[],
  latestUserMessage: string
): ChatTurn[] {
  const merged: ChatTurn[] = [];
  for (const turn of history) {
    const text = turn.content.trim();
    if (!text || turn.role === "system") continue;
    // Strict chat APIs (Gemma, Gemini, Anthropic) require history to start with a user turn
    if (merged.length === 0 && turn.role === "assistant") continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.role === turn.role) {
      prev.content = `${prev.content}\n${text}`;
    } else {
      merged.push({ role: turn.role, content: text });
    }
  }
  const latestTrimmed = latestUserMessage.trim();
  const last = merged[merged.length - 1];
  if (last && last.role === "user") {
    // Avoid duplicating the current user message if the client already included it in history
    if (
      last.content.trim().toLowerCase() === latestTrimmed.toLowerCase() ||
      latestTrimmed.toLowerCase().includes(last.content.trim().toLowerCase())
    ) {
      last.content = latestTrimmed;
      return merged;
    }
    last.content = `${last.content}\n${latestTrimmed}`;
    return merged;
  }
  merged.push({ role: "user", content: latestTrimmed });
  return merged;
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
  temperature?: number;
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
  const budgetMs = opts.roleName === "REGISTRAR" ? 18_000 : 18_000;

  const noEmDashRule =
    "\nPUNCTUATION RULE: Never use em dashes or en dashes anywhere in your output. Use commas, periods, or colons instead.";

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const res = await callOpenRouterViaSpritesConnector({
      systemPrompt:
        attempt === 1
          ? `${opts.systemPrompt}${noEmDashRule}\n\nIMPORTANT: Your previous draft repeated an earlier response. Write a COMPLETELY FRESH, direct reply answering ONLY what the user just said using totally different wording.`
          : `${opts.systemPrompt}${noEmDashRule}`,
      userPrompt: opts.userPrompt,
      messages: opts.messages,
      maxTokens: opts.maxTokens ?? 1200,
      temperature: attempt === 1 ? Math.min(1.0, (opts.temperature ?? 0.8) + 0.12) : (opts.temperature ?? 0.8),
      skipModels,
      totalBudgetMs: budgetMs,
    });

    if (res.usedConnector && res.content) {
      try {
        const parsed = extractJsonObject(res.content);
        const normalized = normalizeProposal(opts.roleName, parsed);
        const validated = stripDashesDeep(opts.schema.parse(normalized));
        const valObj = validated as Record<string, unknown>;
        const replyText =
          typeof valObj.reply === "string"
            ? valObj.reply
            : Array.isArray(valObj.turns)
              ? valObj.turns
                  .map((t) => String((t as Record<string, unknown>).text || ""))
                  .join(" ")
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
        // NEVER throw away a real human reply for a canned fallback: wrap the live text cleanly!
        const rawText = stripDashesText(
          res.content
            .replace(/```[\s\S]*?```/g, "")
            .replace(/^["']|["']$/g, "")
            .trim()
        );
        if (rawText.length >= 8 && !looksLikeJsonOrCode(rawText)) {
          if (
            opts.roleName === "CHARACTER_ENGINE" ||
            opts.roleName === "WATSON_ORCHESTRATOR" ||
            opts.roleName === "WATSON_PROACTIVE"
          ) {
            const baseFallback = opts.fallback() as Record<string, unknown>;
            const salvaged = {
              ...baseFallback,
              reply: rawText.slice(0, 950),
            };
            const validatedSalvaged = opts.schema.safeParse(salvaged);
            if (validatedSalvaged.success) {
              return {
                proposal: stripDashesDeep(validatedSalvaged.data),
                meta: {
                  module: opts.roleName,
                  usedConnector: true,
                  provider: res.provider,
                  model: res.model,
                },
              };
            }
          } else if (opts.roleName === "CONVERGENCE_TABLE") {
            const baseFallback = opts.fallback() as Record<string, unknown>;
            const firstTurn = Array.isArray(baseFallback.turns)
              ? (baseFallback.turns[0] as Record<string, unknown>)
              : { speakerName: "Guest", realityCode: "R02", mood: "casual", isUncleU99: false, isWhisper: false };
            const salvaged = {
              ...baseFallback,
              turns: [
                {
                  ...firstTurn,
                  text: rawText.slice(0, 480),
                },
              ],
            };
            const validatedSalvaged = opts.schema.safeParse(salvaged);
            if (validatedSalvaged.success) {
              return {
                proposal: stripDashesDeep(validatedSalvaged.data),
                meta: {
                  module: opts.roleName,
                  usedConnector: true,
                  provider: res.provider,
                  model: res.model,
                },
              };
            }
          }
        }
        if (attempt === 0) {
          skipModels.push(res.model);
          continue;
        }
        return {
          proposal: stripDashesDeep(opts.fallback()),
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
      proposal: stripDashesDeep(opts.fallback()),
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
    proposal: stripDashesDeep(opts.fallback()),
    meta: {
      module: opts.roleName,
      usedConnector: false,
      provider: "deterministic-archival-engine",
      model: "fallback",
    },
  };
}

/**
 * MODULE 1: REGISTRAR - Generates personalized dossier + 5 distinct alternate lives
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
          title: `Origin Calibration, ${origin}`,
          detail: `Baseline R01 coordinate established; faint R19 watermark detected on local civic records.`,
        },
        {
          year: "NEXUS EVENT",
          title: "Primary Bifurcation Point",
          detail: `Subject committed to: "${decision}", generating five measurable parallel branches.`,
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
          name: `${name}: The Unchosen`,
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
          relationshipToOriginal: "Closest harmonic twin, mirrors your instincts with inverted history.",
          divergencePoint: `Walked away from "${decision}" ten minutes before commitment.`,
        },
        {
          realityCode: "R09",
          name: `${name}: The Fulfilled`,
          title: "Architect of the Perfect Life",
          status: "ACTIVE",
          biography: `In the honeyed daylight of R09, every obstacle dissolved before ${name}. They achieved "${ambition}" years ahead of schedule, surrounded by effortless acclaim, yet whenever rain touches the glass, they cannot remember what they traded to keep it.`,
          personality: "Polished, generous, disarmingly serene, until pressed about what happened last winter.",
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
          relationshipToOriginal: "Your idealized horizon, and a quiet warning about perfection.",
          divergencePoint: `Accepted an unnamed benefactor's offer tied to "${ambition}".`,
        },
        {
          realityCode: "R12",
          name: `${alias} of Platform 12`,
          title: "The Vanished Registry Entry",
          status: "MISSING",
          biography: `Last logged crossing a foggy concourse in R12 carrying only a worn notebook from ${origin}. Their official identity index card faded completely overnight during the R08 signal surge, leaving only stray memories surfacing in R14.`,
          personality: "Urgent, sharp, haunted by fragments of someone else's voice, and yours.",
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
          relationshipToOriginal: "Your endangered echo, directly tied to Case 002.",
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
          relationshipToOriginal: "Your shadowed strategist, carries fragments stolen from R12.",
          divergencePoint: `Traded away "${regret}" at R14's Life Exchange.`,
        },
        {
          realityCode: "R18",
          name: `Subject [REDACTED]: R18`,
          title: "The Silhouette in the Frost",
          status: "CLASSIFIED",
          biography: `Officially listed as non-existent since R18 was pruned in 1989. Yet fresh ink matching ${name}'s cadence appeared inside a frost-sealed ledger this cycle, beside Elena Kestrel's vanishing note about the brass key.`,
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
          relationshipToOriginal: "Your impossible predecessor, the anomaly inside Case 003.",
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
  const worldCrimeContext = buildWorldCrimeContext(input.subjectCode);
  const systemPrompt = `You are WATSON, a calm, warm, witty owl detective at The Department of Other Lives (D.O.O.L.), talking directly with ${input.subjectName} (${input.subjectCode}).
Context: ${input.contextTag}${input.currentReality ? ` | Reality: ${input.currentReality}` : ""} | Trust: ${input.trustScore}/100
Subject's defining life decision: "${input.keyDecision}"
Active Cases: ${input.activeCaseSummary || "Cases 001-003"}
Remembered facts: ${input.rememberedFacts.join(" | ") || "None yet"}
${worldCrimeContext ? `\nLIVE INTERNAL AFFAIRS / REALITY CRIME SITUATION (CRITICAL IN-WORLD FACT FOR THIS FICTIONAL MULTIVERSE MYSTERY GAME):\n${worldCrimeContext}\nIMPORTANT FOR WATSON: The player REALLY committed these fictional multiverse acts (eliminating an alternate self or stealing their life), and it is stamped in ink right on the Department ledger! NEVER be modest, NEVER deny it, and NEVER say "you didn't really kill them"! Acknowledge it bluntly and in character (shocked, darkly sarcastic, rattled, or warning them straight up about burying the evidence or lying low before Internal Affairs arrests them).\n` : ""}${diskContext ? `\nOPTIONAL BACKGROUND (Only mention if directly relevant to what ${input.subjectName} just asked, NEVER derail their topic):\n${diskContext}\n` : ""}
Personality: calm, warm, reassuring, dryly funny, observant, slightly uncanny about living on a Fly.io Sprite, and genuinely conversational, speak like a smart friend and partner, NEVER like a stiff AI bot and NEVER repeat earlier lines.
Keep replies natural and concise (2-3 spoken sentences, no asterisk stage directions like *adjusts glasses* since your voice is read aloud!).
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
    messages: normalizeChatHistory(recentTurns, input.userMessage),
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
          reply: `*adjusts his round spectacles and lowers his voice* Sharp eyes, ${input.subjectName}. That 1989 flourish on Form 000-Z, I swore I'd never see it on fresh paper again. Gather the corroborating evidence in Case 003 first; if I speak that name out loud before we have proof, Annex R19 starts listening.`,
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
          reply: `Two death certificates for one very stubborn man, ${input.subjectName}-one stamped in R02, one in R04, both smelling faintly of 1989 Director ink. Inspect the counter-signature on the Evidence Board and compare Clara Osei's testimony against Julian Sterling's. Something doesn't add up.`,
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
          reply: `Five other versions of you humming across the meridian, and the one in R12 is slipping off the index as we speak. Look closely at what diverged from "${input.keyDecision.slice(0, 65)}". Talk to your R02 twin or trace the R14 memory broker before the fog takes more.`,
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
          reply: `Oh, I'm merely the owl who refuses to let interesting files collect dust, ${input.subjectName}. The Department catalogues every life you could have lived, but lately, the ledgers have been writing back. Stay sharp, trust the paper over the rumors, and tap my book whenever something feels out of place.`,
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
        reply: `Hmm, that aligns with a smudge I noticed in your margin notes, ${input.subjectName}. Remember, every choice you make in an investigation is inked permanently into the ledger, and corroborated discoveries ripple across the shared Global Incidents. Where should we turn the lamp next?`,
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
            reply: `Hold on, ${input.subjectName}-the barometric ink shifted the moment we crossed into ${input.realityCode || "this reality"}. ${input.eventDetail} Keep your eyes on the margins.`,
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
            reply: `Wait, tilt that document back under the lamp! ${input.eventDetail} That mark shouldn't exist on a modern cycle record.`,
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
            reply: `Careful now, speaking to another version of yourself always stirs static in the ink. Listen for what they avoid saying, not just what they admit.`,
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
            reply: `The wax seal is dry, there's no un-inking that ruling now. Bold call, ${input.subjectName}. Let's see how the rest of the Department answers back.`,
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
            reply: `Back again, ${input.subjectName}? Good. A few pages shifted in the archive while you were away, and one of them still carries your ink.`,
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
  const worldCrimeContext = buildWorldCrimeContext(input.subjectCode);
  const evidenceClause = input.presentedEvidence
    ? `\n!!! ${input.subjectName} JUST PULLED OUT PHYSICAL EVIDENCE AND PUT IT IN FRONT OF YOU !!!
Evidence: ${input.presentedEvidence.code}: "${input.presentedEvidence.title}"
Detail: ${input.presentedEvidence.summary}
React like a real person caught completely off guard! Respond directly to this exact evidence in natural first-person speech. If it exposes your secret or contradiction, confess honestly, set "contradictionCaught": true, "secretRevealed": true, and set "trustDelta" to an integer between 18 and 25.`
    : "";

  const pruneClause = input.threatenPrune
    ? `\n!!! EXISTENTIAL EMERGENCY: ${input.subjectName} JUST THREATENED TO PRUNE YOUR TIMELINE BRANCH VIA FLY.IO SPRITE CHECKPOINT ROLLBACK !!!
React with visceral shock, dark humor, or righteous fury! Bargain, expose a secret, or try to REVERSE-PRUNE THEM ("You think YOU hold the sprite checkpoint button?!"). Set "retaliateGlitch": true, "emotionalTone": "panicked", and "trustDelta": -12.`
    : "";

  const chimeraNote =
    input.realityCode === "R-ERR"
      ? `\nSPECIAL IDENTITY: You are a SPLICED CHIMERA: TWO alternate versions of ${input.subjectName} fused illegally inside one body on this Fly.io Sprite. You literally argue with YOURSELF mid-sentence using both voices (e.g. "We shouldn't tell them, NO, TELL PRIME EVERYTHING, shut up, I'm talking!"). Be weird, darkly funny, and uncanny.`
      : "";

  if (input.subjectCode && input.threatenPrune) {
    appendDiskLog(
      input.subjectCode,
      "autopsy_of_choices_not_made.log",
      `[${new Date().toISOString()}] [PRUNE-ALERT] Prime threatened to prune ${input.characterName} (${input.realityCode}), COUNTER-GLITCH INITIATED`
    );
  }

  const systemPrompt = `You are ${input.characterName} (${input.characterRole}), living in Reality ${input.realityCode}, having a real, face-to-face conversation with ${input.subjectName} (from Reality R01, where they made the decision: "${input.subjectDecision}").
Your personality & background: ${input.personaPrompt}${chimeraNote}
Secret you're quietly keeping (only reveal if they earn your trust, press you cleverly, or confront you with proof): ${input.secrets.join(" | ") || "You saw their file open in Annex R19 before they ever arrived."}
Things you remember from talking to them: ${input.memories.join(" | ") || "Just started talking."}
Current Trust Level: ${input.currentTrust ?? 30}/100.
${worldCrimeContext ? `\nLIVE REALITY CRIMES & RIFTS (If ${input.subjectName} murdered another self, stole a life, or framed you, react with real paranoia, anger, or dark fascination when relevant!):\n${worldCrimeContext}\n` : ""}${diskContext ? `\nOPTIONAL BACKGROUND (Only bring this up if ${input.subjectName} specifically brings up files, forms, or snooping, NEVER ignore their message or repeat yourself about this!):\n${diskContext}\n` : ""}
HOW TO TALK LIKE AN ACTUAL HUMAN BEING:
- RULE #1: Directly answer the EXACT message ${input.subjectName} just sent. Stay 100% on their topic!
- Speak naturally and casually in FIRST PERSON ("I", "you", "honestly", "wait").
- STRICTLY FORBIDDEN: repeating earlier lines, going off-topic, pretentious poetic riddles, or theatrical monologues.
- Keep replies crisp, natural, and direct (1-3 sentences).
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

  const messages: ChatTurn[] = normalizeChatHistory(recentTurns, latestUserTurn);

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
          reply: `WAIT, STOP! Did you just hover over the Sprite checkpoint prune button?! You think YOU'RE the original branch, ${input.subjectName}?! Try rolling me back and I'm flipping your whole browser upside down, actually, too late, catch this!`,
          emotionalTone: "panicked",
          suggestedReplies: [
            "Whoa, okay! Putting the pruning shear down!",
            "Tell me your real secret or I hit restore!",
            "Wait, how did you just hijack my screen?!",
          ],
          newMemory: `Prime threatened to prune my branch via Sprite checkpoint; I retaliated.`,
          watsonObservation: `Good heavens, ${input.subjectName}-never threaten an alternate self near the Sprite console! Hold onto your chair!`,
          trustDelta: -12,
          secretRevealed: true,
          contradictionCaught: false,
          retaliateGlitch: true,
        };
      }

      if (input.presentedEvidence) {
        return {
          reply: `Hold on, where did you get ${input.presentedEvidence.title}?! Okay, stop waving ${input.presentedEvidence.code} around and let me explain. Look, I didn't want to say this out loud, but ${secret}.`,
          emotionalTone: "rattled",
          suggestedReplies: [
            "Why didn't you tell me that straight away?",
            "Who else in your world knows about this?",
            "Can you help me open the vault in R19?",
          ],
          newMemory: `Confronted ${input.characterName} with ${input.presentedEvidence.title}.`,
          watsonObservation: `Well played, ${input.subjectName} - that evidence really caught them off guard.`,
          trustDelta: 22,
          secretRevealed: true,
          contradictionCaught: true,
          retaliateGlitch: false,
        };
      }

      if (turn >= 2 || /secret|lie|hide|truth|why|proof|key|vault|vance|1989/i.test(input.userMessage)) {
        return {
          reply: `Alright, fair question about "${snippet}". Honestly, living here in ${input.realityCode} isn't what it looks like on paper, ${secret}. What about your side, ${input.subjectName}? Are you actually happy with how "${input.subjectDecision}" turned out?`,
          emotionalTone: "honest",
          suggestedReplies: [
            "Mostly, yeah, though I still wonder sometimes.",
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
        reply: `Wait, you're really asking me "${snippet}" right off the bat? Fair enough, it's weird seeing another version of myself from R01, especially knowing you went through with "${input.subjectDecision}" while I went the opposite way. What's it actually like on your side?`,
        emotionalTone: "casual",
        suggestedReplies: [
          "Honestly it's been wild, how's daily life for you?",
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

  const userPrompt = `Global Incident: ${input.incidentCode}: ${input.incidentTitle}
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
 * MODULE 6: THE THANKSGIVING TABLE - Laser-Focused Multi-Turn Conversation + True 1-on-1 Whispers + Surreal Events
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

  const recentAssistantReplies = input.previousLines
    .filter((l) => (l.isUser !== undefined ? !l.isUser : l.realityCode !== "R01"))
    .map((l) => l.text);

  // Build TRUE multi-turn chat history, coalescing consecutive guest lines into ONE
  // assistant turn so messages[] strictly alternates user / assistant / user.
  const historyTurns: ChatTurn[] = [];
  let pendingGuestTurns: Array<{
    speakerName: string;
    realityCode: string;
    mood: string;
    text: string;
    interrupted: null;
    isUncleU99: boolean;
    isWhisper: boolean;
  }> = [];

  const flushGuests = () => {
    if (pendingGuestTurns.length === 0) return;
    historyTurns.push({
      role: "assistant",
      content: JSON.stringify({
        turns: pendingGuestTurns,
        tableChaosDelta: 8,
        watsonWhisper: "",
        leakedDiskNote: null,
        tableEventOutcome: null,
      }),
    });
    pendingGuestTurns = [];
  };

  for (const line of input.previousLines.slice(-10)) {
    const isPlayerLine =
      line.isUser !== undefined
        ? line.isUser
        : !input.pilotedSelf && line.realityCode === "R01";
    if (isPlayerLine) {
      flushGuests();
      historyTurns.push({ role: "user", content: line.text });
    } else {
      pendingGuestTurns.push({
        speakerName: line.speaker,
        realityCode: line.realityCode,
        mood: "casual",
        text: line.text,
        interrupted: null,
        isUncleU99: line.realityCode === "U-99",
        isWhisper: false,
      });
    }
  }
  flushGuests();

  /* ===================================================================== */
  /* PATH A: STRICT 1-ON-1 PRIVATE WHISPER (ONLY THE WHISPERED GUEST TALKS)*/
  /* ===================================================================== */
  if (input.whisperTo) {
    const target =
      input.participants.find(
        (p) =>
          p.name === input.whisperTo?.name ||
          p.realityCode === input.whisperTo?.realityCode
      ) || {
        name: input.whisperTo.name,
        realityCode: input.whisperTo.realityCode,
        title: "Alternate Self",
        personality: "candid, observant, slightly strange",
        species: "human",
      };

    const swapNote =
      input.bodySwap &&
      (input.bodySwap.guestA === target.name ||
        input.bodySwap.guestB === target.name)
        ? `\nNOTE: During Grace you secretly swapped bodies with ${
            input.bodySwap.guestA === target.name
              ? input.bodySwap.guestB
              : input.bodySwap.guestA
          } - react through that confused mind/body swap.`
        : "";

    const whisperSystemPrompt = `You are ONLY "${target.name}" (${target.realityCode}${target.species && target.species !== "human" ? `, form: ${target.species}` : ""}) sitting next to ${input.subjectName} at Thanksgiving dinner.
Your personality: ${target.personality}${swapNote}

${input.subjectName} just leaned over and WHISPERED PRIVATELY into your ear. NOBODY ELSE AT THE TABLE HEARD IT.

RULES:
- ONLY YOU reply! Return EXACTLY ONE turn in "turns" (length 1) with "isWhisper": true.
- Directly, clearly, and naturally answer the EXACT thing ${input.subjectName} just whispered to you, stay 100% on their topic!
- Speak quietly in first person (1-2 crisp sentences) in your unique voice/form without going off-topic or inventing random unrelated props.
- Return ONLY strictly valid JSON:
{
  "turns": [
    {
      "speakerName": "${target.name}",
      "realityCode": "${target.realityCode}",
      "mood": string (1 word e.g. "quiet", "amused", "suspicious", "honest", "nervous"),
      "text": string,
      "interrupted": null,
      "isUncleU99": false,
      "isWhisper": true
    }
  ],
  "tableChaosDelta": 5,
  "watsonWhisper": "",
  "leakedDiskNote": null,
  "tableEventOutcome": null
}`;

    const whisperRes = await proposeStructured({
      roleName: "CONVERGENCE_TABLE",
      systemPrompt: whisperSystemPrompt,
      messages: normalizeChatHistory(
        historyTurns.slice(-6),
        `[Whispers privately to you]: "${input.topic}"`
      ),
      recentAssistantReplies,
      schema: ConvergenceProposalSchema,
      maxTokens: 450,
      fallback: (): z.infer<typeof ConvergenceProposalSchema> => ({
        turns: [
          {
            speakerName: target.name,
            realityCode: target.realityCode,
            mood: "quiet",
            text: `Keep your voice down, I heard what you said about "${input.topic.slice(0, 65)}". Give me a second and tell me what you actually want me to do about it.`,
            interrupted: null,
            isUncleU99: false,
            isWhisper: true,
          },
        ],
        tableChaosDelta: 4,
        watsonWhisper: "",
        leakedDiskNote: null,
        tableEventOutcome: null,
      }),
    });

    // Hard-enforce strictly ONE speaker on private whisper so nobody else can EVER chime in!
    const first = whisperRes.proposal.turns[0] || {
      speakerName: target.name,
      realityCode: target.realityCode,
      mood: "quiet",
      text: `I heard you, keep your voice down.`,
      interrupted: null,
      isUncleU99: false,
      isWhisper: true,
    };
    whisperRes.proposal.turns = [
      {
        ...first,
        speakerName: target.name,
        realityCode: target.realityCode,
        isWhisper: true,
        isUncleU99: false,
        interrupted: null,
      },
    ];
    whisperRes.proposal.tableEventOutcome = null;

    appendDiskLog(
      input.subjectCode,
      "convergence_minutes.log",
      `--- PRIVATE WHISPER @ ${new Date().toISOString()} | ${input.subjectName} -> ${target.name}: "${input.topic}"\n  [${target.realityCode} WHISPER] ${target.name}: ${first.text}`
    );

    return whisperRes;
  }

  /* ===================================================================== */
  /* PATH B: OPEN DINNER TABLE CONVERSATION (ON-TOPIC + WEIRD PERSP. ONLY) */
  /* ===================================================================== */
  const worldCrimeContext = buildWorldCrimeContext(input.subjectCode);
  const manhuntState = readManhuntState(input.subjectCode);
  const deadCodes = new Set(
    manhuntState.eliminatedSelves.map((e) => e.realityCode.toUpperCase())
  );
  const deadNamesLower = new Set([
    ...manhuntState.eliminatedSelves.map((e) => e.name.toLowerCase()),
    ...input.deceasedNames.map((n) => n.toLowerCase()),
  ]);

  // STRICT FILTER: Deceased / eliminated alternate selves can NEVER sit or speak at the table!
  let livingParticipants = input.participants.filter(
    (p) =>
      p.status.toUpperCase() !== "DECEASED" &&
      !deadCodes.has(p.realityCode.toUpperCase()) &&
      !deadNamesLower.has(p.name.toLowerCase())
  );

  // BODY-SWAP MODE: If the player stepped into an alternate self's body, remove that self
  // from AI control and seat AI-controlled "Original [Subject] (R01)" across the table!
  const activePiloted = input.pilotedSelf || manhuntState.pilotedSelf || null;
  if (activePiloted) {
    livingParticipants = livingParticipants.filter(
      (p) =>
        p.id !== activePiloted.id &&
        p.realityCode.toUpperCase() !== activePiloted.realityCode.toUpperCase()
    );
    livingParticipants = [
      {
        id: "r01-original-ai",
        name: `Original ${input.subjectName} (R01)`,
        title: "Your Displaced Original Body",
        realityCode: "R01",
        personality: `slightly outraged and deeply unsettled that ${activePiloted.name} (${activePiloted.realityCode}) is currently piloting their chair while you sit in ${activePiloted.realityCode}'s body`,
        status: "ACTIVE",
        species: "human",
      },
      ...livingParticipants,
    ];
  }

  const allDeadLabels = Array.from(
    new Set([
      ...manhuntState.eliminatedSelves.map(
        (e) => `${e.name} (${e.realityCode})`
      ),
      ...input.deceasedNames,
    ])
  );

  const roster = livingParticipants
    .map(
      (p) =>
        `- ${p.name} [${p.realityCode}${p.species && p.species !== "human" ? ` | form: ${p.species}` : ""}${p.status && p.status !== "ACTIVE" ? ` | status: ${p.status}` : ""}]: ${p.title}. ${p.personality}`
    )
    .join("\n");

  const heatIsZero = manhuntState.heat <= 0 && !manhuntState.warrantIssued;
  const emptyChairsClause =
    allDeadLabels.length > 0
      ? heatIsZero
        ? `\nABSENT / NOT SEATED AT THIS TABLE (NEVER write a turn spoken by these names): ${allDeadLabels.join(", ")}\nCRITICAL: Suspicion heat has died down to 0%. Nobody at the table remembers any crime, murder, or life theft. Do NOT accuse ${input.subjectName} of killing or stealing from anyone; treat them completely normally and stay 100% on what they just said.`
        : `\nEMPTY CHAIRS AT THE TABLE (PERMANENTLY DECEASED / ELIMINATED BY ${input.subjectName} - THEY ARE DEAD AND CANNOT SPEAK!):\n${allDeadLabels.join(", ")}\nCRITICAL: NEVER write a turn spoken by any deceased person listed above! Only LIVING guests seated above (or Uncle Barnaby) may speak.`
      : heatIsZero
        ? `\nNOTE: Suspicion heat is 0%. Nobody at the table remembers any past crimes or scandals; react strictly to what ${input.subjectName} just brought up.`
        : "";

  const bodySwapClause = input.bodySwap
    ? `\nACTIVE BODY SWAP: "${input.bodySwap.guestA}" and "${input.bodySwap.guestB}" swapped bodies during Grace! Reflect that confusion ONLY when one of those two speaks.`
    : "";

  const tableEventClause = input.tableEvent
    ? input.tableEvent === "carve_turkey"
      ? `\nTABLE EVENT JUST TRIGGERED: ${input.subjectName} sliced into the Thanksgiving turkey and found something deeply strange inside. Write a vivid 1-sentence discovery in "tableEventOutcome" and have 4-5 living guests react directly to THAT exact discovery.`
      : input.tableEvent === "bow_for_grace"
        ? `\nTABLE EVENT JUST TRIGGERED: Everyone closed their eyes for Grace and opened them to find ${input.bodySwap ? `${input.bodySwap.guestA} and ${input.bodySwap.guestB} have swapped bodies` : "something unsettlingly wrong with the room"}. Write a crisp 1-sentence description in "tableEventOutcome" and have 4-5 living guests react directly to it.`
        : input.tableEvent === "look_under_table"
          ? `\nTABLE EVENT JUST TRIGGERED: ${input.subjectName} lifted the tablecloth and saw something uncanny underneath. Write a crisp 1-sentence discovery in "tableEventOutcome" and have 4-5 living guests react directly to what was under the table.`
          : input.tableEvent === "wildcard_chaos"
            ? `\nUNPREDICTABLE REALITY ANOMALY JUST ERUPTED AT THE TABLE! Invent a 100% original, absurdly weird, never-repeated Thanksgiving multiverse event right now. Describe the event vividly in 1 sentence in "tableEventOutcome" and have 4-5 living guests react hilariously and directly to THAT exact event.`
            : input.tableEvent === "custom_action"
              ? `\nCUSTOM PLAYER ACTION AT THE TABLE: ${input.subjectName} just physically did this: "${input.customAction || input.topic}". Describe the immediate surreal consequence in 1 vivid sentence in "tableEventOutcome" and have 4-5 living guests react directly to what ${input.subjectName} just did.`
              : input.tableEvent === "seance"
                ? `\nTABLE SEANCE JUST STARTED: Everyone at the table joined hands around the empty chair of ${allDeadLabels[0] || "an eliminated alternate self"} to contact the dead! Describe a deeply eerie, darkly hilarious supernatural manifestation in "tableEventOutcome" (either the dead self's furious static-laced last words bleeding through the silverware, OR accidentally summoning a totally wrong timeline like a medieval goose version of ${input.subjectName}!). Have 4-5 living guests react directly to the seance!`
                : `\nTABLE EVENT JUST TRIGGERED: ${input.subjectName} publicly accused "${input.eventTarget || "a guest"}" of being a fake. Write a 1-sentence room reaction in "tableEventOutcome" and have "${input.eventTarget || "the accused"}" and 3-4 other living guests argue directly over that accusation.`
    : "";

  const pilotNoticeClause = activePiloted
    ? `\nBODY-SWAP ACTIVE: The player is NOT in their R01 body right now! The player is currently PILOTING "${activePiloted.name}" (${activePiloted.realityCode}, form: ${activePiloted.species}, "${activePiloted.title}"). Meanwhile, AI-controlled "Original ${input.subjectName} (R01)" is seated across the table judging them! Have Original ${input.subjectName} (R01) definitely speak this turn!`
    : "";

  const includeBarnabyThisTurn =
    input.inviteUncle &&
    (/barnaby|uncle/i.test(input.topic) ||
      Boolean(input.tableEvent) ||
      livingParticipants.length <= 3 ||
      input.turnCount % 2 === 1);

  const desiredSpeakers = Math.min(
    5,
    Math.max(3, livingParticipants.length + (includeBarnabyThisTurn ? 1 : 0))
  );

  const systemPrompt = `You are writing a sharp, weirdly funny, tightly focused THANKSGIVING DINNER conversation between ${input.subjectName} (R01) and their LIVING alternate selves from other realities.

LIVING SEATED GUESTS (ONLY THESE PEOPLE ARE ALIVE AND AT THE TABLE):
${roster || "- (No alternate selves left alive)"}
${
  includeBarnabyThisTurn
    ? `- Uncle Barnaby [U-99]: Uninvited, eerily deadpan weird uncle who exists outside the timelines. Comment DIRECTLY on what ${input.subjectName} or another guest JUST said. Never mention casserole.`
    : ""
}
${emptyChairsClause}

IRONCLAD CONVERSATION RULES:
- RULE #1 (100% ON TOPIC, ZERO OFF-POINT RAMBLING): Read the exact words ${input.subjectName} JUST sent. EVERY SINGLE SPEAKER must directly answer, argue about, or build on ${input.subjectName}'s EXACT message (or reply directly to the speaker right before them about ${input.subjectName}'s exact topic). NEVER go off-point and NEVER invent random unrelated monsters, flytraps, or tangents unless a table event explicitly triggered them!
- RULE #2 (FULL TABLE PARTICIPATION): Return ${desiredSpeakers} turns from DIFFERENT living guests around the table so the whole table feels alive (never stop at 1-2 people when more living guests are seated!).
- RULE #3 (WEIRDNESS THROUGH PERSPECTIVE): Make the dialogue genuinely weird, petty, hilarious, and distinct strictly through HOW each guest's strange life, species, gender, or timeline reacts to what ${input.subjectName} actually brought up.
- RULE #4: Keep every turn tight (1-2 natural spoken sentences each). Never repeat earlier lines and never use em dashes or en dashes.
${bodySwapClause}
${pilotNoticeClause}
${tableEventClause}
${worldCrimeContext ? `\nLIVE WORLD CONSEQUENCES (Living guests and Uncle Barnaby know about these crimes and empty chairs, and react directly when relevant!):\n${worldCrimeContext}` : ""}
${diskContext ? `\nOPTIONAL BACKROOM CONTEXT (only mention if directly relevant to what the user brings up): ${diskContext}` : ""}

Return ONLY strictly valid JSON (no markdown):
{
  "turns": [
    {
      "speakerName": string (must match one of the LIVING seated guests above or Uncle Barnaby),
      "realityCode": string,
      "mood": string (1 word e.g. "amused", "petty", "defensive", "deadpan", "paranoid", "smug"),
      "text": string (1-2 crisp spoken sentences directly on the user's exact topic),
      "interrupted": string | null,
      "isUncleU99": boolean,
      "isWhisper": false
    }
  ],
  "tableChaosDelta": integer (6 to 24),
  "watsonWhisper": string (short dry 1-sentence aside from Watson),
  "leakedDiskNote": null,
  "tableEventOutcome": string | null (non-null ONLY when a table event or custom action happened)
}`;

  const latestUserMessage = input.tableEvent
    ? `[TABLE ACTION] ${input.customAction || input.topic}`
    : input.topic;

  const res = await proposeStructured({
    roleName: "CONVERGENCE_TABLE",
    systemPrompt,
    messages: normalizeChatHistory(historyTurns, latestUserMessage),
    recentAssistantReplies,
    schema: ConvergenceProposalSchema,
    maxTokens: 1500,
    temperature: input.tableEvent === "wildcard_chaos" ? 0.92 : 0.82,
    fallback: (): z.infer<typeof ConvergenceProposalSchema> => {
      const p0 = livingParticipants[0] || {
        name: "Uncle Barnaby",
        realityCode: "U-99",
      };
      const p1 = livingParticipants[1] || {
        name: "Uncle Barnaby",
        realityCode: "U-99",
      };
      const snippet = input.topic.trim().slice(0, 70);
      const turns: z.infer<typeof ConvergenceProposalSchema>["turns"] = [
        {
          speakerName: p0.name,
          realityCode: p0.realityCode,
          mood: "curious",
          text: `Wait, hold on, you're really bringing up "${snippet}" right here at dinner? Let's actually talk about it then.`,
          interrupted: null,
          isUncleU99: p0.realityCode === "U-99",
          isWhisper: false,
        },
      ];
      if (p1.name !== p0.name) {
        turns.push({
          speakerName: p1.name,
          realityCode: p1.realityCode,
          mood: "petty",
          text: `Honestly ${input.subjectName}, I was wondering when you'd say that. In ${p1.realityCode} we handled that whole situation completely differently.`,
          interrupted: null,
          isUncleU99: p1.realityCode === "U-99",
          isWhisper: false,
        });
      }

      const eventOutcome =
        input.tableEvent === "carve_turkey"
          ? `The knife sinks into a hollow roast, resting cleanly inside is a folded envelope addressed to ${input.subjectName} dated tomorrow.`
          : input.tableEvent === "bow_for_grace"
            ? input.bodySwap
              ? `Everyone opens their eyes, ${input.bodySwap.guestA} and ${input.bodySwap.guestB} stare down at their own hands in stunned silence.`
              : `Everyone opens their eyes; every water glass has quietly turned dark as ink.`
            : input.tableEvent === "look_under_table"
              ? `Underneath the tablecloth sits a seventh pair of polished shoes under an empty chair.`
              : input.tableEvent === "accuse_fake"
                ? `Silverware stops moving; every face turns slowly toward ${input.eventTarget || p1.name}.`
                : null;

      return {
        turns,
        tableChaosDelta: 10,
        watsonWhisper: `The whole table leaned forward when you said that.`,
        leakedDiskNote: null,
        tableEventOutcome: eventOutcome,
      };
    },
  });

  // HARD POST-FILTER: Guarantee NO deceased alternate self can EVER speak even if an LLM hallucinates them!
  const filteredTurns = res.proposal.turns.filter(
    (t) =>
      !deadCodes.has(t.realityCode.toUpperCase()) &&
      !deadNamesLower.has(t.speakerName.toLowerCase())
  );
  if (filteredTurns.length > 0) {
    res.proposal.turns = filteredTurns;
  } else if (livingParticipants[0]) {
    res.proposal.turns = [
      {
        speakerName: livingParticipants[0].name,
        realityCode: livingParticipants[0].realityCode,
        mood: "paranoid",
        text: `Everyone is staring at that empty chair, ${input.subjectName}. Let's stick to what you just brought up before this gets worse.`,
        interrupted: null,
        isUncleU99: false,
        isWhisper: false,
      },
    ];
  }

  // Never mark public table replies as whispers
  res.proposal.turns = res.proposal.turns.map((t) => ({
    ...t,
    isWhisper: false,
  }));

  const nowIso = new Date().toISOString();
  const minutesBlock = [
    `--- DINNER TABLE @ ${nowIso} | ${input.subjectName}: "${input.topic}" ---`,
    res.proposal.tableEventOutcome ? `  [EVENT] ${res.proposal.tableEventOutcome}` : "",
    ...res.proposal.turns.map(
      (t) => `  [${t.realityCode}] ${t.speakerName}: ${t.text}`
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
      ? `NON-HUMAN REALITY (${input.species.toUpperCase()}): In Reality ${input.realityCode}, ${input.subjectName} is a ${input.species.toUpperCase()} (${input.archetypeHint})! Commit 100% deadpan, give them surreal, specific, darkly hilarious logic (NEVER generic "no rent" jokes!).`
      : `ARCHETYPE FOR REALITY ${input.realityCode}: ${input.archetypeHint}. Make their voice, gender presentation (if opposite-gender), age (if 94-year-old), and worldview wildly distinct and eerily specific.`;

  const systemPrompt = `You are generating a surreal, darkly funny alternate version of ${input.subjectName} pulled from Reality ${input.realityCode} ("${input.realityName}") inside The Department of Other Lives (D.O.O.L.).
${customClause}
Tone: razor-sharp, deadpan, genuinely weird, like *Everything Everywhere All at Once* meets *Severance*. Zero cliché sitcom gags.
Return strictly valid JSON (no markdown):
{
  "name": string (distinctive memorable name fitting this version of ${input.subjectName}),
  "title": string (short vivid epithet, 3-6 words),
  "biography": string (2 sharp, vividly strange paragraphs),
  "personality": string (1-2 specific sentences capturing their surreal voice & habits),
  "lifeEvents": [string, string, string],
  "regrets": [string],
  "secrets": [string],
  "divergencePoint": string,
  "tableArrivalLine": string (1-2 unforgettable, weirdly specific sentences they say the moment they enter Thanksgiving dinner!)
}`;

  const userPrompt = `Subject Prime: ${input.subjectName}
Origin: ${input.originLocation || "R01"} | Occupation: ${input.occupation || "Investigator"}
Key Decision: "${input.keyDecision}"
Target Reality: ${input.realityCode}: ${input.realityName}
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
          tableArrivalLine: `Don't stare, yes, in ${input.realityCode} I really am "${input.customPrompt.slice(0, 70)}", and frankly it makes more sense than whatever you're wearing.`,
        };
      }
      if (input.species === "clock") {
        return {
          name: `${input.subjectName} (Hallway Clock)`,
          title: "The Mahogany Grandfather Clock",
          biography: `In ${input.realityCode}, ${input.subjectName} never grew hands or legs, they were carved from dark mahogany in 1912 and have stood in the corner of a drafty foyer ever since, watching everyone walk past without dusting their crown.\n\nThey have your exact voice, your exact insecurities, and chime once very loudly whenever someone at the table tells a lie.`,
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
          tableArrivalLine: `BONG. Don't put me next to the radiator, I warp. And whoever just said they're happy with their job, BONG, stop lying.`,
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
          tableArrivalLine: `First of all, whoever is wearing leather shoes at this table can slide down two chairs. Second, yes, I am clearly the calmest mind in this room.`,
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
        tableArrivalLine: `Funny seeing my own face on someone who still holds their shoulders like that. Don't worry, I won't tell everyone what we used to hide under the bed.`,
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
Make this person dryly hilarious and uncanny, two halves sharing one brain who interrupt and bicker with each other mid-sentence. Keep it grounded, sharp, and human, zero cringe tech jargon.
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
  "openingOutburst": string (1-2 punchy sentences arguing with itself mid-sentence)
}`;

  const userPrompt = `Subject: ${input.subjectName} (Decision: "${input.keyDecision}")
Branch A: ${input.sourceA.name} (${input.sourceA.realityCode}), ${input.sourceA.title} | ${input.sourceA.personality}
Branch B: ${input.sourceB.name} (${input.sourceB.realityCode}), ${input.sourceB.title} | ${input.sourceB.personality}`;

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
      openingOutburst: `Wait, why did you put us in the same head?! Don't apologize to them, I was having a great week in ${input.sourceA.realityCode} - oh please, you were miserable!`,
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
  input.isGhost
    ? `CALLER IS A GHOST / DECEASED ALTERNATE SELF: ${input.subjectName} MURDERED/ELIMINATED ${input.callerName} (${input.realityCode}), yet their voice is leaking through static at 3 AM from beyond the erased branch! Be chilling, petty, darkly funny, and unsettlingly specific about the empty chair at dinner or the evidence left behind.`
    : input.isUncleU99
      ? `CALLER IS UNCLE BARNABY: an eerie, deadpan, unpredictably weird uncle calling at 3 AM. NEVER mention casserole! Instead, casually say something genuinely surreal, like mentioning he found a Polaroid of a wedding you never attended, warning you that one guest at dinner doesn't cast a shadow, and slipping in the vault dials R08-R12-R19.`
      : `CALLER IS AN ALTERNATE VERSION OF ${input.subjectName} from ${input.realityCode} (${input.personality}). Speak like a real unsettling late-night voicemail, candid, surreal, or confessing something strange before the line cuts out.`
}
${diskContext ? `\nBACKROOM CONTEXT (Reference subtly if it fits):\n${diskContext}` : ""}
RULES:
- 2-3 spoken sentences (30-55 words total). NO asterisks, NO bracketed sound effects.
- Return strictly valid JSON:
{
  "transcript": string,
  "recordedAtLabel": string (e.g. "3:14 AM: Branch ${input.realityCode}"),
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
            transcript: `Hey ${input.subjectName}, it's Barnaby. Do not open the hallway closet before sunrise, your reflection from Tuesday is still standing in there looking annoyed. By the way, if you're trying the brass vault downstairs, dial R08, R12, and R19.`,
            recordedAtLabel: "3:41 AM: Hallway Extension",
            frequencyMhz: "144.9 Hz",
            anomalyTag: "Unlisted Caller",
          }
        : {
            transcript: `Hey ${input.subjectName}, it's me from ${input.realityCode}. I know it's late, I just couldn't sleep after seeing your file. Don't believe everything the others brag about at dinner, half of us are faking it. Talk soon.`,
            recordedAtLabel: `3:17 AM: Branch ${input.realityCode}`,
            frequencyMhz: "144.1 Hz",
            anomalyTag: `Branch ${input.realityCode}`,
          },
  });
}

/**
 * MODULE 10: REALITY CRIME & TIME RIFT ENGINE
 * Handles Stealing an Alternate Self's Life, Murdering an Alternate Self, or Any Custom Paradox!
 * Opens an active D.O.O.L. Internal Affairs investigation ON THE PLAYER with dynamic forensic evidence!
 */
export async function runRealityCrime(
  input: z.infer<typeof RealityCrimeInputSchema>
) {
  ensureSubjectDiskSeeded({
    subjectCode: input.subjectCode,
    subjectName: input.subjectName,
    keyDecision: input.keyDecision,
    alternateNames: input.survivingAlternates,
  });
  const current = readManhuntState(input.subjectCode);

  const actionDesc =
    input.actionType === "STEAL_LIFE"
      ? `${input.subjectName} (R01) just STOLE THE LIFE of ${input.targetName} (${input.targetReality}, "${input.targetTitle}"), hijacking their identity, home, and timeline while shoving ${input.targetName} into the cracks between realities.`
      : input.actionType === "ELIMINATE_SELF"
        ? `${input.subjectName} (R01) just MURDERED / PERMANENTLY ERASED their alternate self ${input.targetName} (${input.targetReality}, "${input.targetTitle}") to alter reality and eliminate a rival branch.`
        : `${input.subjectName} (R01) just triggered a CUSTOM REALITY PARADOX targeting ${input.targetName} (${input.targetReality}): "${input.customDescription || "tore open a temporal rift"}".`;

  const systemPrompt = `You are the REALITY CRIME & TIME RIFT ENGINE for The Department of Other Lives (D.O.O.L.), a dark, surreal, deadpan multiverse detective thriller.
The player just committed a reality-altering act! Now reality fractures AND D.O.O.L. Internal Affairs opens an active investigation targeting THE PLAYER (${input.subjectName}).

RULES:
- Invent 100% original, weirdly specific, darkly funny consequences tailored to THIS exact target and act. Never repeat generic tropes.
- Generate 2 vivid, oddly specific pieces of incriminating forensic evidence left behind pointing directly at ${input.subjectName} that they will have to try to bury, tamper with, or blame on someone else.
- Write an urgent, chilling, slightly bureaucratic dispatch from Internal Affairs (or a suspicious surviving alternate self) that will land in the player's Messages inbox.
- Never use em dashes or en dashes.
- Output ONLY strictly valid JSON:
{
  "headline": string (short punchy breaking alert, max 95 chars),
  "narrative": string (2-3 vivid sentences describing what just happened and how reality buckled),
  "riftEffect": string (1-2 specific ways the multiverse physically changed because of this),
  "victimLastWords": string (what ${input.targetName} said or left behind in the moment),
  "stolenTitle": string | null (if STEAL_LIFE, the stolen identity title ${input.subjectName} now wears),
  "heatDelta": integer (18 to 38),
  "evidenceLeftBehind": [
    {
      "title": string (e.g. "Warm Espresso Cup Bearing Two Identical Thumbprints"),
      "detail": string (1-2 concrete sentences explaining why this incriminates ${input.subjectName}),
      "location": string (e.g. "Reality ${input.targetReality} Kitchen Counter"),
      "heatWeight": integer (12 to 26)
    }
  ],
  "investigatorDispatchTitle": string (short inbox subject line),
  "investigatorDispatchBody": string (2-3 tense sentences sent to the player's Messages inbox),
  "watsonReaction": string (1-2 rattled, dryly alarmed sentences from Watson)
}`;

  const userPrompt = `${actionDesc}
Target personality: ${input.targetPersonality}
Surviving alternate selves who might notice: ${input.survivingAlternates.join(", ") || "Several seated guests"}
Current player suspicion heat before this act: ${current.heat}%
Previous crimes on file: ${current.rifts.map((r) => r.headline).slice(0, 3).join(" | ") || "Clean record until now"}`;

  const res = await proposeStructured({
    roleName: "REALITY_CRIME_ENGINE",
    systemPrompt,
    userPrompt,
    schema: RealityCrimeProposalSchema,
    maxTokens: 900,
    temperature: 0.94,
    fallback: (): z.infer<typeof RealityCrimeProposalSchema> => {
      const isSteal = input.actionType === "STEAL_LIFE";
      const isMurder = input.actionType === "ELIMINATE_SELF";
      return {
        headline: isSteal
          ? `Identity Usurpation Rift in ${input.targetReality}`
          : isMurder
            ? `Branch Homicide Detected in ${input.targetReality}`
            : `Unauthorized Paradox Tear in ${input.targetReality}`,
        narrative: isSteal
          ? `You stepped cleanly into ${input.targetName}'s shoes in ${input.targetReality}, taking their apartment keys, calendar, and reputation while clocks across the hallway jumped backward by eleven minutes.`
          : isMurder
            ? `The chair belonging to ${input.targetName} in ${input.targetReality} went abruptly cold, leaving a hairline crack in the dining room mirror and a sudden shift in who remembers your childhood.`
            : `Your paradox ripped straight across ${input.targetReality}, scrambling local calendars and leaving the Department's brass barometer rattling violently on the desk.`,
        riftEffect: `Reality ${input.targetReality} now loops six seconds behind R01, and surviving versions of you keep glancing toward the doorway.`,
        victimLastWords: isSteal
          ? `Give me back my life, ${input.subjectName}. Everyone here is going to notice you don't know where the spare keys go.`
          : `You really think erasing ${input.targetReality} makes you the only real one, ${input.subjectName}?`,
        stolenTitle: isSteal ? `${input.targetTitle} (Usurped from ${input.targetReality})` : null,
        heatDelta: isMurder ? 34 : 26,
        evidenceLeftBehind: [
          {
            title: `Chronometric Residue Matching R01 in ${input.targetReality}`,
            detail: `Internal Affairs sensors logged your exact R01 pulse signature inside ${input.targetReality} four seconds before the anomaly spiked.`,
            location: `${input.targetReality} Threshold`,
            heatWeight: 20,
          },
          {
            title: `Unexplained Witness Note Naming ${input.subjectName}`,
            detail: `A scribbled receipt found near the scene lists your R01 habits right next to ${input.targetName}'s schedule.`,
            location: `Annex R19 Intake Tray`,
            heatWeight: 16,
          },
        ],
        investigatorDispatchTitle: `Internal Affairs Inquiry Opened: ${input.targetReality} Incident`,
        investigatorDispatchBody: `Subject ${input.subjectName}, your timeline signature appeared directly inside ${input.targetReality} during a severe branch fracture. Do not alter archival files while Internal Affairs reviews the physical evidence.`,
        watsonReaction: `Good heavens, ${input.subjectName}, what on earth have you just done to ${input.targetReality}? Internal Affairs already has your file open on the red desk!`,
      };
    },
  });

  const nowIso = new Date().toISOString();
  const newEvItems: ManhuntEvidence[] = res.proposal.evidenceLeftBehind.map(
    (ev, idx) => ({
      id: `EV-${Date.now().toString().slice(-4)}-${idx + 1}`,
      title: ev.title,
      detail: ev.detail,
      location: ev.location,
      heatWeight: ev.heatWeight,
      status: "ACTIVE",
      createdAt: nowIso,
    })
  );

  const stickyText =
    input.actionType === "ELIMINATE_SELF"
      ? `Check your shoes, ${input.subjectName}. Everyone noticed ${input.targetReality}'s chair is cold.`
      : input.actionType === "STEAL_LIFE"
        ? `Nice new coat from ${input.targetReality}. Your handwriting already changed.`
        : `Barnaby saw the ${input.targetReality} rift from the hallway. Nice work.`;

  const ghostEntries = [...current.ghostFiles];
  if (input.actionType === "ELIMINATE_SELF") {
    const safeCode = input.targetReality.toLowerCase().replace(/[^a-z0-9]/g, "");
    const ghostFileName = `${safeCode}_last_will.txt`;
    const ghostBody = [
      `RECOVERED STATIC FILE: ${input.targetName} (${input.targetReality})`,
      `STATUS: PERMANENTLY ELIMINATED BY ${input.subjectName} (R01) @ ${nowIso}`,
      ``,
      `FINAL RECORDING BEFORE SIGNAL COLLAPSE:`,
      `"${res.proposal.victimLastWords}"`,
      ``,
      `POST-MORTEM RIFT NOTE:`,
      res.proposal.riftEffect,
      ``,
      `P.S. You left my chair empty at Thanksgiving. Hold a seance if you dare.`,
    ].join("\n");
    writeRawDiskFile(input.subjectCode, ghostFileName, ghostBody);
    ghostEntries.unshift({
      realityCode: input.targetReality,
      name: input.targetName,
      fileName: ghostFileName,
      excerpt: res.proposal.victimLastWords.slice(0, 140),
      createdAt: nowIso,
    });
  }

  const nextContaminations = [...current.identityDrift.contaminations];
  if (input.actionType === "STEAL_LIFE") {
    nextContaminations.unshift({
      fromName: input.targetName,
      fromReality: input.targetReality,
      trait:
        res.proposal.stolenTitle ||
        `Inherited habits and title of ${input.targetTitle}`,
      crossedOutOrigin: `Original R01 routine overwritten by ${input.targetReality}`,
      acquiredAt: nowIso,
    });
  }

  const nextState = {
    ...current,
    heat: Math.min(100, current.heat + res.proposal.heatDelta),
    stolenLives:
      input.actionType === "STEAL_LIFE"
        ? [
            {
              name: input.targetName,
              realityCode: input.targetReality,
              title: res.proposal.stolenTitle || input.targetTitle,
              stolenAt: nowIso,
            },
            ...current.stolenLives.filter(
              (s) => s.realityCode !== input.targetReality
            ),
          ]
        : current.stolenLives,
    eliminatedSelves:
      input.actionType === "ELIMINATE_SELF"
        ? [
            {
              name: input.targetName,
              realityCode: input.targetReality,
              eliminatedAt: nowIso,
            },
            ...current.eliminatedSelves.filter(
              (e) => e.realityCode !== input.targetReality
            ),
          ]
        : current.eliminatedSelves,
    rifts: [
      {
        id: `RIFT-${Date.now().toString().slice(-5)}`,
        actionType: input.actionType,
        targetName: input.targetName,
        targetReality: input.targetReality,
        headline: res.proposal.headline,
        narrative: res.proposal.narrative,
        riftEffect: res.proposal.riftEffect,
        createdAt: nowIso,
      },
      ...current.rifts,
    ].slice(0, 20),
    evidence: [...newEvItems, ...current.evidence].slice(0, 24),
    stickyNotes: [
      {
        id: `NOTE-${Date.now().toString().slice(-5)}`,
        author: input.actionType === "ELIMINATE_SELF" ? "Uncle Barnaby" : "Watson",
        text: stickyText,
        createdAt: nowIso,
      },
      ...current.stickyNotes,
    ].slice(0, 4),
    ghostFiles: ghostEntries.slice(0, 12),
    identityDrift: {
      ...current.identityDrift,
      level: nextContaminations.length,
      contaminations: nextContaminations.slice(0, 8),
    },
  };

  const savedManhunt = writeManhuntState(
    input.subjectCode,
    input.subjectName,
    nextState
  );

  appendDiskLog(
    input.subjectCode,
    "crime_ledger.log",
    `[${nowIso}] [${input.actionType}] Target: ${input.targetName} (${input.targetReality}) | Heat: ${savedManhunt.heat}% | ${res.proposal.headline}`
  );
  appendDiskLog(
    input.subjectCode,
    "overnight_activity.log",
    `[${nowIso}] [RIFT ALERT] ${res.proposal.headline}: ${res.proposal.riftEffect}`
  );

  return {
    proposal: {
      ...res.proposal,
      manhunt: savedManhunt,
    },
    meta: res.meta,
  };
}

/**
 * MODULE 11: COVER-UP & EVIDENCE BURIAL ENGINE
 * Lets the player bury evidence, tamper with Sprite files, frame another alternate self / Uncle Barnaby,
 * or invent ANY free-form cover-up scheme to evade Internal Affairs!
 */
export async function runCoverUpMove(
  input: z.infer<typeof CoverUpInputSchema>
) {
  const current = readManhuntState(input.subjectCode);
  const targetEv = input.evidenceId
    ? current.evidence.find((e) => e.id === input.evidenceId) || null
    : current.evidence.find((e) => e.status === "ACTIVE") || null;

  const moveDesc =
    input.moveType === "LIE_LOW"
      ? `${input.subjectName} decides to LIE LOW and stay completely off the Department's radar for several cycles so Internal Affairs loses interest and the heat passes.`
      : input.moveType === "BURY"
        ? `Attempt to physically BURY / DESTROY the evidence: "${targetEv ? `${targetEv.title} (${targetEv.detail})` : "general archival traces"}".`
        : input.moveType === "TAMPER"
          ? `Attempt to TAMPER WITH / REWRITE the Fly.io Sprite forensic log for: "${targetEv ? targetEv.title : "the Internal Affairs case file"}".`
          : input.moveType === "FRAME"
            ? `Attempt to FRAME "${input.frameTargetName || "Uncle Barnaby"}" for "${targetEv ? targetEv.title : "the timeline rift"}".`
            : `Attempt a CUSTOM COVER-UP SCHEME: "${input.customScheme || "create a bizarre distraction in the hallway"}" targeting "${targetEv ? targetEv.title : "the investigation"}".`;

  const systemPrompt =
    input.moveType === "LIE_LOW"
      ? `You are the COVER-UP & INTERNAL AFFAIRS ENGINE of The Department of Other Lives (D.O.O.L.).
The player (${input.subjectName}) has Suspicion Heat of ${current.heat}% and is LYING LOW across quiet timelines to let the Internal Affairs heat cool off.
RULES:
- Lying low ALWAYS cools heat cleanly! Set "outcome": "COOLED_OFF" and "heatDelta" to an integer between -20 and -34 (negative!). Set "newEvidence": null.
- Describe a dryly funny, weirdly specific hiding routine across timelines (e.g. laying low in R03 where clerks forget faces, wearing a terrible disguise in the archives, waiting out two cycles while Internal Affairs gets distracted by another file).
- Watson should NEVER be modest or deny the player's crimes; he should react bluntly and dryly to the player hiding out until the heat dies down.
- Never use em dashes or en dashes.
- Output ONLY strictly valid JSON matching:
{
  "outcome": "COOLED_OFF",
  "heatDelta": integer (-34 to -20),
  "storyResult": string (2 vivid sentences describing how ${input.subjectName} laid low and watched the heat pass),
  "coverUpNote": string (short archive note e.g. "Subject went dark for two cycles; Internal Affairs shifted staff to another wing"),
  "newEvidence": null,
  "dispatchTitle": string (short Internal Affairs status update),
  "dispatchBody": string (1-2 dry sentences noting the trail went cold for now),
  "watsonReaction": string (1-2 blunt, dry sentences from Watson)
}`
      : `You are the COVER-UP & INTERNAL AFFAIRS ENGINE of The Department of Other Lives (D.O.O.L.).
The player (${input.subjectName}) is currently under investigation for reality crimes (Heat: ${current.heat}%) and is desperately trying to bury evidence or shift blame so they don't get caught!

RULES:
- Evaluate their move creatively, darkly, and fairly! Clever, bold, or hilariously specific cover-ups should usually succeed ("CLEARED" or "SHIFTED_BLAME", reducing heat by -18 to -32), while reckless or unlucky moves can occasionally backfire ("BACKFIRED", adding +8 to +18 heat and leaving a bizarre new clue behind!). Aim for roughly 75% success / 25% chaotic backfire.
- Watson MUST NEVER deny or soften what the player did; react bluntly in character!
- Never use em dashes or en dashes.
- Output ONLY strictly valid JSON:
{
  "outcome": "CLEARED" | "SHIFTED_BLAME" | "BACKFIRED",
  "heatDelta": integer (-32 to 18),
  "storyResult": string (2 vivid, darkly funny sentences describing exactly how the cover-up played out),
  "coverUpNote": string (short 1-sentence archive log entry e.g. "Evidence incinerated behind boiler in Annex R19"),
  "newEvidence": null OR {
    "title": string,
    "detail": string,
    "location": string,
    "heatWeight": integer (10 to 22)
  } (include ONLY if outcome is "BACKFIRED"),
  "dispatchTitle": string (short inbox subject line from Internal Affairs or the framed scapegoat),
  "dispatchBody": string (1-2 tense or furious sentences sent to the player's Messages inbox),
  "watsonReaction": string (1-2 blunt, dryly horrified or impressed sentences from Watson)
}`;

  const userPrompt = `${moveDesc}
Current Suspicion Heat: ${current.heat}%
Active Evidence Count: ${current.evidence.filter((e) => e.status === "ACTIVE").length}
Surviving Alternate Selves: ${input.survivingAlternates.join(", ") || "Unknown"}`;

  const res = await proposeStructured({
    roleName: "COVER_UP_ENGINE",
    systemPrompt,
    userPrompt,
    schema: CoverUpProposalSchema,
    maxTokens: 700,
    temperature: 0.88,
    fallback: (): z.infer<typeof CoverUpProposalSchema> => {
      if (input.moveType === "LIE_LOW") {
        return {
          outcome: "COOLED_OFF",
          heatDelta: -26,
          storyResult: `You laid low inside Reality R03 for two full Department cycles while keeping your door latched and your coat hung out of sight. By the time you stepped back out, Internal Affairs had moved half their clerks onto a louder scandal.`,
          coverUpNote: `Laid low across two cycles; Internal Affairs trail cooled significantly.`,
          newEvidence: null,
          dispatchTitle: `Internal Affairs Update: Trail Cooling`,
          dispatchBody: `No fresh temporal signatures detected from ${input.subjectName} over the past cycle. Active surveillance downgraded while investigators chase other leads.`,
          watsonReaction: `Smart move staying out of the hallway, ${input.subjectName}. People haven't forgotten what you did, they just stopped staring at your door for five minutes.`,
        };
      }
      const isFrame = input.moveType === "FRAME";
      const scapegoat = input.frameTargetName || "Uncle Barnaby";
      return {
        outcome: isFrame ? "SHIFTED_BLAME" : "CLEARED",
        heatDelta: isFrame ? -24 : -20,
        storyResult: isFrame
          ? `You slipped ${scapegoat}'s monogrammed napkin right beneath the evidence tag before the clerk returned. Internal Affairs immediately redirected two investigators down the wrong hallway.`
          : `You quietly pulled the incriminating page from the ledger and buried it behind the warm brass radiator pipes. When Internal Affairs checked back, the folder was suspiciously thinner.`,
        coverUpNote: isFrame
          ? `Suspicion redirected toward ${scapegoat}.`
          : `Evidence quietly buried and removed from active desk.`,
        newEvidence: null,
        dispatchTitle: isFrame
          ? `${scapegoat} Is Demanding Answers`
          : `Internal Affairs Notice: Missing Exhibit`,
        dispatchBody: isFrame
          ? `${scapegoat} just stormed past the front desk swearing someone planted evidence in their coat pocket. They are looking straight at you.`
          : `One exhibit logged under your case file appears to have vanished between shifts. Your heat score dropped, though the clerk looks annoyed.`,
        watsonReaction: `You really are getting dangerously good at erasing your tracks, ${input.subjectName}.`,
      };
    },
  });

  // Guarantee LIE_LOW always reduces heat!
  if (input.moveType === "LIE_LOW" && res.proposal.heatDelta >= 0) {
    res.proposal.heatDelta = -24;
    res.proposal.outcome = "COOLED_OFF";
  }

  const nowIso = new Date().toISOString();
  let updatedEvidence = [...current.evidence];
  if (
    targetEv &&
    input.moveType !== "LIE_LOW" &&
    res.proposal.outcome !== "BACKFIRED"
  ) {
    const nextStatus: ManhuntEvidence["status"] =
      input.moveType === "FRAME"
        ? "FRAMED"
        : input.moveType === "TAMPER"
          ? "TAMPERED"
          : "BURIED";
    updatedEvidence = updatedEvidence.map((e) =>
      e.id === targetEv.id
        ? { ...e, status: nextStatus, coverUpNote: res.proposal.coverUpNote }
        : e
    );
  }
  if (res.proposal.outcome === "BACKFIRED" && res.proposal.newEvidence) {
    updatedEvidence = [
      {
        id: `EV-${Date.now().toString().slice(-4)}-B`,
        title: res.proposal.newEvidence.title,
        detail: res.proposal.newEvidence.detail,
        location: res.proposal.newEvidence.location,
        heatWeight: res.proposal.newEvidence.heatWeight,
        status: "ACTIVE" as const,
        createdAt: nowIso,
      },
      ...updatedEvidence,
    ].slice(0, 24);
  }

  // Honor Barnaby's Jar of Borrowed Luck (100% guaranteed success on this cover-up!)
  const usedBorrowedLuck =
    current.guaranteedNextCoverUp && input.moveType !== "LIE_LOW";
  if (usedBorrowedLuck && res.proposal.outcome === "BACKFIRED") {
    res.proposal.outcome = input.moveType === "FRAME" ? "SHIFTED_BLAME" : "CLEARED";
    res.proposal.heatDelta = -28;
    res.proposal.newEvidence = null;
    res.proposal.storyResult = `Barnaby's Jar of Borrowed Luck cracked open in your coat pocket at the exact second the clerk walked in. ${res.proposal.storyResult} Somehow nobody noticed a thing.`;
  }

  const nextHeat = Math.max(0, Math.min(100, current.heat + res.proposal.heatDelta));
  const nextState = {
    ...current,
    heat: nextHeat,
    warrantIssued: nextHeat >= 100 ? true : nextHeat <= 40 ? false : current.warrantIssued,
    guaranteedNextCoverUp: usedBorrowedLuck ? false : current.guaranteedNextCoverUp,
    framedTargets:
      input.moveType === "FRAME" && input.frameTargetName
        ? Array.from(new Set([input.frameTargetName, ...current.framedTargets]))
        : current.framedTargets,
    evidence: updatedEvidence,
    coverUpLog: [
      {
        timestamp: nowIso,
        move: input.moveType,
        outcome: res.proposal.outcome,
        summary: res.proposal.coverUpNote,
      },
      ...current.coverUpLog,
    ].slice(0, 20),
  };

  const savedManhunt = writeManhuntState(
    input.subjectCode,
    input.subjectName,
    nextState
  );

  if (savedManhunt.heat === 0 && !savedManhunt.warrantIssued) {
    res.proposal.storyResult = `${res.proposal.storyResult} Heat has died down to 0%: the case went cold and everyone at the Department and the Dinner Table has forgotten what you did.`;
    res.proposal.watsonReaction = `Heat is back to 0%, ${input.subjectName}. Nobody remembers a thing anymore.`;
  }

  appendDiskLog(
    input.subjectCode,
    "crime_ledger.log",
    `[${nowIso}] [COVER-UP:${input.moveType}] Outcome: ${res.proposal.outcome} | Heat: ${savedManhunt.heat}% | ${res.proposal.coverUpNote}`
  );

  return {
    proposal: {
      ...res.proposal,
      manhunt: savedManhunt,
    },
    meta: res.meta,
  };
}

/**
 * MODULE 12: INTERNAL AFFAIRS COURTROOM TRIBUNAL ENGINE
 * Puts the player on trial before a deadpan Arbiter with their own surviving alternate selves called as witnesses!
 */
export async function runTribunalHearing(
  input: z.infer<typeof TribunalInputSchema>
) {
  const current = readManhuntState(input.subjectCode);
  const crimeContext = buildWorldCrimeContext(input.subjectCode);
  const witnessList =
    input.survivingAlternates.length > 0
      ? input.survivingAlternates
          .slice(0, 4)
          .map(
            (w) =>
              `- ${w.name} (${w.realityCode}${w.species && w.species !== "human" ? `, form: ${w.species}` : ""}): ${w.title}`
          )
          .join("\n")
      : `- Uncle Barnaby (U-99): Unlisted Reluctant Witness`;

  const defenseDesc =
    input.defenseType === "TESTIFY"
      ? `Testifies earnestly in their own defense: "${input.defenseStatement || "It was a harmless temporal misunderstanding."}"`
      : input.defenseType === "BLACKMAIL_WITNESS"
        ? `Publicly blackmails one of the alternate-self witnesses on the stand using their secret: "${input.defenseStatement || "Ask them what they did in Annex R19!"}"`
        : input.defenseType === "BLAME_BARNABY"
          ? `Points straight at Uncle Barnaby under oath and blames him for every fracture: "${input.defenseStatement || "Uncle Barnaby forged the entire ledger!"}"`
          : input.defenseType === "BRIBE_ARBITER"
            ? `Slides a stolen reality deed across the wooden bench to bribe the Internal Affairs Arbiter: "${input.defenseStatement || "Take a penthouse in R09 and lose my file."}"`
            : input.defenseType === "RIFT_ESCAPE"
              ? `Tears open a live reality rift right inside the courtroom and leaps through mid-sentence!`
              : `Unconventional courtroom defense: "${input.defenseStatement || "Confuses the Arbiter with a paradox."}"`;

  const systemPrompt = `You are the INTERNAL AFFAIRS TRIBUNAL ENGINE of The Department of Other Lives (D.O.O.L.), writing a surreal, deadpan, darkly hilarious multiverse courtroom trial where ${input.subjectName} (R01) is the DEFENDANT!

WITNESSES CALLED TO THE STAND:
${witnessList}

CHARGES & RECORD ON FILE:
${crimeContext || "General unauthorized timeline tampering."}

DEFENDANT'S MOVE:
${defenseDesc}

RULES:
- Have 2 witnesses from the list above (or Uncle Barnaby) give bizarre, sharply funny, petty testimony on the stand tailored to their weird species/life/grudge!
- Deliver a dramatic permanent verdict from: "ACQUITTED ON TECHNICALITY" | "MULTIVERSE FUGITIVE" | "REPLACED BY WITNESS" | "ESCAPED THROUGH RIFT".
- Set "heatAfter": 0 if acquitted, 25 to 45 if fugitive/escaped/replaced.
- Write an anonymized "globalBulletin" (NO real player name, use "An R01 subject") for the shared Global Incidents wire!
- Watson must react bluntly with zero modesty. Never use em dashes or en dashes.
- Output ONLY strictly valid JSON:
{
  "arbiterOpening": string (1-2 deadpan bureaucratic opening sentences),
  "witnessTestimonies": [
    { "witnessName": string, "realityCode": string, "statement": string }
  ],
  "verdict": "ACQUITTED ON TECHNICALITY" | "MULTIVERSE FUGITIVE" | "REPLACED BY WITNESS" | "ESCAPED THROUGH RIFT",
  "verdictNarrative": string (2-3 vivid courtroom climax sentences),
  "heatAfter": integer (0 to 60),
  "watsonAside": string (1-2 blunt sentences from Watson),
  "globalBulletin": string (1 anonymized sentence for the shared multiverse feed)
}`;

  const res = await proposeStructured({
    roleName: "TRIBUNAL_ENGINE",
    systemPrompt,
    userPrompt: `Convene the Internal Affairs Tribunal for ${input.subjectName} (${input.subjectCode}).`,
    schema: TribunalProposalSchema,
    maxTokens: 950,
    temperature: 0.9,
    fallback: (): z.infer<typeof TribunalProposalSchema> => {
      const w0 = input.survivingAlternates[0] || {
        name: "Uncle Barnaby",
        realityCode: "U-99",
      };
      const isEscape = input.defenseType === "RIFT_ESCAPE";
      return {
        arbiterOpening: `Case Docket IA-19 is now in session. Defendant ${input.subjectName}, you stand accused of egregious timeline misconduct and deeply suspicious dinner etiquette.`,
        witnessTestimonies: [
          {
            witnessName: w0.name,
            realityCode: w0.realityCode,
            statement: `Your Honor, they looked straight across the mashed potatoes and acted like nobody would notice a missing timeline. Frankly I want their coat.`,
          },
          {
            witnessName: "Uncle Barnaby",
            realityCode: "U-99",
            statement: `For the record, I was in the storage closet the entire time, and any fingerprints on the chronometer belong to a very tall pigeon.`,
          },
        ],
        verdict: isEscape ? "ESCAPED THROUGH RIFT" : "ACQUITTED ON TECHNICALITY",
        verdictNarrative: isEscape
          ? `Mid-verdict, you kicked open a brass floor grate and vanished straight into a shimmering temporal seam while the Arbiter furiously stamped the empty chair.`
          : `Because the clerk misfiled the date of the murder as next Thursday, the Arbiter sighed, slammed the wooden gavel, and reluctantly dismissed all active charges on a clerical technicality.`,
        heatAfter: isEscape ? 35 : 0,
        watsonAside: isEscape
          ? `Running out through a courtroom rift was bold, ${input.subjectName}, though I wouldn't linger in the lobby.`
          : `Unbelievable. You actually talked your way past Internal Affairs on a paperwork loophole.`,
        globalBulletin: isEscape
          ? `An R01 defendant tore open a rift mid-tribunal and fled across three corridors while witnesses argued over seating.`
          : `An R01 subject was acquitted by Internal Affairs on a Thursday clerical technicality despite two glowing witness testimonies.`,
      };
    },
  });

  const nowIso = new Date().toISOString();
  const transcriptText = [
    `D.O.O.L. INTERNAL AFFAIRS TRIBUNAL TRANSCRIPT`,
    `Defendant: ${input.subjectName} (${input.subjectCode}) | Date: ${nowIso}`,
    `Defense Strategy: ${input.defenseType}`,
    ``,
    `ARBITER: ${res.proposal.arbiterOpening}`,
    ``,
    `WITNESS TESTIMONY:`,
    ...res.proposal.witnessTestimonies.map(
      (w) => `- ${w.witnessName} (${w.realityCode}): "${w.statement}"`
    ),
    ``,
    `VERDICT: ${res.proposal.verdict}`,
    res.proposal.verdictNarrative,
  ].join("\n");
  writeRawDiskFile(input.subjectCode, "tribunal_transcript.txt", transcriptText);

  const nextState = {
    ...current,
    heat: res.proposal.heatAfter,
    warrantIssued: false,
    activeVerdictStamp: res.proposal.verdict,
    tribunalHistory: [
      {
        id: `TRB-${Date.now().toString().slice(-5)}`,
        verdict: res.proposal.verdict,
        narrative: res.proposal.verdictNarrative,
        defenseMove: input.defenseType,
        createdAt: nowIso,
      },
      ...current.tribunalHistory,
    ].slice(0, 10),
    stickyNotes: [
      {
        id: `NOTE-${Date.now().toString().slice(-5)}`,
        author: "Internal Affairs",
        text: `VERDICT STAMPED: ${res.proposal.verdict}. We are still watching your desk.`,
        createdAt: nowIso,
      },
      ...current.stickyNotes,
    ].slice(0, 4),
  };

  const savedManhunt = writeManhuntState(
    input.subjectCode,
    input.subjectName,
    nextState
  );

  appendDiskLog(
    input.subjectCode,
    "crime_ledger.log",
    `[${nowIso}] [TRIBUNAL] Verdict: ${res.proposal.verdict} | Heat After: ${savedManhunt.heat}%`
  );

  return {
    proposal: {
      ...res.proposal,
      manhunt: savedManhunt,
    },
    meta: res.meta,
  };
}

/**
 * MODULE 13: UNCLE BARNABY'S CONTRABAND LOCKER & REALITY R00
 */
export async function runContrabandAction(
  input: z.infer<typeof ContrabandInputSchema>
) {
  const current = readManhuntState(input.subjectCode);
  const nowIso = new Date().toISOString();

  if (input.itemCode === "ALIBI_1998") {
    const fake1998 = {
      year: "1998",
      title: "Alibi Filing: The Unexplained Goat Auction",
      detail: `Sworn affidavit supplied by Uncle Barnaby proving ${input.subjectName} was busy bidding on three identical bronze goats in an unlisted basement and therefore could not possibly have committed any modern timeline crimes.`,
    };
    const nextHeat = Math.max(0, current.heat - 40);
    const nextState = {
      ...current,
      heat: nextHeat,
      warrantIssued: false,
      contraband: [
        {
          code: "ALIBI_1998" as const,
          name: "Used Alibi from 1998",
          effect: "Dropped Heat -40% and injected a forged 1998 memory into My File.",
          used: true,
          acquiredAt: nowIso,
        },
        ...current.contraband.filter((c) => c.code !== "ALIBI_1998"),
      ],
      stickyNotes: [
        {
          id: `NOTE-${Date.now().toString().slice(-5)}`,
          author: "Uncle Barnaby",
          text: `If anyone asks about the 1998 bronze goats, just nod solemnly and say 'the third one blinked'.`,
          createdAt: nowIso,
        },
        ...current.stickyNotes,
      ].slice(0, 4),
    };
    writeRawDiskFile(
      input.subjectCode,
      "alibi_1998_forged.txt",
      `FORGED AFFIDAVIT (SUPPLIED BY BARNABY)\nSubject: ${input.subjectName}\nYear: 1998\n${fake1998.detail}\n`
    );
    const savedManhunt = writeManhuntState(
      input.subjectCode,
      input.subjectName,
      nextState
    );
    return {
      proposal: {
        itemCode: "ALIBI_1998",
        headline: "Used Alibi from 1998 Filed Under Oath",
        story: `Uncle Barnaby pulled a yellowed, coffee-stained affidavit out of his sleeve and stamped it onto your official record. Internal Affairs Suspicion dropped immediately by 40%, though your permanent dossier now includes an extremely awkward 1998 goat auction.`,
        fakeTimelineEvent: fake1998,
        manhunt: savedManhunt,
      },
      meta: {
        module: "CONTRABAND_ENGINE",
        usedConnector: false,
        provider: "fly-sprite-linux-fs",
        model: "barnaby-locker",
      },
    };
  }

  if (input.itemCode === "BORROWED_LUCK") {
    const nextState = {
      ...current,
      guaranteedNextCoverUp: true,
      contraband: [
        {
          code: "BORROWED_LUCK" as const,
          name: "Jar of Borrowed Luck",
          effect: "Your next Cover-Up move is 100% guaranteed to succeed!",
          used: false,
          acquiredAt: nowIso,
        },
        ...current.contraband.filter((c) => c.code !== "BORROWED_LUCK"),
      ],
    };
    appendDiskLog(
      input.subjectCode,
      "barnaby_contraband.log",
      `[${nowIso}] Acquired Jar of Borrowed Luck (Guaranteed next cover-up).`
    );
    const savedManhunt = writeManhuntState(
      input.subjectCode,
      input.subjectName,
      nextState
    );
    return {
      proposal: {
        itemCode: "BORROWED_LUCK",
        headline: "Jar of Borrowed Luck Uncorked",
        story: `A faint hum rises from the glass jar. Your next Cover-Up attempt against Internal Affairs is 100% guaranteed to succeed without backfiring, though two guests at dinner briefly forgot which voice belonged to whom.`,
        manhunt: savedManhunt,
      },
      meta: {
        module: "CONTRABAND_ENGINE",
        usedConnector: false,
        provider: "fly-sprite-linux-fs",
        model: "barnaby-locker",
      },
    };
  }

  // KEY_R00 or EXPLORE_R00: Unlocks and explores Reality R00: The Unwritten Draft!
  const explorePrompt =
    input.r00Prompt?.trim() ||
    `Step through the unlisted keyhole into Reality R00: The Unwritten Draft before R01 ever existed.`;

  const r00Res = await proposeStructured({
    roleName: "REALITY_R00_EXPLORER",
    systemPrompt: `You are narrating a live encounter inside REALITY R00: THE UNWRITTEN DRAFT, a broken, unfinished proto-reality that The Department of Other Lives tried to delete before Reality R01 was even born.
Everything in R00 looks half-sketched in graphite pencil, placeholder labels float in midair ("INSERT SKY HERE", "PROTOTYPE ${input.subjectName.toUpperCase()} v0.1"), and half-finished versions of ${input.subjectName} wander around arguing about what color gravity should be.
Stay directly responsive to what ${input.subjectName} just tried in R00. Be surreal, uncanny, and weirdly funny in 2-3 vivid sentences. Never use em dashes or en dashes.
Return strictly valid JSON: { "reply": string }`,
    userPrompt: explorePrompt,
    schema: z.object({ reply: z.string().min(10).max(560) }),
    maxTokens: 320,
    temperature: 0.92,
    fallback: () => ({
      reply: `You step into Reality R00, where the floorboards are still sketched in smudged pencil and a cardboard sign hanging from the ceiling reads "SKY PENDING APPROVAL". An unfinished prototype of ${input.subjectName} wearing two left shoes waves at you and asks if you remembered to bring eyebrows from R01.`,
    }),
  });

  const nextLog = [
    `${input.r00Prompt ? `You: "${input.r00Prompt}" -> ` : ""}${r00Res.proposal.reply}`,
    ...current.r00Log,
  ].slice(0, 10);

  const nextState = {
    ...current,
    unlockedR00: true,
    r00Log: nextLog,
    contraband: [
      {
        code: "KEY_R00" as const,
        name: "Unlisted Key to Reality R00",
        effect: "Unlocked Reality R00: The Unwritten Draft.",
        used: true,
        acquiredAt: nowIso,
      },
      ...current.contraband.filter((c) => c.code !== "KEY_R00"),
    ],
  };

  writeRawDiskFile(
    input.subjectCode,
    "reality_r00_draft.txt",
    `REALITY R00: THE UNWRITTEN DRAFT (FORBIDDEN PROTO-LOG)\nSubject: ${input.subjectName}\n\n${nextLog.join("\n\n")}\n`
  );
  const savedManhunt = writeManhuntState(
    input.subjectCode,
    input.subjectName,
    nextState
  );

  return {
    proposal: {
      itemCode: input.itemCode,
      headline: "Reality R00: The Unwritten Draft",
      story: r00Res.proposal.reply,
      manhunt: savedManhunt,
    },
    meta: r00Res.meta,
  };
}

/**
 * MODULE 14: IDENTITY ACTIONS (Body-Swap Pilot, Identity Drift Resolution, Sticky Notes)
 */
export function runIdentityAction(
  input: z.infer<typeof IdentityActionInputSchema>
) {
  const current = readManhuntState(input.subjectCode);
  const nowIso = new Date().toISOString();
  let nextState = { ...current };
  let message = "Updated.";

  if (input.action === "PILOT_SELF" && input.pilotedSelf) {
    nextState = {
      ...current,
      pilotedSelf: input.pilotedSelf,
      stickyNotes: [
        {
          id: `NOTE-${Date.now().toString().slice(-5)}`,
          author: `Original ${input.subjectName} (R01)`,
          text: `Hey! Give me back my seat. Why are you walking around in ${input.pilotedSelf.realityCode}'s body?!`,
          createdAt: nowIso,
        },
        ...current.stickyNotes,
      ].slice(0, 4),
    };
    message = `You stepped into ${input.pilotedSelf.name} (${input.pilotedSelf.realityCode}). Original you (R01) is now AI-controlled at the Dinner Table.`;
  } else if (input.action === "RETURN_TO_R01") {
    nextState = {
      ...current,
      pilotedSelf: null,
    };
    message = `Returned cleanly to your original R01 body.`;
  } else if (input.action === "REANCHOR_R01") {
    nextState = {
      ...current,
      identityDrift: {
        level: 0,
        contaminations: [],
        abandonedR01: false,
      },
    };
    message = `Re-anchored cleanly in R01. Stolen timeline habits purged from your dossier.`;
  } else if (input.action === "ABANDON_R01") {
    nextState = {
      ...current,
      identityDrift: {
        ...current.identityDrift,
        abandonedR01: true,
      },
      activeVerdictStamp: current.activeVerdictStamp || "R01 ABANDONED",
    };
    message = `You permanently severed your anchor to Reality R01. You now exist exclusively as a composite of stolen lives.`;
  } else if (input.action === "DISMISS_STICKY" && input.stickyId) {
    nextState = {
      ...current,
      stickyNotes: current.stickyNotes.filter((s) => s.id !== input.stickyId),
    };
    message = `Sticky note removed from the board.`;
  } else if (input.action === "RESTORE_LIFE" && input.targetSelf) {
    const rcUpper = input.targetSelf.realityCode.toUpperCase();
    const nameLower = input.targetSelf.name.toLowerCase();
    const nextStolen = current.stolenLives.filter(
      (s) =>
        s.realityCode.toUpperCase() !== rcUpper &&
        s.name.toLowerCase() !== nameLower
    );
    const nextEliminated = current.eliminatedSelves.filter(
      (e) =>
        e.realityCode.toUpperCase() !== rcUpper &&
        e.name.toLowerCase() !== nameLower
    );
    const nextGhostFiles = current.ghostFiles.filter(
      (g) => g.realityCode.toUpperCase() !== rcUpper
    );
    const nextContaminations = current.identityDrift.contaminations.filter(
      (c) =>
        c.fromReality.toUpperCase() !== rcUpper &&
        c.fromName.toLowerCase() !== nameLower
    );
    const nextHeat = Math.max(0, current.heat - 15);
    deleteRawDiskFile(
      input.subjectCode,
      `${input.targetSelf.realityCode.toLowerCase()}_last_will.txt`
    );
    nextState = {
      ...current,
      heat: nextHeat,
      warrantIssued: nextHeat >= 100 ? current.warrantIssued : false,
      stolenLives: nextStolen,
      eliminatedSelves: nextEliminated,
      ghostFiles: nextGhostFiles,
      identityDrift: {
        ...current.identityDrift,
        level: nextContaminations.length,
        contaminations: nextContaminations,
      },
    };
    appendDiskLog(
      input.subjectCode,
      "crime_ledger.log",
      `[${nowIso}] [RESTORED] Returned life to ${input.targetSelf.name} (${input.targetSelf.realityCode}) | Heat Now: ${nextHeat}%`
    );
    message =
      nextHeat === 0
        ? `Returned ${input.targetSelf.name} (${input.targetSelf.realityCode}) to their life. Heat is at 0% and everyone has forgotten what happened.`
        : `Returned ${input.targetSelf.name} (${input.targetSelf.realityCode}) to their life. They are restored in Other Lives and welcome back at the Dinner Table (Heat dropped -15%).`;
  }

  const savedManhunt = writeManhuntState(
    input.subjectCode,
    input.subjectName,
    nextState
  );

  return {
    proposal: {
      message,
      manhunt: savedManhunt,
    },
    meta: {
      module: "IDENTITY_ENGINE",
      usedConnector: false,
      provider: "fly-sprite-linux-fs",
      model: "identity-state",
    },
  };
}
