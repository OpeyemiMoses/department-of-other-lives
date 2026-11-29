import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma, ensureCanonicalWorldSeeded } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureCanonicalWorldSeeded();

  const incidents = await prisma.globalIncident.findMany({
    orderBy: { code: "asc" },
    include: {
      contributions: {
        where: { verified: true },
        orderBy: { createdAt: "desc" },
        // STRICT PRIVACY: never select private subject fields (name, email, biography, messages)
        select: {
          id: true,
          subjectId: true,
          subjectCodeSnapshot: true,
          realityCode: true,
          evidenceCode: true,
          findingSummary: true,
          verified: true,
          verifiedBy: true,
          createdAt: true,
        },
      },
    },
  });

  const sanitized = incidents.map((inc) => ({
    ...inc,
    contributions: inc.contributions.map((c) => ({
      id: c.id,
      subjectCode: c.subjectCodeSnapshot,
      isMine: c.subjectId === auth.subject.id,
      realityCode: c.realityCode,
      evidenceCode: c.evidenceCode,
      findingSummary: c.findingSummary,
      verified: c.verified,
      verifiedBy: c.verifiedBy,
      createdAt: c.createdAt,
    })),
  }));

  const globalChaosRows = await prisma.worldEvent.findMany({
    where: { scope: "GLOBAL" },
    orderBy: { createdAt: "desc" },
    take: 18,
    select: {
      id: true,
      realityCode: true,
      eventType: true,
      title: true,
      summary: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    incidents: sanitized,
    chaosWire: globalChaosRows,
  });
}
