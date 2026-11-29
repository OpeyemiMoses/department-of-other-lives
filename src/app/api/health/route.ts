import { NextResponse } from "next/server";
import { prisma, ensureCanonicalWorldSeeded } from "@/lib/db";
import { checkSpriteHealth } from "@/lib/sprite-client";

export async function GET() {
  let dbHealthy = false;
  let realityCount = 0;
  let dbError: string | null = null;

  try {
    await ensureCanonicalWorldSeeded();
    realityCount = await prisma.reality.count();
    dbHealthy = true;
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database unavailable";
  }

  const sprite = await checkSpriteHealth();

  return NextResponse.json({
    ok: dbHealthy,
    database: {
      connected: dbHealthy,
      canonicalRealitiesSeeded: realityCount,
      error: dbError,
    },
    sprite,
    timestamp: new Date().toISOString(),
  });
}
