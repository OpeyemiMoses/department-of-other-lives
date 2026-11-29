import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const subject = await prisma.subject.findUnique({
    where: { id: auth.subject.id },
    include: {
      alternateLives: {
        orderBy: { realityCode: "asc" },
        include: { character: { select: { id: true, code: true } } },
      },
      caseDecisions: {
        include: { case: { select: { code: true, title: true } } },
        orderBy: { createdAt: "desc" },
      },
      watsonRelationship: true,
      incidentContributions: {
        include: { incident: { select: { code: true, title: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return NextResponse.json({ ok: true, subject });
}
