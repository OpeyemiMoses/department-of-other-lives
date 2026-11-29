import { NextResponse } from "next/server";
import { RegisterSubjectPayloadSchema } from "@/lib/validation";
import { registerNewSubjectInWorld } from "@/lib/world-engine";
import { createSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RegisterSubjectPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid Form 001-A entries.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const { user, subject, agentMeta } = await registerNewSubjectInWorld(
      parsed.data
    );
    await createSession(user.id);

    const fullSubject = await prisma.subject.findUnique({
      where: { id: subject.id },
      include: {
        alternateLives: { orderBy: { realityCode: "asc" } },
        watsonRelationship: true,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        subject: fullSubject,
        agentMeta,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Subject registration failed.";
    const status = message.includes("already exists") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
