import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const IdentifySchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = IdentifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        subject: {
          select: {
            subjectCode: true,
            originRealityCode: true,
            status: true,
          },
        },
      },
    });

    if (user && user.subject) {
      return NextResponse.json({
        ok: true,
        exists: true,
        subjectCode: user.subject.subjectCode,
        originRealityCode: user.subject.originRealityCode,
        status: user.subject.status,
      });
    }

    return NextResponse.json({
      ok: true,
      exists: false,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registry lookup failed." },
      { status: 500 }
    );
  }
}
