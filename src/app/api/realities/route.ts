import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma, ensureCanonicalWorldSeeded } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCanonicalWorldSeeded();

  const [realities, subjectCases, decisions, globalIncidents] =
    await Promise.all([
      prisma.reality.findMany({
        orderBy: { orderIndex: "asc" },
        include: {
          outgoingConnections: {
            include: { toReality: { select: { code: true, name: true } } },
          },
          incomingConnections: {
            include: { fromReality: { select: { code: true, name: true } } },
          },
        },
      }),
      prisma.subjectCase.findMany({
        where: { subjectId: auth.subject.id },
        include: { case: { select: { code: true } } },
      }),
      prisma.caseDecision.findMany({
        where: { subjectId: auth.subject.id },
        include: { case: { select: { code: true } } },
      }),
      prisma.globalIncident.findMany({ select: { code: true, progress: true } }),
    ]);

  const inspectedCount = subjectCases.reduce((acc, sc) => {
    const arr = Array.isArray(sc.discoveredEvidenceIds)
      ? sc.discoveredEvidenceIds
      : [];
    return acc + arr.length;
  }, 0);
  const resolvedCodes = new Set(decisions.map((d) => d.case.code));
  const inc3 = globalIncidents.find((g) => g.code === "INC-003");

  const visited = Array.isArray(auth.subject.visitedRealities)
    ? (auth.subject.visitedRealities as string[])
    : ["R01"];

  const enriched = realities.map((r) => {
    let effectiveAccess = r.accessStatus;
    if (r.code === "R17" && inspectedCount >= 1) effectiveAccess = "ACCESSIBLE";
    if (r.code === "R18" && (resolvedCodes.has("CASE-001") || inspectedCount >= 3))
      effectiveAccess = "ACCESSIBLE";
    if (r.code === "R19" && (resolvedCodes.has("CASE-002") || inspectedCount >= 4))
      effectiveAccess = "ACCESSIBLE";
    if (
      r.code === "R20" &&
      (resolvedCodes.has("CASE-003") || (inc3 && inc3.progress >= 70))
    ) {
      effectiveAccess = "ACCESSIBLE";
    }

    const connected = [
      ...r.outgoingConnections.map((c) => ({
        code: c.toReality.code,
        name: c.toReality.name,
        connectionType: c.connectionType,
        stability: c.stability,
        note: c.note,
      })),
      ...r.incomingConnections.map((c) => ({
        code: c.fromReality.code,
        name: c.fromReality.name,
        connectionType: c.connectionType,
        stability: c.stability,
        note: c.note,
      })),
    ];

    return {
      ...r,
      effectiveAccess,
      visited: visited.includes(r.code),
      connectedRealities: connected,
    };
  });

  return NextResponse.json({
    ok: true,
    realities: enriched,
    visitedRealities: visited,
  });
}
