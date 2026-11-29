import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const ConvergenceRequestSchema = z.object({
  topic: z.string().trim().min(1).max(600),
  inviteUncle: z.boolean().default(true),
  seatedIds: z.array(z.string().uuid()).max(14).optional(),
  previousLines: z
    .array(
      z.object({
        speaker: z.string(),
        realityCode: z.string(),
        text: z.string(),
      })
    )
    .max(16)
    .default([]),
});

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ConvergenceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Say something to the table first." },
        { status: 400 }
      );
    }

    const allAlternates = await prisma.alternateLife.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "asc" },
      take: 20,
    });

    const selected =
      parsed.data.seatedIds && parsed.data.seatedIds.length >= 2
        ? allAlternates.filter((a) => parsed.data.seatedIds?.includes(a.id))
        : allAlternates.slice(0, 10);

    const activeGuests = selected.length >= 2 ? selected : allAlternates.slice(0, 10);

    if (activeGuests.length < 2) {
      return NextResponse.json(
        { error: "Seat at least two alternate versions of yourself at the table." },
        { status: 400 }
      );
    }

    const participants = activeGuests.map((a) => {
      const cfg = (a.portraitConfig as Record<string, unknown> | null) || {};
      return {
        id: a.id,
        name: a.name,
        title: a.title,
        realityCode: a.realityCode,
        personality: a.personality,
        status: a.status,
        secret: Array.isArray(a.secrets) ? String(a.secrets[0] || "") : "",
        species: typeof cfg.species === "string" ? cfg.species : "human",
        portraitVariant:
          typeof cfg.variant === "string" ? cfg.variant : undefined,
      };
    });

    const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
      "/v1/convergence/round",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        topic: parsed.data.topic,
        inviteUncle: parsed.data.inviteUncle,
        participants,
        previousLines: parsed.data.previousLines,
      }
    );

    return NextResponse.json({
      ok: true,
      proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "The dinner table went quiet — try again.",
      },
      { status: 500 }
    );
  }
}
