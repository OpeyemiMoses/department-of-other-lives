#!/bin/sh
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "[D.O.O.L.] Checking & bootstrapping PostgreSQL schema..."
  node ./scripts/bootstrap-db.mjs
fi

echo "[D.O.O.L.] Starting Department of Other Lives on 0.0.0.0:${PORT:-8080}..."
exec node server.js
