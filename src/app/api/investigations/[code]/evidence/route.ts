import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { EvidenceActionPayloadSchema } from "@/lib/validation";
import {
  buildPersonalCasesForSubject,
  PERSONAL_CASE_CODES,
} from "@/lib/personal-cases";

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
  const parsed = EvidenceActionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid evidence action." }, { status: 400 });
  }

  // Handle Personal Self-Cases (CASE-004, CASE-005, CASE-006) stored directly on Subject.discoveries
  if (PERSONAL_CASE_CODES.has(upperCode)) {
    const personalCase = buildPersonalCasesForSubject(auth.subject).find(
      (c) => c.code === upperCode
    );
    if (!personalCase) {
      return NextResponse.json({ error: "Personal case not found." }, { status: 404 });
    }
    const ev = personalCase.evidence.find(
      (e) => e.code === parsed.data.evidenceCode
    );
    if (!ev) {
      return NextResponse.json({ error: "Evidence item not found." }, { status: 404 });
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
            discoveredEvidenceIds: [] as string[],
            boardLinks: [] as Array<{ from: string; to: string }>,
            decision: null,
          };

    const prevEvidence = Array.isArray(current.discoveredEvidenceIds)
      ? (current.discoveredEvidenceIds as string[])
      : [];
    const newlyDiscovered = !prevEvidence.includes(ev.code);
    const nextEvidence = newlyDiscovered
      ? [...prevEvidence, ev.code]
      : prevEvidence;

    const prevLinks = Array.isArray(current.boardLinks)
      ? (current.boardLinks as Array<{ from: string; to: string }>)
      : [];
    let nextLinks = prevLinks;
    if (
      parsed.data.linkToEvidenceCode &&
      parsed.data.linkToEvidenceCode !== ev.code
    ) {
      const exists = prevLinks.some(
        (l) =>
          (l.from === ev.code && l.to === parsed.data.linkToEvidenceCode) ||
          (l.to === ev.code && l.from === parsed.data.linkToEvidenceCode)
      );
      if (!exists) {
        nextLinks = [
          ...prevLinks,
          { from: ev.code, to: parsed.data.linkToEvidenceCode },
        ];
      }
    }

    const updatedState = {
      ...current,
      discoveredEvidenceIds: nextEvidence,
      boardLinks: nextLinks,
    };

    if (existingIdx >= 0) {
      prevDisc[existingIdx] = updatedState;
    } else {
      prevDisc.push(updatedState);
    }

    if (newlyDiscovered) {
      prevDisc.unshift({
        id: ev.code,
        title: `${ev.title} (${upperCode})`,
        detail: ev.hiddenClue,
        realityCode: ev.realityCode,
        timestamp: new Date().toISOString(),
      });
    }

    await prisma.subject.update({
      where: { id: auth.subject.id },
      data: { discoveries: prevDisc as object },
    });

    return NextResponse.json({
      ok: true,
      evidence: ev,
      newlyDiscovered,
    });
  }

  const targetCase = await prisma.case.findUnique({
    where: { code: upperCode },
    include: { evidence: true },
  });
  if (!targetCase) {
    return NextResponse.json({ error: "Case file not found." }, { status: 404 });
  }

  const ev = targetCase.evidence.find(
    (e) => e.code === parsed.data.evidenceCode
  );
  if (!ev) {
    return NextResponse.json({ error: "Evidence item not found in this case." }, { status: 404 });
  }

  const sc = await prisma.subjectCase.upsert({
    where: {
      subjectId_caseId: {
        subjectId: auth.subject.id,
        caseId: targetCase.id,
      },
    },
    update: {},
    create: {
      subjectId: auth.subject.id,
      caseId: targetCase.id,
      status: "ACTIVE",
      progress: 10,
    },
  });

  const prevEvidence = Array.isArray(sc.discoveredEvidenceIds)
    ? (sc.discoveredEvidenceIds as string[])
    : [];
  const nextEvidence = prevEvidence.includes(ev.code)
    ? prevEvidence
    : [...prevEvidence, ev.code];

  const prevLinks = Array.isArray(sc.boardLinks)
    ? (sc.boardLinks as Array<{ from: string; to: string }>)
    : [];
  let nextLinks = prevLinks;
  if (
    parsed.data.linkToEvidenceCode &&
    parsed.data.linkToEvidenceCode !== ev.code
  ) {
    const exists = prevLinks.some(
      (l) =>
        (l.from === ev.code && l.to === parsed.data.linkToEvidenceCode) ||
        (l.to === ev.code && l.from === parsed.data.linkToEvidenceCode)
    );
    if (!exists) {
      nextLinks = [
        ...prevLinks,
        { from: ev.code, to: parsed.data.linkToEvidenceCode },
      ];
    }
  }

  const evidenceRatio =
    targetCase.evidence.length > 0
      ? Math.round((nextEvidence.length / targetCase.evidence.length) * 65)
      : 30;
  const nextProgress = Math.max(sc.progress, Math.min(85, 15 + evidenceRatio));

  const updated = await prisma.subjectCase.update({
    where: { id: sc.id },
    data: {
      discoveredEvidenceIds: nextEvidence,
      boardLinks: nextLinks,
      notes: parsed.data.note !== undefined ? parsed.data.note : sc.notes,
      progress: sc.status === "RESOLVED" ? 100 : nextProgress,
      status: sc.status === "ACTIVE" ? "IN_PROGRESS" : sc.status,
    },
  });

  // Also append to subject's discoveries if newly inspected
  if (!prevEvidence.includes(ev.code)) {
    const prevDisc = Array.isArray(auth.subject.discoveries)
      ? (auth.subject.discoveries as Array<Record<string, unknown>>)
      : [];
    await prisma.subject.update({
      where: { id: auth.subject.id },
      data: {
        discoveries: [
          {
            id: ev.code,
            title: `${ev.title} (${targetCase.code})`,
            detail: ev.hiddenClue,
            realityCode: ev.realityCode,
            timestamp: new Date().toISOString(),
          },
          ...prevDisc,
        ] as object,
      },
    });
  }

  return NextResponse.json({
    ok: true,
    subjectCase: updated,
    evidence: ev,
    newlyDiscovered: !prevEvidence.includes(ev.code),
  });
}
