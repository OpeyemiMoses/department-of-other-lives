import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CaseDecisionPayloadSchema } from "@/lib/validation";
import { callSpriteAgent } from "@/lib/sprite-client";
import {
  buildPersonalCasesForSubject,
  PERSONAL_CASE_CODES,
} from "@/lib/personal-cases";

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
  const upperCode = code.toUpperCase();

  const body = await req.json();
  const parsed = CaseDecisionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
  }

  // Handle Personal Self-Cases (CASE-004, CASE-005, CASE-006): persist to Postgres AND log onto Fly Sprite disk!
  if (PERSONAL_CASE_CODES.has(upperCode)) {
    const personalCase = buildPersonalCasesForSubject(auth.subject).find(
      (c) => c.code === upperCode
    );
    if (!personalCase) {
      return NextResponse.json({ error: "Personal case not found." }, { status: 404 });
    }
    const chosen = personalCase.decisionOptions.find(
      (o) => o.key === parsed.data.optionKey
    );
    if (!chosen) {
      return NextResponse.json({ error: "Unknown verdict option." }, { status: 400 });
    }

    const prevDisc = Array.isArray(auth.subject.discoveries)
      ? ([...auth.subject.discoveries] as Array<Record<string, unknown>>)
      : [];
    const existingIdx = prevDisc.findIndex(
      (d) => d.kind === "PERSONAL_CASE_STATE" && d.caseCode === upperCode
    );
    const current =
      existingIdx >= 0
        ? prevDisc[existingIdx]
        : {
            kind: "PERSONAL_CASE_STATE",
            caseCode: upperCode,
            discoveredEvidenceIds: personalCase.evidence.map((e) => e.code),
            boardLinks: [],
            decision: null,
          };

    if (current.decision) {
      return NextResponse.json(
        { error: "A formal ruling has already been sealed for this personal case." },
        { status: 409 }
      );
    }

    const decisionRecord = {
      optionKey: chosen.key,
      choiceLabel: chosen.label,
      consequenceSummary: chosen.consequence,
      worldImpactTag: chosen.worldImpactTag,
    };

    const updatedState = {
      ...current,
      decision: decisionRecord,
    };
    if (existingIdx >= 0) {
      prevDisc[existingIdx] = updatedState;
    } else {
      prevDisc.push(updatedState);
    }

    const timeline = Array.isArray(auth.subject.personalTimeline)
      ? (auth.subject.personalTimeline as Array<Record<string, unknown>>)
      : [];

    await prisma.$transaction([
      prisma.subject.update({
        where: { id: auth.subject.id },
        data: {
          discoveries: prevDisc as object,
          personalTimeline: [
            ...timeline,
            {
              year: `RULING — ${upperCode}`,
              title: chosen.label,
              detail: chosen.consequence,
            },
          ] as object,
        },
      }),
      prisma.notification.create({
        data: {
          subjectId: auth.subject.id,
          category: "CASE",
          title: `Personal Ruling Sealed: ${upperCode} — ${personalCase.title}`,
          body: chosen.consequence,
          linkTarget: "investigations",
        },
      }),
    ]);

    // Write verdict directly to the Fly.io Sprite's disk so Dinner Table guests & Watson react to it!
    await callSpriteAgent("/v1/disk/form-audit", {
      subjectCode: auth.subject.subjectCode,
      subjectName: auth.subject.displayName,
      keyDecision: auth.subject.keyDecision,
      formCode: upperCode,
      formTitle: personalCase.title,
      selectedOption: chosen.label,
    }).catch(() => {});

    return NextResponse.json(
      { ok: true, decision: decisionRecord },
      { status: 201 }
    );
  }

  const targetCase = await prisma.case.findUnique({
    where: { code: upperCode },
  });
  if (!targetCase) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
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
