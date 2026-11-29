import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma, ensureCanonicalWorldSeeded } from "@/lib/db";
import { buildPersonalCasesForSubject } from "@/lib/personal-cases";

interface PersonalProgressRecord {
  discoveredEvidenceIds: string[];
  boardLinks: Array<{ from: string; to: string }>;
  decision?: {
    optionKey: string;
    choiceLabel: string;
    consequenceSummary: string;
    worldImpactTag: string;
  } | null;
}

function readPersonalProgressMap(
  discoveries: unknown
): Record<string, PersonalProgressRecord> {
  const map: Record<string, PersonalProgressRecord> = {};
  if (!Array.isArray(discoveries)) return map;
  for (const item of discoveries) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (rec.kind === "PERSONAL_CASE_STATE" && typeof rec.caseCode === "string") {
      map[rec.caseCode] = {
        discoveredEvidenceIds: Array.isArray(rec.discoveredEvidenceIds)
          ? (rec.discoveredEvidenceIds as string[])
          : [],
        boardLinks: Array.isArray(rec.boardLinks)
          ? (rec.boardLinks as Array<{ from: string; to: string }>)
          : [],
        decision:
          rec.decision && typeof rec.decision === "object"
            ? (rec.decision as PersonalProgressRecord["decision"])
            : null,
      };
    }
  }
  return map;
}

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCanonicalWorldSeeded();

  const [cases, subjectCases, decisions, witnesses, alternateLives] =
    await Promise.all([
      prisma.case.findMany({
        orderBy: { code: "asc" },
        include: {
          evidence: { orderBy: { code: "asc" } },
        },
      }),
      prisma.subjectCase.findMany({
        where: { subjectId: auth.subject.id },
      }),
      prisma.caseDecision.findMany({
        where: { subjectId: auth.subject.id },
      }),
      prisma.character.findMany({
        where: { isCanonical: true, caseCode: { not: null } },
        orderBy: { code: "asc" },
      }),
      prisma.alternateLife.findMany({
        where: { subjectId: auth.subject.id },
        include: { character: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  const scByCaseId = new Map(subjectCases.map((sc) => [sc.caseId, sc]));
  const decByCaseId = new Map(decisions.map((d) => [d.caseId, d]));

  const canonicalPayload = cases.map((c) => ({
    ...c,
    isPersonal: false,
    subjectCase: scByCaseId.get(c.id) ?? null,
    decision: decByCaseId.get(c.id) ?? null,
    witnesses: witnesses.filter((w) => w.caseCode === c.code),
  }));

  // Attach Subject's own Alternate Selves as live interrogatable suspects on Personal Cases 004-006!
  const selfSuspects = alternateLives
    .filter((a) => a.character)
    .slice(0, 4)
    .map((a) => ({
      id: a.character!.id,
      code: a.character!.code,
      name: a.name,
      role: `${a.title} (${a.realityCode})`,
      realityCode: a.realityCode,
      biography: a.biography,
    }));

  const progressMap = readPersonalProgressMap(auth.subject.discoveries);
  const personalDefs = buildPersonalCasesForSubject(auth.subject);

  const personalPayload = personalDefs.map((pc) => {
    const state = progressMap[pc.code] || {
      discoveredEvidenceIds: [],
      boardLinks: [],
      decision: null,
    };
    const evRatio =
      pc.evidence.length > 0
        ? Math.round((state.discoveredEvidenceIds.length / pc.evidence.length) * 65)
        : 0;
    const progress = state.decision ? 100 : Math.min(85, 15 + evRatio);

    return {
      ...pc,
      isPersonal: true,
      subjectCase: {
        status: state.decision
          ? "RESOLVED"
          : state.discoveredEvidenceIds.length > 0
            ? "IN_PROGRESS"
            : "ACTIVE",
        progress,
        discoveredEvidenceIds: state.discoveredEvidenceIds,
        interviewedWitnessIds: [],
        boardLinks: state.boardLinks,
        notes: "",
        outcomeSummary: state.decision?.consequenceSummary ?? null,
      },
      decision: state.decision ?? null,
      witnesses: selfSuspects,
    };
  });

  // Put Personal Self-Cases (004-006) right alongside canonical Cases (001-003)
  return NextResponse.json({
    ok: true,
    cases: [...personalPayload, ...canonicalPayload],
  });
}
