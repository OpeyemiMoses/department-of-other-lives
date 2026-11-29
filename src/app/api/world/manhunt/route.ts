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

const ManhuntPostSchema = z.discriminatedUnion("mode", [
  CrimeActionSchema,
  CoverUpActionSchema,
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
