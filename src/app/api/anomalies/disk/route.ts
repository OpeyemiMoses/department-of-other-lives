import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { callSpriteAgent } from "@/lib/sprite-client";

const DiskActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("read"),
    fileName: z.string().trim().min(1).max(120),
  }),
  z.object({
    action: z.literal("write"),
    fileName: z.string().trim().min(1).max(80),
    content: z.string().trim().min(1).max(2000),
  }),
]);

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const alternates = await prisma.alternateLife.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "asc" },
      select: { name: true },
    });

    const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
      "/v1/disk/list",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        alternateNames: alternates.map((a) => a.name),
      }
    );

    return NextResponse.json({
      ok: true,
      ...proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to inspect Fly.io Sprite disk",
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
    const parsed = DiskActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Sprite disk request" },
        { status: 400 }
      );
    }

    const alternates = await prisma.alternateLife.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "asc" },
      select: { name: true },
    });

    if (parsed.data.action === "read") {
      const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
        "/v1/disk/read",
        {
          subjectCode: auth.subject.subjectCode,
          subjectName: auth.subject.displayName,
          keyDecision: auth.subject.keyDecision,
          alternateNames: alternates.map((a) => a.name),
          fileName: parsed.data.fileName,
        }
      );

      return NextResponse.json({
        ok: true,
        ...proposal,
        agentMeta: meta,
      });
    }

    const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
      "/v1/disk/write",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        alternateNames: alternates.map((a) => a.name),
        fileName: parsed.data.fileName,
        content: parsed.data.content,
      }
    );

    return NextResponse.json({
      ok: true,
      ...proposal,
      agentMeta: meta,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to access Fly.io Sprite filesystem",
      },
      { status: 500 }
    );
  }
}
