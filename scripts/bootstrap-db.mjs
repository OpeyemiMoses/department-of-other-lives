import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("[D.O.O.L. Bootstrap] No DATABASE_URL set; skipping DB bootstrap.");
    return;
  }

  const check = await prisma.$queryRawUnsafe(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'Reality'`
  );
  if (Array.isArray(check) && check.length > 0) {
    console.log("[D.O.O.L. Bootstrap] PostgreSQL schema already initialized.");
    return;
  }

  console.log("[D.O.O.L. Bootstrap] Applying canonical PostgreSQL schema (prisma/init.sql)...");
  const sqlPath = path.join(process.cwd(), "prisma", "init.sql");
  const raw = fs.readFileSync(sqlPath, "utf8");
  const statements = raw
    .split(/;\s*\n/)
    .map((s) =>
      s
        .split("\n")
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n")
        .trim()
    )
    .filter(Boolean);

  let applied = 0;
  for (const stmt of statements) {
    try {
      await prisma.$executeRawUnsafe(stmt);
      applied++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("already exists")) {
        console.error("[D.O.O.L. Bootstrap] Statement failed:", stmt.slice(0, 100), msg);
        throw err;
      }
    }
  }
  console.log(`[D.O.O.L. Bootstrap] Schema initialized (${applied} statements applied).`);
}

main()
  .catch((err) => {
    console.error("[D.O.O.L. Bootstrap] Fatal error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
