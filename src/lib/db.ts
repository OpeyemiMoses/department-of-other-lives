import { PrismaClient } from "@prisma/client";
import { seedCanonicalWorld } from "../../prisma/seed";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  seedPromise?: Promise<void>;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function ensureCanonicalWorldSeeded() {
  if (!globalForPrisma.seedPromise) {
    globalForPrisma.seedPromise = (async () => {
      const count = await prisma.reality.count();
      if (count < 20) {
        await seedCanonicalWorld(prisma);
      }
    })().catch((err) => {
      globalForPrisma.seedPromise = undefined;
      throw err;
    });
  }
  await globalForPrisma.seedPromise;
}
