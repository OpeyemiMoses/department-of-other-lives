import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { GlobalContributionPayloadSchema } from "@/lib/validation";
import { submitVerifiedGlobalContribution } from "@/lib/world-engine";

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code } = await context.params;

  try {
    const body = await req.json();
    const parsed = GlobalContributionPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contribution." },
        { status: 400 }
      );
    }

    const result = await submitVerifiedGlobalContribution({
      subjectId: auth.subject.id,
      subjectCode: auth.subject.subjectCode,
      incidentCode: code.toUpperCase(),
      realityCode: parsed.data.realityCode,
      evidenceCode: parsed.data.evidenceCode,
      findingSummary: parsed.data.findingSummary,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Contribution failed";
    return NextResponse.json(
      { error: msg },
      { status: msg.includes("already submitted") ? 409 : 400 }
    );
  }
}
