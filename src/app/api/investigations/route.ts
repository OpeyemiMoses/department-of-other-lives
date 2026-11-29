import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma, ensureCanonicalWorldSeeded } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCanonicalWorldSeeded();

  const [cases, subjectCases, decisions, witnesses] = await Promise.all([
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
  ]);

  const scByCaseId = new Map(subjectCases.map((sc) => [sc.caseId, sc]));
  const decByCaseId = new Map(decisions.map((d) => [d.caseId, d]));

  const payload = cases.map((c) => ({
    ...c,
    subjectCase: scByCaseId.get(c.id) ?? null,
    decision: decByCaseId.get(c.id) ?? null,
    witnesses: witnesses.filter((w) => w.caseCode === c.code),
  }));

  return NextResponse.json({ ok: true, cases: payload });
}
