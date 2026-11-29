import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const CrimeActionSchema = z.object({
  mode: z.literal("CRIME"),
  actionType: z.enum(["STEAL_LIFE", "ELIMINATE_SELF", "CUSTOM_PARADOX"]),
  alternateLifeId: z.string().uuid().optional().nullable(),
  targetName: z.string().max(120).optional(),
  targetReality: z.string().max(20).optional(),
  customDescription: z.string().max(400).optional().nullable(),
});

const CoverUpActionSchema = z.object({
  mode: z.literal("COVER_UP"),
  evidenceId: z.string().optional().nullable(),
  moveType: z.enum(["BURY", "TAMPER", "FRAME", "CUSTOM", "LIE_LOW"]),
  frameTargetName: z.string().max(120).optional().nullable(),
  customScheme: z.string().max(400).optional().nullable(),
});

const TribunalActionSchema = z.object({
  mode: z.literal("TRIBUNAL"),
  defenseType: z.enum([
    "TESTIFY",
    "BLACKMAIL_WITNESS",
    "BLAME_BARNABY",
    "BRIBE_ARBITER",
    "RIFT_ESCAPE",
    "CUSTOM",
  ]),
  defenseStatement: z.string().max(400).optional().nullable(),
});

const ContrabandActionSchema = z.object({
  mode: z.literal("CONTRABAND"),
  itemCode: z.enum(["ALIBI_1998", "BORROWED_LUCK", "KEY_R00", "EXPLORE_R00"]),
  r00Prompt: z.string().max(400).optional().nullable(),
});

const IdentityActionSchema = z.object({
  mode: z.literal("IDENTITY"),
  action: z.enum([
    "PILOT_SELF",
    "RETURN_TO_R01",
    "REANCHOR_R01",
    "ABANDON_R01",
    "DISMISS_STICKY",
    "RESTORE_LIFE",
  ]),
  alternateLifeId: z.string().uuid().optional().nullable(),
  realityCode: z.string().max(20).optional().nullable(),
  stickyId: z.string().max(80).optional().nullable(),
});

const ManhuntPostSchema = z.discriminatedUnion("mode", [
  CrimeActionSchema,
  CoverUpActionSchema,
  TribunalActionSchema,
  ContrabandActionSchema,
  IdentityActionSchema,
]);

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { proposal } = await callSpriteAgent<Record<string, unknown>>(
      "/v1/world/manhunt",
      {
        subjectCode: auth.subject.subjectCode,
      }
    );
    return NextResponse.json({ ok: true, manhunt: proposal });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not load manhunt dossier.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ManhuntPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reality action payload." },
        { status: 400 }
      );
    }

    const allAlternates = await prisma.alternateLife.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "asc" },
      take: 24,
    });

    if (parsed.data.mode === "CRIME") {
      const crimeInput = parsed.data;
      const targetAlt = crimeInput.alternateLifeId
        ? allAlternates.find((a) => a.id === crimeInput.alternateLifeId) || null
        : allAlternates.find((a) => a.status !== "DECEASED") || allAlternates[0] || null;

      const targetName =
        targetAlt?.name || crimeInput.targetName || `${auth.subject.displayName} (R02)`;
      const targetReality =
        targetAlt?.realityCode || crimeInput.targetReality || "R02";
      const targetTitle = targetAlt?.title || "Alternate Self";
      const targetPersonality = targetAlt?.personality || "guarded, observant";

      const survivingAlternates = allAlternates
        .filter((a) => a.id !== targetAlt?.id && a.status !== "DECEASED")
        .map((a) => `${a.name} (${a.realityCode})`);

      const { proposal, meta } = await callSpriteAgent<{
        headline: string;
        narrative: string;
        riftEffect: string;
        victimLastWords: string;
        stolenTitle?: string | null;
        heatDelta: number;
        evidenceLeftBehind: Array<{
          title: string;
          detail: string;
          location: string;
          heatWeight: number;
        }>;
        investigatorDispatchTitle: string;
        investigatorDispatchBody: string;
        watsonReaction: string;
        manhunt: { heat: number; warrantIssued: boolean };
      }>("/v1/world/crime-event", {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        actionType: parsed.data.actionType,
        targetName,
        targetReality,
        targetTitle,
        targetPersonality,
        customDescription: parsed.data.customDescription ?? null,
        survivingAlternates,
      });

      // Persist permanent world changes in PostgreSQL!
      if (targetAlt && parsed.data.actionType === "ELIMINATE_SELF") {
        await prisma.alternateLife.update({
          where: { id: targetAlt.id },
          data: {
            status: "DECEASED",
            relationshipToOriginal: `Eliminated by ${auth.subject.displayName} (R01). Rift active in ${targetReality}.`,
          },
        });
      } else if (targetAlt && parsed.data.actionType === "STEAL_LIFE") {
        await prisma.alternateLife.update({
          where: { id: targetAlt.id },
          data: {
            status: "USURPED",
            relationshipToOriginal: `Life stolen by ${auth.subject.displayName} (R01). Displaced into the hallway between realities.`,
          },
        });
      }

      const existingDiscoveries = Array.isArray(auth.subject.discoveries)
        ? (auth.subject.discoveries as Array<Record<string, unknown>>)
        : [];
      const nextDiscoveries = [
        {
          id: `rift-${Date.now()}`,
          title: proposal.headline,
          detail: proposal.riftEffect,
          realityCode: targetReality,
        },
        ...existingDiscoveries,
      ].slice(0, 18);

      await prisma.subject.update({
        where: { id: auth.subject.id },
        data: {
          observationStatus:
            proposal.manhunt?.heat >= 70
              ? "PRIME SUSPECT"
              : "UNDER INVESTIGATION",
          discoveries: nextDiscoveries as unknown as never,
        },
      });

      await prisma.notification.create({
        data: {
          subjectId: auth.subject.id,
          category: "INTERNAL_AFFAIRS",
          title: proposal.investigatorDispatchTitle,
          body: proposal.investigatorDispatchBody,
          linkTarget: "cover-up",
          isRead: false,
        },
      });

      await prisma.worldEvent.create({
        data: {
          subjectId: auth.subject.id,
          scope: "PERSONAL",
          realityCode: targetReality,
          eventType: parsed.data.actionType,
          title: proposal.headline,
          summary: proposal.riftEffect,
        },
      });

      // Anonymized Cross-Player Global Chaos Wire entry (zero personal user names!)
      const anonActionLabel =
        parsed.data.actionType === "ELIMINATE_SELF"
          ? `An R01 subject permanently erased their ${targetReality} counterpart`
          : parsed.data.actionType === "STEAL_LIFE"
            ? `An R01 subject usurped their ${targetReality} counterpart's life`
            : `An R01 subject triggered an unauthorized paradox in ${targetReality}`;
      await prisma.worldEvent.create({
        data: {
          subjectId: null,
          scope: "GLOBAL",
          realityCode: targetReality,
          eventType: `CHAOS_${parsed.data.actionType}`,
          title: anonActionLabel,
          summary: proposal.riftEffect.replace(
            new RegExp(auth.subject.displayName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
            "an R01 subject"
          ),
        },
      });

      return NextResponse.json({
        ok: true,
        proposal,
        agentMeta: meta,
      });
    }

    if (parsed.data.mode === "TRIBUNAL") {
      const survivingAlternates = allAlternates
        .filter((a) => a.status.toUpperCase() !== "DECEASED")
        .map((a) => {
          const cfg = (a.portraitConfig as Record<string, unknown> | null) || {};
          return {
            name: a.name,
            realityCode: a.realityCode,
            title: a.title,
            species: typeof cfg.species === "string" ? cfg.species : "human",
          };
        });

      const { proposal, meta } = await callSpriteAgent<{
        arbiterOpening: string;
        witnessTestimonies: Array<{
          witnessName: string;
          realityCode: string;
          statement: string;
        }>;
        verdict:
          | "ACQUITTED ON TECHNICALITY"
          | "MULTIVERSE FUGITIVE"
          | "REPLACED BY WITNESS"
          | "ESCAPED THROUGH RIFT";
        verdictNarrative: string;
        heatAfter: number;
        watsonAside: string;
        globalBulletin: string;
        manhunt: { heat: number; warrantIssued: boolean };
      }>("/v1/world/tribunal", {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        defenseType: parsed.data.defenseType,
        defenseStatement: parsed.data.defenseStatement ?? null,
        survivingAlternates,
      });

      await prisma.subject.update({
        where: { id: auth.subject.id },
        data: {
          status:
            proposal.verdict === "MULTIVERSE FUGITIVE" ||
            proposal.verdict === "ESCAPED THROUGH RIFT"
              ? "FUGITIVE"
              : proposal.verdict === "REPLACED BY WITNESS"
                ? "DISPLACED"
                : "ACTIVE",
          observationStatus:
            proposal.heatAfter >= 70
              ? "PRIME SUSPECT"
              : proposal.heatAfter >= 20
                ? "UNDER INVESTIGATION"
                : "CLEARED",
        },
      });

      await prisma.notification.create({
        data: {
          subjectId: auth.subject.id,
          category: "INTERNAL_AFFAIRS",
          title: `Tribunal Verdict: ${proposal.verdict}`,
          body: proposal.verdictNarrative,
          linkTarget: "cover-up",
          isRead: false,
        },
      });

      await prisma.worldEvent.create({
        data: {
          subjectId: null,
          scope: "GLOBAL",
          realityCode: "R19",
          eventType: "CHAOS_TRIBUNAL",
          title: `Internal Affairs Tribunal: ${proposal.verdict}`,
          summary: proposal.globalBulletin,
        },
      });

      return NextResponse.json({
        ok: true,
        proposal,
        agentMeta: meta,
      });
    }

    if (parsed.data.mode === "CONTRABAND") {
      const { proposal, meta } = await callSpriteAgent<{
        itemCode: string;
        headline: string;
        story: string;
        fakeTimelineEvent?: { year: string; title: string; detail: string };
        manhunt: { heat: number; warrantIssued: boolean };
      }>("/v1/world/contraband", {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        itemCode: parsed.data.itemCode,
        r00Prompt: parsed.data.r00Prompt ?? null,
      });

      if (parsed.data.itemCode === "ALIBI_1998" && proposal.fakeTimelineEvent) {
        const existingTimeline = Array.isArray(auth.subject.personalTimeline)
          ? (auth.subject.personalTimeline as Array<Record<string, unknown>>)
          : [];
        const alreadyInjected = existingTimeline.some(
          (ev) => String(ev.title || "") === proposal.fakeTimelineEvent?.title
        );
        const nextTimeline = alreadyInjected
          ? existingTimeline
          : [
              {
                year: proposal.fakeTimelineEvent.year,
                title: proposal.fakeTimelineEvent.title,
                detail: proposal.fakeTimelineEvent.detail,
              },
              ...existingTimeline,
            ];
        await prisma.subject.update({
          where: { id: auth.subject.id },
          data: {
            personalTimeline: nextTimeline as unknown as never,
            observationStatus:
              proposal.manhunt?.heat >= 70
                ? "PRIME SUSPECT"
                : proposal.manhunt?.heat >= 20
                  ? "UNDER INVESTIGATION"
                  : "ONGOING",
          },
        });
      }

      return NextResponse.json({
        ok: true,
        proposal,
        agentMeta: meta,
      });
    }

    if (parsed.data.mode === "IDENTITY") {
      const identityData = parsed.data;
      let pilotedSelfPayload: {
        id: string;
        name: string;
        realityCode: string;
        title: string;
        species: string;
      } | null = null;
      let targetSelfPayload: {
        name: string;
        realityCode: string;
        wasStatus?: string;
      } | null = null;

      if (identityData.action === "PILOT_SELF") {
        const target = allAlternates.find(
          (a) => a.id === identityData.alternateLifeId
        );
        if (!target) {
          return NextResponse.json(
            { error: "Alternate self not found." },
            { status: 404 }
          );
        }
        if (target.status.toUpperCase() === "DECEASED") {
          return NextResponse.json(
            { error: "Cannot step into a deceased alternate self." },
            { status: 410 }
          );
        }
        const cfg =
          (target.portraitConfig as Record<string, unknown> | null) || {};
        pilotedSelfPayload = {
          id: target.id,
          name: target.name,
          realityCode: target.realityCode,
          title: target.title,
          species: typeof cfg.species === "string" ? cfg.species : "human",
        };
      }

      if (identityData.action === "RESTORE_LIFE") {
        const target =
          (identityData.alternateLifeId
            ? allAlternates.find((a) => a.id === identityData.alternateLifeId)
            : null) ||
          (identityData.realityCode
            ? allAlternates.find(
                (a) =>
                  a.realityCode.toUpperCase() ===
                  identityData.realityCode?.toUpperCase()
              )
            : null);

        if (!target) {
          return NextResponse.json(
            { error: "Alternate self not found to restore." },
            { status: 404 }
          );
        }

        targetSelfPayload = {
          name: target.name,
          realityCode: target.realityCode,
          wasStatus: target.status,
        };

        await prisma.alternateLife.update({
          where: { id: target.id },
          data: {
            status: "ACTIVE",
            relationshipToOriginal: `Life returned by ${auth.subject.displayName} (R01). Restored to ${target.realityCode}.`,
          },
        });
      }

      const { proposal, meta } = await callSpriteAgent<{
        message: string;
        manhunt: { heat?: number };
      }>("/v1/world/identity-action", {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        action: identityData.action,
        pilotedSelf: pilotedSelfPayload,
        targetSelf: targetSelfPayload,
        stickyId: identityData.stickyId ?? null,
      });

      if (identityData.action === "ABANDON_R01") {
        await prisma.subject.update({
          where: { id: auth.subject.id },
          data: { status: "R01_ABANDONED" },
        });
      } else if (identityData.action === "REANCHOR_R01") {
        await prisma.subject.update({
          where: { id: auth.subject.id },
          data: { status: "ACTIVE" },
        });
      } else if (identityData.action === "RESTORE_LIFE") {
        const nextHeat =
          typeof proposal.manhunt?.heat === "number"
            ? proposal.manhunt.heat
            : 0;
        await prisma.subject.update({
          where: { id: auth.subject.id },
          data: {
            observationStatus:
              nextHeat >= 70
                ? "PRIME SUSPECT"
                : nextHeat >= 20
                  ? "UNDER INVESTIGATION"
                  : "ONGOING",
          },
        });
      }

      return NextResponse.json({
        ok: true,
        proposal,
        agentMeta: meta,
      });
    }

    // COVER-UP MOVE
    const survivingAlternates = allAlternates
      .filter((a) => a.status !== "DECEASED")
      .map((a) => `${a.name} (${a.realityCode})`);

    const { proposal, meta } = await callSpriteAgent<{
      outcome: "CLEARED" | "SHIFTED_BLAME" | "BACKFIRED" | "COOLED_OFF";
      heatDelta: number;
      storyResult: string;
      coverUpNote: string;
      newEvidence?: {
        title: string;
        detail: string;
        location: string;
        heatWeight: number;
      } | null;
      dispatchTitle: string;
      dispatchBody: string;
      watsonReaction: string;
      manhunt: { heat: number; warrantIssued: boolean };
    }>("/v1/world/cover-up", {
      subjectCode: auth.subject.subjectCode,
      subjectName: auth.subject.displayName,
      evidenceId: parsed.data.evidenceId ?? null,
      moveType: parsed.data.moveType,
      frameTargetName: parsed.data.frameTargetName ?? null,
      customScheme: parsed.data.customScheme ?? null,
      survivingAlternates,
    });

    await prisma.subject.update({
      where: { id: auth.subject.id },
      data: {
        observationStatus:
          proposal.manhunt?.heat >= 70
            ? "PRIME SUSPECT"
            : proposal.manhunt?.heat >= 20
              ? "UNDER INVESTIGATION"
              : "ONGOING",
      },
    });

    await prisma.notification.create({
      data: {
        subjectId: auth.subject.id,
        category:
          parsed.data.moveType === "FRAME" ? "SCAPEG_DISPATCH" : "INTERNAL_AFFAIRS",
        title: proposal.dispatchTitle,
        body: proposal.dispatchBody,
        linkTarget: "cover-up",
        isRead: false,
      },
    });

    return NextResponse.json({
      ok: true,
      proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Reality action failed to resolve.",
      },
      { status: 500 }
    );
  }
}
