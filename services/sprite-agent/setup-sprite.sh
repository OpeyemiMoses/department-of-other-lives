#!/usr/bin/env bash
set -euo pipefail

# Official Fly.io Sprites deployment script for D.O.O.L. Agent Service
# Follows https://fly.io/sprites/agent-ready.md & https://docs.fly.io/sprites/concepts/connectors.md
#
# Prerequisites:
#   1. sprite login (authenticated to your Fly.io org, e.g. opeyemi-moses)
#   2. Optional: SPRITES_OPENROUTER_CONNECTION_ID (or auto-discovered via /v1/gateway/list)

export PATH="$HOME/.local/bin:$HOME/.fly/bin:$PATH"

SPRITE_NAME="${SPRITE_NAME:-dool-agent}"
SPRITE_SERVICE_TOKEN="${SPRITE_SERVICE_TOKEN:?Set SPRITE_SERVICE_TOKEN}"
SPRITES_OPENROUTER_CONNECTION_ID="${SPRITES_OPENROUTER_CONNECTION_ID:-}"
SPRITES_OPENROUTER_MODEL="${SPRITES_OPENROUTER_MODEL:-anthropic/claude-3.5-sonnet}"

echo "[D.O.O.L.] Ensuring Sprite '${SPRITE_NAME}' exists..."
sprite create --skip-console "${SPRITE_NAME}" || true
sprite use "${SPRITE_NAME}"

echo "[D.O.O.L.] Uploading services/sprite-agent into /home/sprite/dool-agent..."
sprite exec -- mkdir -p /home/sprite/dool-agent/src
tar -C services/sprite-agent -cf - package.json tsconfig.json src | sprite exec -- tar -C /home/sprite/dool-agent -xf -

echo "[D.O.O.L.] Installing dependencies & compiling TypeScript inside Sprite..."
sprite exec -- bash -lc "cd /home/sprite/dool-agent && npm install --no-audit --no-fund && npx tsc"

echo "[D.O.O.L.] Writing runtime launcher (ZERO raw API keys in Sprite)..."
sprite exec -- bash -lc "cat > /home/sprite/dool-agent/run.sh << 'EOF'
#!/usr/bin/env bash
export PORT=8080
export SPRITE_NAME=\"${SPRITE_NAME}\"
export SPRITE_SERVICE_TOKEN=\"${SPRITE_SERVICE_TOKEN}\"
export SPRITES_CONNECTOR_BASE_URL=\"https://api.sprites.dev/v1/gateway/openrouter\"
export SPRITES_OPENROUTER_CONNECTION_ID=\"${SPRITES_OPENROUTER_CONNECTION_ID}\"
export SPRITES_OPENROUTER_MODEL=\"${SPRITES_OPENROUTER_MODEL}\"
cd /home/sprite/dool-agent
exec node dist/server.js
EOF
chmod +x /home/sprite/dool-agent/run.sh"

echo "[D.O.O.L.] Checking authorized Sprites Connectors visible inside Sprite..."
sprite exec -- curl -s https://api.sprites.dev/v1/gateway/list || true

echo "[D.O.O.L.] Registering wake-on-request managed Sprite service on port 8080..."
sprite exec -- sprite-env services delete dool-agent || true
sprite exec -- sprite-env services create dool-agent \
  --cmd /bin/bash \
  --args "/home/sprite/dool-agent/run.sh" \
  --http-port 8080

echo "[D.O.O.L.] Exposing Sprite HTTP URL (protected by X-DOOL-Service-Token on agent routes)..."
sprite config update --url-auth public
sprite info
