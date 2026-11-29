# Deploying The Department of Other Lives (D.O.O.L.) to Fly.io + Sprites

Built for **Fly.io Hacksgiving** (`fly.io/hacksgiving`).

## Architecture Overview

1. **Fly.io Sprite (`dool-agent`)** — Runs `services/sprite-agent` as a wake-on-request managed HTTP service on port `8080`.
2. **Fly.io Sprites Connector (`openrouter`)** — Configured once in your Fly.io dashboard (**Sprites → Connectors → OpenRouter**). Raw OpenRouter API keys **never** enter the Sprite; the Sprite calls:
   ```
   https://api.sprites.dev/v1/gateway/openrouter/<CONNECTION_ID>/api/v1/chat/completions
   ```
3. **Canonical PostgreSQL (`Fly Managed Postgres` or `Neon`)** — Stores the shared 20-reality universe, private subject dossiers, 5 alternate lives per subject, Watson memory, investigations, and canonical Global Incidents.
4. **Fly App (`dool-department-of-other-lives`)** — Runs the Next.js App Router frontend & authenticated backend APIs, communicating with the Sprite via `X-DOOL-Service-Token`.

---

## Step-by-Step Deployment

### 1. Authenticate Fly & Sprites CLIs
```bash
export PATH="$HOME/.fly/bin:$HOME/.local/bin:$PATH"
fly auth login
sprite login
```

### 2. Enable the OpenRouter Connector in Fly.io Dashboard
1. Open the Fly.io Dashboard → **Sprites** → **Connectors**.
2. Create an **OpenRouter** connector (bring your own OpenRouter key or use Fly's managed OpenRouter option).
3. Copy the **Connection ID** and grant access to your Sprite `dool-agent`.

### 3. Create & Deploy the D.O.O.L. Sprite Agent
```bash
sprite create dool-agent

export SPRITE_NAME="dool-agent"
export SPRITE_SERVICE_TOKEN="$(openssl rand -hex 24)"
export SPRITES_OPENROUTER_CONNECTION_ID="<paste-connection-id-here>"
export SPRITES_OPENROUTER_MODEL="anthropic/claude-3.5-sonnet"

bash services/sprite-agent/setup-sprite.sh
```
Verify the Sprite agent is healthy and connected:
```bash
curl "$(sprite url -s dool-agent)/health"
```
Look for `"runtime": "fly-sprite"` and `"connectorConfigured": true`.

### 4. Provision Canonical PostgreSQL & Deploy the Next.js Fly App
```bash
# Option A: Fly Managed Postgres (Developer tier)
fly mpg create --name dool-pg --region iad

# Launch & configure secrets for the web app
fly apps create dool-department-of-other-lives || true
fly secrets set \
  DATABASE_URL="<your-postgres-url>" \
  SESSION_SECRET="$(openssl rand -hex 32)" \
  SPRITE_AGENT_URL="$(sprite url -s dool-agent)" \
  SPRITE_SERVICE_TOKEN="${SPRITE_SERVICE_TOKEN}"

# Push schema & seed all 20 canonical realities + 3 cases + global incidents
DATABASE_URL="<your-postgres-url>" npx prisma db push
DATABASE_URL="<your-postgres-url>" npm run db:seed

# Deploy the Next.js app to Fly.io
fly deploy
```

### 5. Verify Production End-to-End (Two-Account Test)
```bash
DOOL_BASE_URL="https://dool-department-of-other-lives.fly.dev" node scripts/verify-e2e.mjs
```
