import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma, ensureCanonicalWorldSeeded } from "./db";
import { callSpriteAgent, SpriteAgentMeta } from "./sprite-client";
import { hashPassword } from "./auth";

export interface RegistrarProposal {
  biography: string;
  originalExistenceSummary: string;
  departmentNote: string;
  personalTimeline: Array<{ year: string; title: string; detail: string }>;
  alternateLives: Array<{
    realityCode: string;
    name: string;
    title: string;
    status: "ACTIVE" | "MISSING" | "DECEASED" | "UNREACHABLE" | "CLASSIFIED";
    biography: string;
    personality: string;
    lifeEvents: string[];
    regrets: string[];
    secrets: string[];
    relationshipToOriginal: string;
    divergencePoint: string;
  }>;
}

export interface WatsonProposal {
  reply: string;
  expression: string;
  animation: string;
  suggestedReplies: string[];
  newRememberedFact?: string | null;
  trustDelta: number;
  important: boolean;
}

export interface CharacterProposal {
  reply: string;
  emotionalTone: string;
  suggestedReplies: string[];
  newMemory?: string | null;
  watsonObservation?: string | null;
  trustDelta?: number;
  secretRevealed?: boolean;
  contradictionCaught?: boolean;
  retaliateGlitch?: boolean;
}

export interface ContinuityProposal {
  verified: boolean;
  canonicalNote: string;
  progressDelta: number;
}

function generateSubjectCode(displayName: string): string {
  const letters = displayName
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 2)
    .padEnd(2, "X");
  const hex = crypto.randomBytes(2).toString("hex").toUpperCase();
  const num = String(Math.floor(100 + Math.random() * 899));
  return `DOOL-${letters}${hex.slice(0, 2)}-${num}`;
}

const REALITY_ACCENT: Record<string, string> = {
  R02: "#C98A55",
  R09: "#DFB27C",
  R12: "#4E8D88",
  R14: "#C89D54",
  R18: "#8F3937",
};

/**
 * Authoritative World Engine Commit for Form 001-A Subject Registration.
 * AI proposes via Fly Sprite -> App validates -> World Engine commits transactionally to PostgreSQL.
 */
export async function registerNewSubjectInWorld(input: {
  email: string;
  password: string;
  displayName: string;
  nickname?: string;
  originLocation?: string;
  occupation?: string;
  keyDecision: string;
  regret?: string;
  ambition?: string;
  signature: string;
}) {
  await ensureCanonicalWorldSeeded();

  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
  });
  if (existing) {
    throw new Error("An archival file already exists under that email. Sign in to reopen your dossier.");
  }

  // Ask the Fly Sprite Registrar module to propose dossier + 5 alternate lives
  const { proposal, meta } = await callSpriteAgent<RegistrarProposal>(
    "/v1/registrar/generate-subject",
    {
      displayName: input.displayName,
      nickname: input.nickname || null,
      originLocation: input.originLocation || null,
      occupation: input.occupation || null,
      keyDecision: input.keyDecision,
      regret: input.regret || null,
      ambition: input.ambition || null,
    }
  );

  const subjectCode = generateSubjectCode(input.displayName);
  const portraitSeed = crypto.randomBytes(6).toString("hex");
  const passwordHash = hashPassword(input.password);

  const cases = await prisma.case.findMany({ orderBy: { code: "asc" } });

  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
      },
    });

    const subject = await tx.subject.create({
      data: {
        userId: user.id,
        subjectCode,
        displayName: input.displayName,
        nickname: input.nickname || null,
        originLocation: input.originLocation || null,
        occupation: input.occupation || null,
        keyDecision: input.keyDecision,
        regret: input.regret || null,
        ambition: input.ambition || null,
        signature: input.signature,
        biography: proposal.biography,
        originalExistenceSummary: proposal.originalExistenceSummary,
        departmentNote: proposal.departmentNote,
        portraitSeed,
        originRealityCode: "R01",
        status: "ACTIVE",
        observationStatus: "ONGOING",
        visitedRealities: ["R01"],
        personalTimeline: proposal.personalTimeline,
        discoveries: [
          {
            id: "DISC-INIT",
            title: "Pre-Registration File Stamp",
            detail:
              "Ink forensics indicate your subject folder existed inside Annex R19 prior to today's intake.",
            realityCode: "R19",
            timestamp: new Date().toISOString(),
          },
        ],
      },
    });

    // Create 5 Alternate Lives + corresponding talkable Character records
    for (let i = 0; i < proposal.alternateLives.length; i++) {
      const alt = proposal.alternateLives[i];
      const createdAlt = await tx.alternateLife.create({
        data: {
          subjectId: subject.id,
          realityCode: alt.realityCode,
          name: alt.name,
          title: alt.title,
          status: alt.status,
          biography: alt.biography,
          personality: alt.personality,
          lifeEvents: alt.lifeEvents,
          regrets: alt.regrets,
          secrets: alt.secrets,
          relationshipToOriginal: alt.relationshipToOriginal,
          divergencePoint: alt.divergencePoint,
          portraitConfig: {
            accent: REALITY_ACCENT[alt.realityCode] || "#B28A55",
            seed: `${portraitSeed}-${alt.realityCode}`,
            variant: i,
            realityCode: alt.realityCode,
          },
        },
      });

      await tx.character.create({
        data: {
          code: `ALT-${subject.id.slice(0, 8)}-${alt.realityCode}`,
          name: alt.name,
          role: `${alt.title} (${alt.realityCode})`,
          realityCode: alt.realityCode,
          alternateLifeId: createdAlt.id,
          isCanonical: false,
          personaPrompt: `You are ${alt.name}, an alternate version of ${input.displayName} living in reality ${alt.realityCode}. Personality: ${alt.personality}. Biography: ${alt.biography}. Divergence point: ${alt.divergencePoint}. Relationship to original: ${alt.relationshipToOriginal}.`,
          biography: alt.biography,
          appearanceConfig: {
            accent: REALITY_ACCENT[alt.realityCode] || "#B28A55",
            initials: input.displayName.slice(0, 2).toUpperCase(),
            realityCode: alt.realityCode,
          },
          secrecyLevel: alt.status === "CLASSIFIED" ? "TOP SECRET" : "CONFIDENTIAL",
        },
      });
    }

    // Initialize Watson relationship + welcome conversation
    await tx.watsonRelationship.create({
      data: {
        subjectId: subject.id,
        trustScore: 58,
        suspicionScore: 22,
        currentMood: "curious",
        lastExpression: "curious",
        greetedCount: 1,
        rememberedFacts: [
          `Registered under ${subjectCode} as ${input.displayName}.`,
          `Defining R01 turning point: "${input.keyDecision.slice(0, 120)}"`,
        ],
        activeContext: "office",
      },
    });

    const watsonConv = await tx.conversation.create({
      data: {
        subjectId: subject.id,
        isWatson: true,
        title: "Watson — Classified Desk Ledger",
        contextTag: "office",
      },
    });

    await tx.message.createMany({
      data: [
        {
          conversationId: watsonConv.id,
          sender: "WATSON",
          content: "Ah! There you are. I’ve been expecting you.",
          expression: "excited",
          suggestedReplies: [
            "You were expecting me?",
            "What is this place?",
            "Who are you?",
          ],
          metadata: { stage: "arrival-1" },
        },
        {
          conversationId: watsonConv.id,
          sender: "WATSON",
          content:
            "Welcome to the Department of Other Lives. I’m Watson. I’ll be accompanying you during your investigations.",
          expression: "curious",
          suggestedReplies: [
            "Tell me about my five other lives.",
            "What's on the Priority Desk?",
            "Why was my file already open?",
          ],
          metadata: { stage: "arrival-2" },
        },
        {
          conversationId: watsonConv.id,
          sender: "WATSON",
          content:
            "One small warning, though. Not everything in your file is supposed to be there.",
          expression: "suspicious",
          suggestedReplies: [
            "What isn't supposed to be there?",
            "Why do you seem nervous?",
            "Show me Case 001 first.",
          ],
          metadata: { stage: "arrival-3", important: true },
        },
      ],
    });

    // Attach all 3 interconnected investigations to the subject
    for (const c of cases) {
      await tx.subjectCase.create({
        data: {
          subjectId: subject.id,
          caseId: c.id,
          status: "ACTIVE",
          progress: 10,
          discoveredEvidenceIds: [],
          interviewedWitnessIds: [],
          boardLinks: [],
          notes: "",
        },
      });
    }

    // Seed initial personal notifications
    await tx.notification.createMany({
      data: [
        {
          subjectId: subject.id,
          category: "DOSSIER",
          title: `Subject File ${subjectCode} Activated`,
          body: "Five alternate existences indexed across R02, R09, R12, R14, and R18.",
          linkTarget: "other-lives",
        },
        {
          subjectId: subject.id,
          category: "CASE",
          title: "Priority Docket Assigned: The Man Who Didn't Die",
          body: "Conflicting R02 and R04 death certificates require immediate review.",
          linkTarget: "investigations",
        },
        {
          subjectId: subject.id,
          category: "GLOBAL",
          title: "Shared Incident INC-002 Escalating",
          body: "R08 Empty Earth carrier pulses detected entering Platform 12.",
          linkTarget: "global-incidents",
        },
      ],
    });

    return { user, subject };
  });

  return { ...created, agentMeta: meta };
}

/**
 * Returning-player Event-Driven World Progression (transactional, idempotent).
 */
export async function runWorldProgressionForSubject(subjectId: string) {
  await ensureCanonicalWorldSeeded();

  return prisma.$transaction(async (tx) => {
    const subject = await tx.subject.findUnique({
      where: { id: subjectId },
      include: { watsonRelationship: true },
    });
    if (!subject) throw new Error("Subject not found");

    const clock = await tx.worldClock.findUnique({
      where: { singletonKey: "CANONICAL" },
    });

    const now = new Date();
    const minutesAway = Math.floor(
      (now.getTime() - subject.lastWorldTickAt.getTime()) / 60_000
    );

    // Advance canonical clock at most once per 15 minutes across all users (prevents duplicate global ticks)
    let advancedCycle = false;
    if (clock && now.getTime() - clock.lastTickAt.getTime() > 15 * 60_000) {
      await tx.worldClock.update({
        where: { singletonKey: "CANONICAL" },
        data: {
          cycleNumber: { increment: 1 },
          anomalyIndex: Math.min(99, clock.anomalyIndex + 1),
          lastTickAt: now,
        },
      });
      advancedCycle = true;
    }

    // Fetch recent global incident activity since last visit
    const recentContributions = await tx.incidentContribution.findMany({
      where: {
        createdAt: { gt: subject.lastWorldTickAt },
        subjectId: { not: subject.id },
      },
      include: { incident: true },
      orderBy: { createdAt: "desc" },
      take: 3,
    });

    for (const contrib of recentContributions) {
      await tx.notification.create({
        data: {
          subjectId: subject.id,
          category: "GLOBAL",
          title: `Shared World Update: ${contrib.incident.code}`,
          body: `Another subject (${contrib.subjectCodeSnapshot}) corroborated evidence in ${contrib.realityCode}.`,
          linkTarget: "global-incidents",
        },
      });
    }

    await tx.subject.update({
      where: { id: subject.id },
      data: { lastWorldTickAt: now },
    });

    if (subject.watsonRelationship) {
      await tx.watsonRelationship.update({
        where: { subjectId: subject.id },
        data: { greetedCount: { increment: 1 } },
      });
    }

    const updatedClock = await tx.worldClock.findUnique({
      where: { singletonKey: "CANONICAL" },
    });

    return {
      minutesAway,
      advancedCycle,
      newSharedUpdates: recentContributions.length,
      clock: updatedClock,
      briefing:
        recentContributions.length > 0
          ? `Back again, ${subject.displayName}? Good. While you were away, another subject filed corroborated evidence on ${recentContributions[0].incident.code} from ${recentContributions[0].realityCode}.`
          : minutesAway >= 5
            ? `Back again, ${subject.displayName}? A few ledger lines shifted while the lamp was out—and Case 003's ink still hasn't dried.`
            : null,
    };
  });
}

/**
 * Validated Shared-World Global Incident Contribution.
 * Strictly strips private subject details; only commits sanitized canonical finding + subjectCodeSnapshot.
 */
export async function submitVerifiedGlobalContribution(opts: {
  subjectId: string;
  subjectCode: string;
  incidentCode: string;
  realityCode: string;
  evidenceCode: string;
  findingSummary: string;
}): Promise<{
  contribution: unknown;
  incident: unknown;
  agentMeta: SpriteAgentMeta;
}> {
  const incident = await prisma.globalIncident.findUnique({
    where: { code: opts.incidentCode },
  });
  if (!incident) throw new Error("Global incident not found.");

  // Ask Fly Sprite Continuity Checker to validate & sanitize contribution
  const { proposal, meta } = await callSpriteAgent<ContinuityProposal>(
    "/v1/continuity/validate-contribution",
    {
      incidentCode: incident.code,
      incidentTitle: incident.title,
      realityCode: opts.realityCode,
      evidenceCode: opts.evidenceCode,
      findingSummary: opts.findingSummary,
    }
  );

  if (!proposal.verified) {
    throw new Error(
      "Continuity Checker rejected this submission: insufficient corroborating detail."
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.incidentContribution.findUnique({
      where: {
        incidentId_subjectId_evidenceCode: {
          incidentId: incident.id,
          subjectId: opts.subjectId,
          evidenceCode: opts.evidenceCode,
        },
      },
    });
    if (existing) {
      throw new Error(
        `You have already submitted corroborated evidence ${opts.evidenceCode} to ${incident.code}.`
      );
    }

    const contribution = await tx.incidentContribution.create({
      data: {
        incidentId: incident.id,
        subjectId: opts.subjectId,
        subjectCodeSnapshot: opts.subjectCode,
        realityCode: opts.realityCode,
        evidenceCode: opts.evidenceCode,
        findingSummary: proposal.canonicalNote,
        verified: true,
        verifiedBy: "CONTINUITY_CHECKER",
      },
    });

    const totalContribs = await tx.incidentContribution.count({
      where: { incidentId: incident.id, verified: true },
    });

    const clock = await tx.worldClock.findUnique({
      where: { singletonKey: "CANONICAL" },
    });
    const currentTimeline = Array.isArray(incident.timeline)
      ? (incident.timeline as Array<Record<string, unknown>>)
      : [];

    const nextProgress = Math.min(100, incident.progress + proposal.progressDelta);
    const nextStatus =
      nextProgress >= 100
        ? "CORROBORATED"
        : totalContribs >= 2
          ? "ESCALATING"
          : incident.status;

    const updatedIncident = await tx.globalIncident.update({
      where: { id: incident.id },
      data: {
        progress: nextProgress,
        status: nextStatus,
        timeline: [
          ...currentTimeline,
          {
            cycle: `Cycle ${clock?.cycleNumber ?? 418}`,
            title: `${opts.subjectCode} Corroborated ${opts.evidenceCode} (${opts.realityCode})`,
            detail: proposal.canonicalNote,
          },
        ] as Prisma.InputJsonValue,
      },
      include: {
        contributions: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            subjectCodeSnapshot: true,
            realityCode: true,
            evidenceCode: true,
            findingSummary: true,
            verified: true,
            createdAt: true,
          },
        },
      },
    });

    await tx.worldEvent.create({
      data: {
        scope: "GLOBAL",
        realityCode: opts.realityCode,
        eventType: "INCIDENT_CORROBORATED",
        title: `${incident.code} Updated via ${opts.realityCode} Corroboration`,
        summary: proposal.canonicalNote,
        processedAt: new Date(),
      },
    });

    // Notify other subjects about the canonical shared-world update (never private details)
    const otherSubjects = await tx.subject.findMany({
      where: { id: { not: opts.subjectId } },
      select: { id: true },
      take: 50,
    });

    if (otherSubjects.length > 0) {
      await tx.notification.createMany({
        data: otherSubjects.map((s) => ({
          subjectId: s.id,
          category: "GLOBAL",
          title: `Global Incident ${incident.code} Progressed`,
          body: `Subject ${opts.subjectCode} verified ${opts.evidenceCode} in ${opts.realityCode}.`,
          linkTarget: "global-incidents",
        })),
      });
    }

    return { contribution, incident: updatedIncident };
  });

  return { ...result, agentMeta: meta };
}
