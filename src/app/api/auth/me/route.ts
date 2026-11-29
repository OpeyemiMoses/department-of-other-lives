import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma, ensureCanonicalWorldSeeded } from "@/lib/db";
import { checkSpriteHealth } from "@/lib/sprite-client";

export async function GET() {
  try {
    await ensureCanonicalWorldSeeded();
    const user = await getAuthenticatedUser();
    const clock = await prisma.worldClock.findUnique({
      where: { singletonKey: "CANONICAL" },
    });

    if (!user || !user.subject) {
      return NextResponse.json({
        authenticated: false,
        clock,
      });
    }

    const [
      alternateCount,
      activeCasesCount,
      unreadNotifications,
      sprite,
      globalIncidentsCount,
    ] = await Promise.all([
      prisma.alternateLife.count({ where: { subjectId: user.subject.id } }),
      prisma.subjectCase.count({
        where: { subjectId: user.subject.id, status: { not: "RESOLVED" } },
      }),
      prisma.notification.count({
        where: { subjectId: user.subject.id, isRead: false },
      }),
      checkSpriteHealth(),
      prisma.globalIncident.count(),
    ]);

    return NextResponse.json({
      authenticated: true,
      email: user.email,
      subject: user.subject,
      stats: {
        realities: 20,
        alternateLives: alternateCount,
        activeCases: activeCasesCount,
        unreadNotifications,
        globalIncidents: globalIncidentsCount,
      },
      clock,
      sprite,
    });
  } catch (err) {
    return NextResponse.json(
      {
        authenticated: false,
        error: err instanceof Error ? err.message : "Failed to inspect session",
      },
      { status: 500 }
    );
  }
}
