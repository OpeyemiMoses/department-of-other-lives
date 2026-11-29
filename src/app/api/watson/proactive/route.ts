import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { WatsonProactivePayloadSchema } from "@/lib/validation";
import { callSpriteAgent } from "@/lib/sprite-client";
import { WatsonProposal } from "@/lib/world-engine";

const PROACTIVE_COOLDOWN_MS = 18_000;

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = WatsonProactivePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid proactive event" }, { status: 400 });
    }

    const relationship = await prisma.watsonRelationship.findUnique({
      where: { subjectId: auth.subject.id },
    });

    if (
      !parsed.data.force &&
      relationship?.lastProactiveAt &&
      Date.now() - relationship.lastProactiveAt.getTime() < PROACTIVE_COOLDOWN_MS
    ) {
      return NextResponse.json({ ok: true, skipped: true, reason: "cooldown" });
    }

    const rememberedFacts = Array.isArray(relationship?.rememberedFacts)
      ? (relationship.rememberedFacts as string[])
      : [];

    const { proposal, meta } = await callSpriteAgent<WatsonProposal>(
      "/v1/watson/proactive",
      {
        subjectName: auth.subject.displayName,
        subjectCode: auth.subject.subjectCode,
        eventType: parsed.data.eventType,
        eventDetail: parsed.data.eventDetail,
        realityCode: parsed.data.realityCode,
        caseCode: parsed.data.caseCode,
        rememberedFacts,
      }
    );

    let conv = await prisma.conversation.findFirst({
      where: { subjectId: auth.subject.id, isWatson: true },
    });
    if (!conv) {
      conv = await prisma.conversation.create({
        data: {
          subjectId: auth.subject.id,
          isWatson: true,
          title: "Watson — Classified Desk Ledger",
          contextTag: parsed.data.realityCode || "office",
        },
      });
    }

    const watsonMsg = await prisma.message.create({
      data: {
        conversationId: conv.id,
        sender: "WATSON",
        content: proposal.reply,
        expression: proposal.expression,
        suggestedReplies: proposal.suggestedReplies,
        metadata: {
          proactive: true,
          eventType: parsed.data.eventType,
          animation: proposal.animation,
          important: proposal.important,
          provider: meta.provider,
        },
      },
    });

    const nextFacts = proposal.newRememberedFact
      ? Array.from(new Set([...rememberedFacts, proposal.newRememberedFact])).slice(-18)
      : rememberedFacts;

    await prisma.watsonRelationship.upsert({
      where: { subjectId: auth.subject.id },
      update: {
        lastProactiveAt: new Date(),
        lastExpression: proposal.expression,
        currentMood: proposal.expression,
        rememberedFacts: nextFacts,
      },
      create: {
        subjectId: auth.subject.id,
        lastProactiveAt: new Date(),
        lastExpression: proposal.expression,
        currentMood: proposal.expression,
        rememberedFacts: nextFacts,
      },
    });

    return NextResponse.json({
      ok: true,
      skipped: false,
      message: watsonMsg,
      proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proactive trigger failed" },
      { status: 500 }
    );
  }
}
