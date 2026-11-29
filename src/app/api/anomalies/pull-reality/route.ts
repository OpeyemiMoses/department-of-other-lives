import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";
import { getPullArchetype } from "@/lib/reality-pull-catalog";

const PullRealityRequestSchema = z.object({
  realityCode: z.string().regex(/^R(0[2-9]|1[0-9]|20)$/),
});

interface PullRealityProposal {
  name: string;
  title: string;
  biography: string;
  personality: string;
  lifeEvents: string[];
  regrets: string[];
  secrets: string[];
  divergencePoint: string;
  tableArrivalLine: string;
}

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = PullRealityRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Select a valid reality between R02 and R20." },
        { status: 400 }
      );
    }

    const code = parsed.data.realityCode;

    // If this subject already pulled their self from this reality, return them immediately
    const existing = await prisma.alternateLife.findFirst({
      where: { subjectId: auth.subject.id, realityCode: code },
      include: { character: true },
    });
    if (existing) {
      return NextResponse.json({
        ok: true,
        alreadyExists: true,
        alternateLife: existing,
        tableArrivalLine: `${existing.name} pulls up a chair from ${code}.`,
      });
    }

    const reality = await prisma.reality.findUnique({
      where: { code },
    });

    const archetype = getPullArchetype(code);

    const { proposal, meta } = await callSpriteAgent<PullRealityProposal>(
      "/v1/pull-reality",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        originLocation: auth.subject.originLocation,
        occupation: auth.subject.occupation,
        realityCode: code,
        realityName: reality?.name || archetype.shortLabel,
        realityTagline: reality?.tagline || archetype.blurb,
        archetypeHint: archetype.archetypeHint,
        species: archetype.species,
        portraitVariant: archetype.portraitVariant,
      }
    );

    const created = await prisma.$transaction(async (tx) => {
      const alt = await tx.alternateLife.create({
        data: {
          subjectId: auth.subject.id,
          realityCode: code,
          name: proposal.name,
          title: proposal.title,
          status: "ACTIVE",
          biography: proposal.biography,
          personality: proposal.personality,
          lifeEvents: proposal.lifeEvents,
          regrets: proposal.regrets,
          secrets: proposal.secrets,
          relationshipToOriginal: `Pulled directly from ${code} (${archetype.shortLabel}).`,
          divergencePoint: proposal.divergencePoint,
          portraitConfig: {
            accent: "#c99b52",
            variant: archetype.portraitVariant,
            species: archetype.species,
            category: archetype.category,
          },
        },
      });

      const charCode = `PULL-${code}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
      const character = await tx.character.create({
        data: {
          code: charCode,
          name: proposal.name,
          role: `${archetype.shortLabel} (${code})`,
          realityCode: code,
          alternateLifeId: alt.id,
          isCanonical: false,
          personaPrompt: `${proposal.personality} ${archetype.archetypeHint}`,
          biography: proposal.biography,
          appearanceConfig: {
            accent: "#c99b52",
            variant: archetype.portraitVariant,
            species: archetype.species,
          },
          secrecyLevel: "CONFIDENTIAL",
        },
      });

      const conv = await tx.conversation.create({
        data: {
          subjectId: auth.subject.id,
          characterId: character.id,
          alternateLifeId: alt.id,
          isWatson: false,
          title: `Conversation: ${proposal.name}`,
          contextTag: code,
        },
      });

      await tx.message.create({
        data: {
          conversationId: conv.id,
          sender: "CHARACTER",
          content: proposal.tableArrivalLine,
          metadata: {
            emotionalTone: "casual",
            pulledFromReality: code,
            species: archetype.species,
          },
        },
      });

      return { alt, character };
    });

    return NextResponse.json(
      {
        ok: true,
        alreadyExists: false,
        alternateLife: {
          ...created.alt,
          character: created.character,
        },
        tableArrivalLine: proposal.tableArrivalLine,
        agentMeta: meta,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not pull alternate self from that reality.",
      },
      { status: 500 }
    );
  }
}
