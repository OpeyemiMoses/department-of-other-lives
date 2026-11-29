import { NextResponse } from "next/server";
import { requireAuthenticatedSubject } from "@/lib/auth";
import { runWorldProgressionForSubject } from "@/lib/world-engine";

export async function POST() {
  const auth = await requireAuthenticatedSubject();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const progression = await runWorldProgressionForSubject(auth.subject.id);
    return NextResponse.json({ ok: true, progression });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "World tick failed" },
      { status: 500 }
    );
  }
}
