import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { LoginPayloadSchema } from "@/lib/validation";
import { runWorldProgressionForSubject } from "@/lib/world-engine";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = LoginPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials format." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      include: { subject: true },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Archive credentials not recognized. Verify email and passphrase." },
        { status: 401 }
      );
    }

    await createSession(user.id);

    let worldUpdate = null;
    if (user.subject) {
      worldUpdate = await runWorldProgressionForSubject(user.subject.id);
    }

    return NextResponse.json({
      ok: true,
      subject: user.subject,
      worldUpdate,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
