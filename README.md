# The Department of Other Lives (D.O.O.L.)

> *"Every life you could have lived has a file."*

- **Live Web App (Fly.io Sprite):** https://dool-web-b64xe.sprites.app
- **Live Fly.io Sprite Agent:** https://dool-agent-b64xe.sprites.app/health
- **Mirror Web App (Railway):** https://dool-web-production.up.railway.app
- **Public Repository:** https://github.com/OpeyemiMoses/department-of-other-lives

An interactive multiverse mystery and persistent shared-world detective experience built for **Fly.io Hacksgiving**, powered by a live **Fly.io Sprite** AI runtime, a **Fly.io Sprites OpenRouter Connector** (zero raw third-party API keys stored inside the Sprite), **Next.js 15**, **PostgreSQL (Prisma)**, and **Watson** — an expressive animated owl detective with studio neural voice.

## Architecture

- **Web App & Canonical World Engine (Next.js 15 + PostgreSQL on Railway):**
  - Enforces strict server-side authority: **AI proposes (Zod-validated JSON) → App validates (ownership + schema) → World Engine commits (PostgreSQL) → UI renders.**
  - Enforces strict subject isolation across accounts (private dossiers, alternate selves, and memories return HTTP 403 to other subjects) while sharing canonical world state (20 realities, Global Incidents, World Clock).
- **Live Agent Runtime (Fly.io Sprite — `dool-agent`):**
  - Dedicated authenticated microservice (`services/sprite-agent`) running live on a Fly.io Sprite (`https://dool-agent-b64xe.sprites.app`).
  - Routes all LLM calls exclusively through a **Fly.io Sprites OpenRouter Connector** (`https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/v1/chat/completions`) with multi-model cascade (`nvidia/nemotron-3.5-super-vl:free` → `baidu/ernie-5.5-flash-preview:free` → `nvidia/nemotron-3.5-lightning:free`), true multi-turn conversation memory, and anti-repetition protection.

## Key Features

- **Cinematic Evidence Book Opening:** Tactile leather `CLASSIFIED` book on a warm observatory desk, draggable brass key, 3D book opening, Folio 00 returning-user email lookup, multi-page Form 001-A registration, steampunk timeline processor, and classified dossier reveal.
- **Watson, Owl Detective Companion:** Animated Pixar-style Victorian owl perched on the `CLASSIFIED` book with 8 live moods, calm single-channel studio neural voice (`en-US-AvaMultilingualNeural`), and contextual proactive dialogue.
- **Other Lives Interrogations:** 5 personalized alternate versions of yourself with live Trust/Pressure gauges, natural multi-turn human dialogue, and **Present Evidence!** confrontations that expose hidden secrets and award Brass Key Shards.
- **20 Dimensional Realities & Aetheric Rift Scanner:** Giant glowing Brass Portal Wheel, swirling portal archway camera dive, and an interactive cursor-radar Rift Scanner hiding 3 decodable anomalies in every world.
- **Detective Investigations Suite:** 3 interconnected priority cases (`CASE-001`–`003`) featuring a 5-step detective checklist, red-string corkboard, cursor-tracking **UV Blacklight Forensic Lab**, playable **Crack the Contradiction** deduction puzzles, witness cross-examinations, and Multiverse Gazette verdicts.
- **Interactive Brass Vault Door & R20 Finale:** Collect 5 Brass Key Shards or solve the 3-dial Anomaly Cipher (`R08 • R12 • R19`) to unlock all 5 full-page classified archive folders (including personalized UV-reactive **Form 000-Z**) and step into **Coordinate R20 — The Unopened Door** for 3 permanent multiverse endings.

## Local Development

```bash
npm install
npx prisma generate
node scripts/dev-postgres.mjs   # local PostgreSQL socket on port 5433
npx prisma db push && npm run db:seed
npm run dev
```
