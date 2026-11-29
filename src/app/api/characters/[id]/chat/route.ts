import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CharacterChatPayloadSchema } from "@/lib/validation";
import { callSpriteAgent } from "@/lib/sprite-client";
import { CharacterProposal } from "@/lib/world-engine";

async function loadAuthorizedCharacter(characterId: string, subjectId: string) {
  const character = await prisma.character.findUnique({
    where: { id: characterId },
    include: { alternateLife: true },
  });
  if (!character) return null;

  // Enforce strict server-side isolation: private alternate selves belong ONLY to their owner subject
  if (
    character.alternateLife &&
    character.alternateLife.subjectId !== subjectId
  ) {
    return "FORBIDDEN" as const;
  }

  return character;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const character = await loadAuthorizedCharacter(id, auth.subject.id);
  if (!character) {
    return NextResponse.json({ error: "Character not found." }, { status: 404 });
  }
  if (character === "FORBIDDEN") {
    return NextResponse.json(
      { error: "Access denied: private subject file isolation enforced." },
      { status: 403 }
    );
  }

  let conversation = await prisma.conversation.findFirst({
    where: { subjectId: auth.subject.id, characterId: character.id },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        subjectId: auth.subject.id,
        characterId: character.id,
        alternateLifeId: character.alternateLifeId,
        isWatson: false,
        title: `Interview: ${character.name}`,
        contextTag: character.realityCode,
      },
      include: { messages: true },
    });
  }

  const memories = await prisma.characterMemory.findMany({
    where: { characterId: character.id, subjectId: auth.subject.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return NextResponse.json({
    ok: true,
    character,
    conversation,
    memories,
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const character = await loadAuthorizedCharacter(id, auth.subject.id);
  if (!character) {
    return NextResponse.json({ error: "Character not found." }, { status: 404 });
  }
  if (character === "FORBIDDEN") {
    return NextResponse.json(
      { error: "Access denied: private subject file isolation enforced." },
      { status: 403 }
    );
  }
  if (character.alternateLife?.status?.toUpperCase() === "DECEASED") {
    return NextResponse.json(
      {
        error: `Signal terminated: ${character.name} (${character.realityCode}) is deceased and can no longer answer.`,
      },
      { status: 410 }
    );
  }

  try {
    const body = await req.json();
    const parsed = CharacterChatPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }

    let conversation = await prisma.conversation.findFirst({
      where: { subjectId: auth.subject.id, characterId: character.id },
      include: { messages: { orderBy: { createdAt: "desc" }, take: 12 } },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          subjectId: auth.subject.id,
          characterId: character.id,
          alternateLifeId: character.alternateLifeId,
          isWatson: false,
          title: `Interview: ${character.name}`,
          contextTag: character.realityCode,
        },
        include: { messages: true },
      });
    }

    const chronologicalHistory = [...conversation.messages].reverse();

    const userMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "SUBJECT",
        content: parsed.data.message,
      },
    });

    const memories = await prisma.characterMemory.findMany({
      where: { characterId: character.id, subjectId: auth.subject.id },
      orderBy: { createdAt: "desc" },
      take: 8,
    });

    const secrets = Array.isArray(character.alternateLife?.secrets)
      ? (character.alternateLife.secrets as string[])
      : [];

    const { proposal, meta } = await callSpriteAgent<CharacterProposal>(
      "/v1/character/respond",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        subjectDecision: auth.subject.keyDecision,
        characterName: character.name,
        characterRole: character.role,
        realityCode: character.realityCode,
        personaPrompt: character.personaPrompt,
        secrets,
        memories: memories.map((m) => m.content),
        recentMessages: chronologicalHistory.slice(-10).map((m) => ({
          sender: m.sender,
          content: m.content,
        })),
        userMessage: parsed.data.message,
        presentedEvidence: parsed.data.presentedEvidence ?? null,
        currentTrust: parsed.data.currentTrust ?? 30,
        threatenPrune: Boolean(parsed.data.threatenPrune),
      }
    );

    const charMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "CHARACTER",
        content: proposal.reply,
        suggestedReplies: proposal.suggestedReplies,
        metadata: {
          emotionalTone: proposal.emotionalTone,
          provider: meta.provider,
          model: meta.model,
          trustDelta: proposal.trustDelta ?? 8,
          secretRevealed: Boolean(proposal.secretRevealed),
          contradictionCaught: Boolean(proposal.contradictionCaught),
        },
      },
    });

    if (proposal.newMemory) {
      await prisma.characterMemory.create({
        data: {
          characterId: character.id,
          subjectId: auth.subject.id,
          memoryType: "INTERACTION",
          content: proposal.newMemory,
          importance: 2,
        },
      });
    }

    // If this witness belongs to a Case, mark witness as interviewed on SubjectCase
    if (character.caseCode) {
      const targetCase = await prisma.case.findUnique({
        where: { code: character.caseCode },
      });
      if (targetCase) {
        const sc = await prisma.subjectCase.findUnique({
          where: {
            subjectId_caseId: {
              subjectId: auth.subject.id,
              caseId: targetCase.id,
            },
          },
        });
        if (sc) {
          const prev = Array.isArray(sc.interviewedWitnessIds)
            ? (sc.interviewedWitnessIds as string[])
            : [];
          if (!prev.includes(character.code)) {
            await prisma.subjectCase.update({
              where: { id: sc.id },
              data: {
                interviewedWitnessIds: [...prev, character.code],
                progress: Math.min(90, sc.progress + 15),
                status: sc.status === "ACTIVE" ? "IN_PROGRESS" : sc.status,
              },
            });
          }
        }
      }
    }

    return NextResponse.json({
      ok: true,
      userMessage: userMsg,
      characterMessage: charMsg,
      proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Character conversation failed" },
      { status: 500 }
    );
  }
}
