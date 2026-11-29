import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const ConvergenceRequestSchema = z.object({
  topic: z.string().trim().min(1).max(600),
  inviteUncle: z.boolean().default(true),
  seatedIds: z.array(z.string().uuid()).max(16).optional(),
  previousLines: z
    .array(
      z.object({
        speaker: z.string(),
        realityCode: z.string(),
        text: z.string(),
        isUser: z.boolean().optional(),
      })
    )
    .max(16)
    .default([]),
  tableEvent: z
    .enum([
      "carve_turkey",
      "bow_for_grace",
      "look_under_table",
      "accuse_fake",
      "wildcard_chaos",
      "custom_action",
      "seance",
    ])
    .optional()
    .nullable(),
  customAction: z.string().max(400).optional().nullable(),
  eventTarget: z.string().max(120).optional().nullable(),
  whisperTo: z
    .object({
      name: z.string(),
      realityCode: z.string(),
    })
    .optional()
    .nullable(),
  bodySwap: z
    .object({
      guestA: z.string(),
      guestB: z.string(),
    })
    .optional()
    .nullable(),
  pilotedSelf: z
    .object({
      id: z.string(),
      name: z.string(),
      realityCode: z.string(),
      title: z.string(),
      species: z.string().default("human"),
    })
    .optional()
    .nullable(),
  turnCount: z.number().int().min(0).max(500).default(0),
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
      take: 24,
    });

    const deceasedAlternates = allAlternates.filter(
      (a) => a.status.toUpperCase() === "DECEASED"
    );
    const livingAlternates = allAlternates.filter(
      (a) => a.status.toUpperCase() !== "DECEASED"
    );

    const selected =
      parsed.data.seatedIds && parsed.data.seatedIds.length >= 1
        ? livingAlternates.filter((a) => parsed.data.seatedIds?.includes(a.id))
        : livingAlternates.slice(0, 10);

    const activeGuests = selected.length >= 1 ? selected : livingAlternates.slice(0, 10);

    if (activeGuests.length < 1 && !parsed.data.inviteUncle) {
      return NextResponse.json(
        { error: "Seat at least one living alternate version of yourself (or Uncle Barnaby) at the table." },
        { status: 400 }
      );
    }

    if (
      parsed.data.whisperTo &&
      deceasedAlternates.some(
        (d) =>
          d.name === parsed.data.whisperTo?.name ||
          d.realityCode === parsed.data.whisperTo?.realityCode
      )
    ) {
      return NextResponse.json(
        { error: "That chair is empty. You already eliminated that version of yourself." },
        { status: 410 }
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
        deceasedNames: deceasedAlternates.map((d) => `${d.name} (${d.realityCode})`),
        previousLines: parsed.data.previousLines,
        tableEvent: parsed.data.tableEvent ?? null,
        customAction: parsed.data.customAction ?? null,
        eventTarget: parsed.data.eventTarget ?? null,
        whisperTo: parsed.data.whisperTo ?? null,
        bodySwap: parsed.data.bodySwap ?? null,
        pilotedSelf: parsed.data.pilotedSelf ?? null,
        turnCount: parsed.data.turnCount,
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
            : "The dinner table went quiet, try again.",
      },
      { status: 500 }
    );
  }
}
