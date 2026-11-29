import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const SpliceRequestSchema = z.object({
  sourceAId: z.string().uuid(),
  sourceBId: z.string().uuid(),
});

interface SpliceProposal {
  name: string;
  title: string;
  biography: string;
  personality: string;
  lifeEvents: string[];
  regrets: string[];
  secrets: string[];
  divergencePoint: string;
  openingOutburst: string;
}

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = SpliceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Select two distinct alternate selves to splice." },
        { status: 400 }
      );
    }

    if (parsed.data.sourceAId === parsed.data.sourceBId) {
      return NextResponse.json(
        { error: "Cannot splice an alternate self with itself!" },
        { status: 400 }
      );
    }

    const [sourceA, sourceB] = await Promise.all([
      prisma.alternateLife.findFirst({
        where: { id: parsed.data.sourceAId, subjectId: auth.subject.id },
      }),
      prisma.alternateLife.findFirst({
        where: { id: parsed.data.sourceBId, subjectId: auth.subject.id },
      }),
    ]);

    if (!sourceA || !sourceB) {
      return NextResponse.json(
        { error: "Selected alternate lives were not found in your file." },
        { status: 404 }
      );
    }

    // Cap at 2 Chimera splices per subject so gallery stays crisp
    const existingChimeras = await prisma.alternateLife.count({
      where: { subjectId: auth.subject.id, realityCode: "R-ERR" },
    });
    if (existingChimeras >= 2) {
      return NextResponse.json(
        {
          error:
            "Sprite memory ceiling reached (max 2 unsanctioned R-ERR Chimeras per subject).",
        },
        { status: 409 }
      );
    }

    const { proposal, meta } = await callSpriteAgent<SpliceProposal>(
      "/v1/splice/create",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        sourceA: {
          id: sourceA.id,
          name: sourceA.name,
          title: sourceA.title,
          realityCode: sourceA.realityCode,
          personality: sourceA.personality,
          status: sourceA.status,
        },
        sourceB: {
          id: sourceB.id,
          name: sourceB.name,
          title: sourceB.title,
          realityCode: sourceB.realityCode,
          personality: sourceB.personality,
          status: sourceB.status,
        },
      }
    );

    const created = await prisma.$transaction(async (tx) => {
      const alt = await tx.alternateLife.create({
        data: {
          subjectId: auth.subject.id,
          realityCode: "R-ERR",
          name: proposal.name,
          title: proposal.title,
          status: "CLASSIFIED",
          biography: proposal.biography,
          personality: proposal.personality,
          lifeEvents: proposal.lifeEvents,
          regrets: proposal.regrets,
          secrets: proposal.secrets,
          relationshipToOriginal: `Illegal Sprite Memory Splice (${sourceA.realityCode} × ${sourceB.realityCode}) — argues with itself inside one mind.`,
          divergencePoint: proposal.divergencePoint,
          portraitConfig: {
            accent: "#e855c5",
            variant: "chimera",
            fusedFrom: [sourceA.realityCode, sourceB.realityCode],
          },
        },
      });

      const charCode = `CHIM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const character = await tx.character.create({
        data: {
          code: charCode,
          name: proposal.name,
          role: `Spliced Chimera (${sourceA.realityCode}×${sourceB.realityCode})`,
          realityCode: "R-ERR",
          alternateLifeId: alt.id,
          isCanonical: false,
          personaPrompt: `${proposal.personality} You are an illegal Fly.io Sprite fusion of ${sourceA.name} (${sourceA.realityCode}) and ${sourceB.name} (${sourceB.realityCode}). Literally interrupt and argue with yourself mid-sentence.`,
          biography: proposal.biography,
          appearanceConfig: {
            accent: "#e855c5",
            variant: "chimera",
          },
          secrecyLevel: "RESTRICTED",
        },
      });

      // Seed its first unhinged outburst in its conversation thread!
      const conv = await tx.conversation.create({
        data: {
          subjectId: auth.subject.id,
          characterId: character.id,
          alternateLifeId: alt.id,
          isWatson: false,
          title: `Containment Interview: ${proposal.name}`,
          contextTag: "R-ERR",
        },
      });

      await tx.message.create({
        data: {
          conversationId: conv.id,
          sender: "CHARACTER",
          content: proposal.openingOutburst,
          metadata: {
            emotionalTone: "fractured",
            splicedFrom: [sourceA.realityCode, sourceB.realityCode],
          },
        },
      });

      return { alt, character };
    });

    return NextResponse.json(
      {
        ok: true,
        alternateLife: {
          ...created.alt,
          character: created.character,
        },
        openingOutburst: proposal.openingOutburst,
        agentMeta: meta,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Timeline Splice Chamber failed",
      },
      { status: 500 }
    );
  }
}
