#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "[D.O.O.L.] Syncing Prisma schema to PostgreSQL..."
  node ./node_modules/prisma/build/index.js db push --skip-generate || true
fi

echo "[D.O.O.L.] Starting Department of Other Lives on 0.0.0.0:${PORT:-8080}..."
exec node server.js
