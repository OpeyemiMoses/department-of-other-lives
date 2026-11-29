import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [notifications, worldEvents] = await Promise.all([
    prisma.notification.findMany({
      where: { subjectId: auth.subject.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.worldEvent.findMany({
      where: { scope: "GLOBAL" },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return NextResponse.json({ ok: true, notifications, worldEvents });
}

export async function PATCH(req: Request) {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  if (typeof body.id === "string") {
    await prisma.notification.updateMany({
      where: { id: body.id, subjectId: auth.subject.id },
      data: { isRead: true },
    });
  } else {
    await prisma.notification.updateMany({
      where: { subjectId: auth.subject.id, isRead: false },
      data: { isRead: true },
    });
  }

  return NextResponse.json({ ok: true });
}
