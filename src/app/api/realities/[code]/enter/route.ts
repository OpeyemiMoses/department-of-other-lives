import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";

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

  const reality = await prisma.reality.findUnique({
    where: { code: upperCode },
  });
  if (!reality) {
    return NextResponse.json({ error: "Reality coordinate not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const scannedAnomalyId =
    typeof body.anomalyId === "string"
      ? body.anomalyId
      : typeof body.scanAnomalyCode === "string"
        ? body.scanAnomalyCode
        : null;
  const customTitle =
    typeof body.anomalyTitle === "string" ? body.anomalyTitle : null;
  const customDetail =
    typeof body.anomalyDetail === "string" ? body.anomalyDetail : null;

  const currentVisited = Array.isArray(auth.subject.visitedRealities)
    ? (auth.subject.visitedRealities as string[])
    : ["R01"];
  const nextVisited = currentVisited.includes(upperCode)
    ? currentVisited
    : [...currentVisited, upperCode];

  const currentDiscoveries = Array.isArray(auth.subject.discoveries)
    ? (auth.subject.discoveries as Array<Record<string, unknown>>)
    : [];

  let nextDiscoveries = currentDiscoveries;
  let newDiscovery: Record<string, unknown> | null = null;

  if (scannedAnomalyId) {
    const anomalies = Array.isArray(reality.knownAnomalies)
      ? (reality.knownAnomalies as Array<{
          id: string;
          title: string;
          detail: string;
          incidentCode?: string;
        }>)
      : [];
    const found = anomalies.find((a) => a.id === scannedAnomalyId);
    const alreadyLogged = currentDiscoveries.some(
      (d) => d.id === scannedAnomalyId
    );
    if (!alreadyLogged && (found || (customTitle && customDetail))) {
      newDiscovery = {
        id: found ? found.id : scannedAnomalyId,
        title: found ? found.title : customTitle,
        detail: found ? found.detail : customDetail,
        realityCode: upperCode,
        incidentCode: found?.incidentCode ?? null,
        timestamp: new Date().toISOString(),
      };
      nextDiscoveries = [newDiscovery, ...currentDiscoveries];
    }
  }

  await prisma.subject.update({
    where: { id: auth.subject.id },
    data: {
      visitedRealities: nextVisited,
      discoveries: nextDiscoveries as object,
    },
  });

  if (auth.subject.watsonRelationship) {
    await prisma.watsonRelationship.update({
      where: { subjectId: auth.subject.id },
      data: { activeContext: `reality:${upperCode}` },
    });
  }

  return NextResponse.json({
    ok: true,
    reality,
    visitedRealities: nextVisited,
    newDiscovery,
  });
}
