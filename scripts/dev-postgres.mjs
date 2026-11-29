import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "..", ".postgres-data");

async function main() {
  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    port: 5433,
    host: "127.0.0.1",
  });

  await server.start();
  console.log(
    `[D.O.O.L. PostgreSQL (PGlite)] Ready on postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable (persisted at ${dataDir})`
  );

  const shutdown = async () => {
    console.log("\n[D.O.O.L. PostgreSQL] Shutting down...");
    await server.stop();
    await db.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[D.O.O.L. PostgreSQL] Failed:", err);
  process.exit(1);
});
