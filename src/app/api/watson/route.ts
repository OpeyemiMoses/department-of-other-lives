import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { WatsonChatPayloadSchema } from "@/lib/validation";
import { callSpriteAgent } from "@/lib/sprite-client";
import { WatsonProposal } from "@/lib/world-engine";

async function getOrCreateWatsonConversation(subjectId: string) {
  const existing = await prisma.conversation.findFirst({
    where: { subjectId, isWatson: true },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
  if (existing) {
    existing.messages.reverse();
    return existing;
  }

  return prisma.conversation.create({
    data: {
      subjectId,
      isWatson: true,
      title: "Watson — Classified Desk Ledger",
      contextTag: "office",
    },
    include: { messages: true },
  });
}

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [conversation, relationship] = await Promise.all([
    getOrCreateWatsonConversation(auth.subject.id),
    prisma.watsonRelationship.findUnique({
      where: { subjectId: auth.subject.id },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    conversation,
    relationship,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = WatsonChatPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message." },
        { status: 400 }
      );
    }

    const conversation = await getOrCreateWatsonConversation(auth.subject.id);
    const relationship = await prisma.watsonRelationship.findUnique({
      where: { subjectId: auth.subject.id },
    });

    const userMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "SUBJECT",
        content: parsed.data.message,
      },
    });

    const rememberedFacts = Array.isArray(relationship?.rememberedFacts)
      ? (relationship.rememberedFacts as string[])
      : [];

    const activeCase = parsed.data.caseCode
      ? await prisma.case.findUnique({ where: { code: parsed.data.caseCode } })
      : null;

    const { proposal, meta } = await callSpriteAgent<WatsonProposal>(
      "/v1/watson/respond",
      {
        subjectName: auth.subject.displayName,
        subjectCode: auth.subject.subjectCode,
        subjectBiography: auth.subject.biography,
        keyDecision: auth.subject.keyDecision,
        regret: auth.subject.regret,
        ambition: auth.subject.ambition,
        userMessage: parsed.data.message,
        contextTag: parsed.data.contextTag,
        currentReality: parsed.data.currentReality,
        activeCaseSummary: activeCase
          ? `${activeCase.code}: ${activeCase.title} — ${activeCase.summary}`
          : undefined,
        recentMessages: conversation.messages.slice(-10).map((m) => ({
          sender: m.sender,
          content: m.content,
        })),
        rememberedFacts,
        trustScore: relationship?.trustScore ?? 58,
      }
    );

    const watsonMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "WATSON",
        content: proposal.reply,
        expression: proposal.expression,
        suggestedReplies: proposal.suggestedReplies,
        metadata: {
          animation: proposal.animation,
          important: proposal.important,
          provider: meta.provider,
          usedConnector: meta.usedConnector,
        },
      },
    });

    const nextFacts = proposal.newRememberedFact
      ? Array.from(new Set([...rememberedFacts, proposal.newRememberedFact])).slice(-18)
      : rememberedFacts;

    const updatedRel = await prisma.watsonRelationship.upsert({
      where: { subjectId: auth.subject.id },
      update: {
        trustScore: Math.max(
          0,
          Math.min(100, (relationship?.trustScore ?? 58) + proposal.trustDelta)
        ),
        currentMood: proposal.expression,
        lastExpression: proposal.expression,
        rememberedFacts: nextFacts,
        activeContext: parsed.data.contextTag,
      },
      create: {
        subjectId: auth.subject.id,
        trustScore: 58,
        currentMood: proposal.expression,
        lastExpression: proposal.expression,
        rememberedFacts: nextFacts,
        activeContext: parsed.data.contextTag,
      },
    });

    return NextResponse.json({
      ok: true,
      userMessage: userMsg,
      watsonMessage: watsonMsg,
      proposal,
      relationship: updatedRel,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Watson dialogue failed" },
      { status: 500 }
    );
  }
}
