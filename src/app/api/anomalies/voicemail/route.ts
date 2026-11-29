import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const VoicemailRequestSchema = z.object({
  alternateLifeId: z.string().uuid().optional(),
  isUncleU99: z.boolean().default(false),
  isGhost: z.boolean().default(false),
});

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = VoicemailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid voicemail intercept request" },
        { status: 400 }
      );
    }

    if (parsed.data.isUncleU99) {
      const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
        "/v1/voicemail/generate",
        {
          subjectCode: auth.subject.subjectCode,
          subjectName: auth.subject.displayName,
          keyDecision: auth.subject.keyDecision,
          callerName: "Uncle Barnaby Vance (Anomaly U-99)",
          callerTitle: "The Unprunable Relative",
          realityCode: "U-99",
          personality:
            "eccentric, loud, conspiratorial, hilarious, unkillable across 14 Sprite checkpoints",
          isUncleU99: true,
        }
      );

      return NextResponse.json({
        ok: true,
        callerName: "Uncle Barnaby Vance (Anomaly U-99)",
        realityCode: "U-99",
        voiceProfile: "uncle-u99",
        voicemail: proposal,
        agentMeta: meta,
      });
    }

    const alt = parsed.data.alternateLifeId
      ? await prisma.alternateLife.findFirst({
          where: { id: parsed.data.alternateLifeId, subjectId: auth.subject.id },
        })
      : await prisma.alternateLife.findFirst({
          where: { subjectId: auth.subject.id },
          orderBy: { createdAt: "asc" },
        });

    if (!alt) {
      return NextResponse.json(
        { error: "Alternate life not found" },
        { status: 404 }
      );
    }

    const allAlts = await prisma.alternateLife.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    const idx = Math.max(
      0,
      allAlts.findIndex((a) => a.id === alt.id)
    );
    const isGhostCall =
      parsed.data.isGhost || alt.status.toUpperCase() === "DECEASED";
    const voiceProfile = isGhostCall
      ? "chimera"
      : alt.realityCode === "R-ERR"
        ? "chimera"
        : `alt-${idx % 5}`;

    const secret = Array.isArray(alt.secrets) ? String(alt.secrets[0] || "") : "";

    const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
      "/v1/voicemail/generate",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        callerName: alt.name,
        callerTitle: alt.title,
        realityCode: alt.realityCode,
        personality: alt.personality,
        secret,
        isUncleU99: false,
        isGhost: isGhostCall,
      }
    );

    return NextResponse.json({
      ok: true,
      callerName: alt.name,
      realityCode: alt.realityCode,
      voiceProfile,
      isGhost: isGhostCall,
      voicemail: proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "144 Hz Voicemail intercept failed",
      },
      { status: 500 }
    );
  }
}
