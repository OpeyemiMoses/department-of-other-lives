import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const alternateLives = await prisma.alternateLife.findMany({
    where: { subjectId: auth.subject.id },
    orderBy: { realityCode: "asc" },
    include: {
      character: {
        select: { id: true, code: true, name: true, role: true },
      },
      conversations: {
        where: { subjectId: auth.subject.id },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            take: 30,
          },
        },
      },
    },
  });

  return NextResponse.json({ ok: true, alternateLives });
}
