import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { callSpriteAgent } from "@/lib/sprite-client";

const FormAuditPayloadSchema = z.object({
  formCode: z.string().trim().min(1).max(40),
  formTitle: z.string().trim().min(1).max(140),
  selectedOption: z.string().trim().min(1).max(240),
  targetAlternate: z.string().trim().max(120).optional().nullable(),
});

export async function POST(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = FormAuditPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bureaucratic audit submission." },
        { status: 400 }
      );
    }

    const { proposal, meta } = await callSpriteAgent<Record<string, unknown>>(
      "/v1/disk/form-audit",
      {
        subjectCode: auth.subject.subjectCode,
        subjectName: auth.subject.displayName,
        keyDecision: auth.subject.keyDecision,
        formCode: parsed.data.formCode,
        formTitle: parsed.data.formTitle,
        selectedOption: parsed.data.selectedOption,
        targetAlternate: parsed.data.targetAlternate ?? null,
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
            : "Failed to seal Form 44-B on Sprite disk",
      },
      { status: 500 }
    );
  }
}
