import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CaseDecisionPayloadSchema } from "@/lib/validation";

interface DecisionOption {
  key: string;
  label: string;
  summary: string;
  consequence: string;
  worldImpactTag: string;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { code } = await context.params;
  const targetCase = await prisma.case.findUnique({
    where: { code: code.toUpperCase() },
  });
  if (!targetCase) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
  }

  const body = await req.json();
  const parsed = CaseDecisionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
  }

  const options = Array.isArray(targetCase.decisionOptions)
    ? (targetCase.decisionOptions as unknown as DecisionOption[])
    : [];
  const chosen = options.find((o) => o.key === parsed.data.optionKey);
  if (!chosen) {
    return NextResponse.json({ error: "Unknown decision option." }, { status: 400 });
  }

  const existing = await prisma.caseDecision.findUnique({
    where: {
      subjectId_caseId: {
        subjectId: auth.subject.id,
        caseId: targetCase.id,
      },
    },
  });
  if (existing) {
    return NextResponse.json(
      { error: "A formal ruling has already been sealed for this case." },
      { status: 409 }
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const decision = await tx.caseDecision.create({
      data: {
        subjectId: auth.subject.id,
        caseId: targetCase.id,
        optionKey: chosen.key,
        choiceLabel: chosen.label,
        rationale: parsed.data.rationale || null,
        consequenceSummary: chosen.consequence,
        worldImpactTag: chosen.worldImpactTag,
      },
    });

    const subjectCase = await tx.subjectCase.upsert({
      where: {
        subjectId_caseId: {
          subjectId: auth.subject.id,
          caseId: targetCase.id,
        },
      },
      update: {
        status: "RESOLVED",
        progress: 100,
        outcomeSummary: chosen.consequence,
      },
      create: {
        subjectId: auth.subject.id,
        caseId: targetCase.id,
        status: "RESOLVED",
        progress: 100,
        outcomeSummary: chosen.consequence,
      },
    });

    // Update subject personal timeline and observation status on Case 003
    const timeline = Array.isArray(auth.subject.personalTimeline)
      ? (auth.subject.personalTimeline as Array<Record<string, unknown>>)
      : [];

    await tx.subject.update({
      where: { id: auth.subject.id },
      data: {
        observationStatus:
          chosen.worldImpactTag === "SUBJECT_UNBOUND"
            ? "UNBOUND"
            : auth.subject.observationStatus,
        personalTimeline: [
          ...timeline,
          {
            year: `RULING — ${targetCase.code}`,
            title: chosen.label,
            detail: chosen.consequence,
          },
        ] as object,
      },
    });

    await tx.notification.create({
      data: {
        subjectId: auth.subject.id,
        category: "CASE",
        title: `Ruling Sealed: ${targetCase.code} — ${targetCase.title}`,
        body: chosen.consequence,
        linkTarget: "my-file",
      },
    });

    return { decision, subjectCase };
  });

  return NextResponse.json({ ok: true, ...result }, { status: 201 });
}
