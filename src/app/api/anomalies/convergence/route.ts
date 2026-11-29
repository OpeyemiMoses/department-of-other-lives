import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const ConvergenceRequestSchema = z.object({
  topic: z.string().trim().min(2).max(600),
  inviteUncle: z.boolean().default(true),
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
        { error: "Provide a topic or provocation for the Convergence Table." },
        { status: 400 }
      );
    }

    const alternates = await prisma.alternateLife.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "asc" },
      take: 7,
    });

    if (alternates.length < 2) {
      return NextResponse.json(
        { error: "Not enough alternate selves registered to convene the table." },
        { status: 400 }
      );
    }

    const participants = alternates.map((a) => ({
      id: a.id,
      name: a.name,
      title: a.title,
      realityCode: a.realityCode,
      personality: a.personality,
      status: a.status,
      secret: Array.isArray(a.secrets) ? String(a.secrets[0] || "") : "",
    }));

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
            : "Convergence Table signal collapsed",
      },
      { status: 500 }
    );
  }
}
