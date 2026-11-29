<p align="center">
  <img src="public/art/opening-desk.jpg" alt="The Department of Other Lives — Classified Evidence Book Desk" width="100%" />
</p>

# The Department of Other Lives (D.O.O.L.)

> **Every life you could have lived has a file.**

[![Live on Fly.io Sprites](https://img.shields.io/badge/Live%20App-Fly.io%20Sprites-7C3AED)](https://dool-web-b64xe.sprites.app)
[![Sprite Agent](https://img.shields.io/badge/Agent%20Runtime-dool--agent%20Sprite-10B981)](https://dool-agent-b64xe.sprites.app/health)
[![Railway Mirror](https://img.shields.io/badge/Mirror-Railway%20%2B%20Postgres-0B0D0E)](https://dool-web-production.up.railway.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B)](LICENSE)

**The Department of Other Lives (D.O.O.L.)** is a cinematic, persistent multiverse detective game and personal companion experience built for **Fly.io Hacksgiving 2026**. Players unlock a physical `CLASSIFIED` Evidence Book on an observatory desk, register their real-world turning point on multi-page Form 001-A, meet **Watson** — an expressive animated owl detective with calm studio neural voice — interrogate five personalized alternate versions of themselves, scan 20 dimensional realities for hidden rifts, solve UV blacklight forensic contradictions, and unlock the sealed Brass Vault (`R19` → `R20`).

- **Category:** Interactive AI Agent Experience / Persistent Shared-World Mystery Game
- **Status:** Production Beta (Live on Fly.io Sprites + Railway Mirror)
- **Primary Live App (Fly.io Sprite):** https://dool-web-b64xe.sprites.app
- **Live Agent Sprite Health Endpoint:** https://dool-agent-b64xe.sprites.app/health
- **Mirror Deployment (Railway + Managed Postgres):** https://dool-web-production.up.railway.app
- **Source Repository:** https://github.com/OpeyemiMoses/department-of-other-lives

---

## Judges Guide (How to Test & Evaluate)

### Project Summary
- **What it does:** Turns an AI agent into a living fictional institution where **Watson** (your persistent personal owl detective) and five alternate versions of *you* remember your life choices, react to physical evidence you confront them with, and guide you through a shared-world mystery across 20 parallel realities.
- **Problem it solves:** Most AI agent apps look and feel like sterile chat widgets with stateless prompts and hardcoded API keys. D.O.O.L. demonstrates how an isolated **Fly.io Sprite** + **Fly.io Sprites Connector** can power an authoritative, multi-persona, persistent world engine with zero raw third-party credentials inside the agent sandbox.
- **Core innovation:** Strict server-side authority (`AI proposes Zod-validated JSON -> World Engine validates ownership & schema -> PostgreSQL commits -> UI renders`) combined with a **Haunted Fly.io Sprite Linux Filesystem** (`/home/sprite/annex-memory/`) where characters secretly leave deleted drafts, psych evals, and contraband files — and **catch you red-handed via real `atime` snoop traps** — plus a live multi-agent **Convergence Table** with unprunable **Anomaly U-99 (Uncle Barnaby)**, **144 Hz lo-fi neural voicemails**, **Timeline Splicing (cursed 6th Chimera `R-ERR`)**, and **Fourth-Wall Reality Bleed**.
- **Why it matters:** Proves that personal agents living on Fly.io Sprites can safely orchestrate rich, persistent, multi-user experiences while enforcing hard private-data isolation (HTTP 403 across accounts) and zero-key connector security.

### Live Demo & Instant Verification

| Resource | URL | Notes |
|---|---|---|
| **Primary App (Fly.io Sprite)** | https://dool-web-b64xe.sprites.app | Wake-on-request Next.js 15 + persistent Postgres (`opeyemi-moses` org, checkpoint `v3`) |
| **Agent Sprite Health (`dool-agent`)** | https://dool-agent-b64xe.sprites.app/health | Public read-only health proving `"runtime": "fly-sprite"` & `"connectorConfigured": true` |
| **Mirror App (Railway)** | https://dool-web-production.up.railway.app | Independent mirror on Railway + Managed Postgres connected to the same live Fly Sprite |
| **GitHub Repository** | https://github.com/OpeyemiMoses/department-of-other-lives | Full source code for both Next.js web app and `services/sprite-agent/` |

> **No account approval required:** Open the live app and enter any email address inside the book to create your own isolated Subject File (returning emails automatically sign back in and restore full persisted progress).

### Step-by-Step 3-Minute Evaluation Walkthrough

1. **Unlock the Evidence Book (`/`):**
   - Drag the ornate gold key onto the brass lock clasp of the `CLASSIFIED` book (or click **UNLOCK THE FILE**). Watch the 3D leather cover open and dive into the pages.
2. **Register Your Subject Dossier (`Folio 00` → `FORM 001-A`):**
   - Enter any email in Folio 00 (new emails flow into Form 001-A; existing emails log right back in).
   - Enter a display name and one real or fictional turning point (e.g., *"Left my corporate job to build indie games"*), sign the ledger, and watch the steampunk timeline engine generate your unique Subject ID, biography, and **5 personalized Alternate Lives** persisted in PostgreSQL.
3. **Meet Watson in the Main Office:**
   - Click **Proceed to the Department** to see Watson fly in and perch on his red `CLASSIFIED` book. Listen to his calm neural voice (`en-US-AvaMultilingualNeural`), watch his expression update live, and ask him a question in his speech bubble.
4. **Interrogate & Confront Your Other Lives (`Other Lives` tab):**
   - Open any of your 5 Alternate Selves (`R02`, `R09`, `R12`, `R14`, `R18`). Chat naturally — they respond in first person like real people via your live Fly Sprite OpenRouter Connector.
   - Click **`⚡ Present Evidence!`** to catch them off-guard, or click **`✂️ Threaten Prune`** to threaten a Fly.io Sprite checkpoint rollback and watch them **retaliate by flipping your browser viewport upside-down**!
5. **Sit at the Thanksgiving Dinner Table & Pull From 20 Realities (`Dinner Table` tab — Weird Uncle Award):**
   - **Thanksgiving Table:** Seat your alternate selves + **Uncle Barnaby** (with 8 rotating surreal behaviors — zero repetition) around one dining table. Trigger surreal **Table Actions** (**Carve the Turkey**, **Bow for Grace** secret two-guest **Body Swap**, **Look Under Table**, **Accuse a Fake**) or **Whisper privately under the table** to scheme with one guest against another.
   - **Pull From 20 Realities + Invent Any Reality:** Pull radically different versions of yourself — **Opposite-Gender You (`R04`)**, **Thoroughbred Horse You (`R05`)**, **Tuxedo Cat You (`R06`)**, **Three Raccoons in Your Coat (`R17`)**, **Grandfather Clock You (`R19`)**, **94-Year-Old You (`R20`)**, **Crow You (`R13`)**, **Octopus You (`R15`)** — or type **any custom reality you imagine** (e.g., *"a haunted vending machine"*) and summon them live to dinner.
   - **Backroom Files (Real Fly.io Sprite Disk):** Read real files stored on `dool-agent`'s Linux computer (`/home/sprite/annex-memory/<subjectCode>/`). Opening `watson_private_notes.txt` or `unsent_draft_r02.txt` records a read receipt so they catch you snooping, or save your own note directly onto the disk for the table to read.
   - **Voicemails & Merge Lab:** Listen to distinct late-night neural voicemails through a vintage telephone audio filter, combine any two alternate selves into one conflicted person (`R-ERR`), and sign dry bureaucratic forms (`Form 44-B`, `Form 77-G`, `Form 12-U`) that get saved to disk.
6. **Investigate Personal Weird Cases About Yourself (`Investigations` tab):**
   - Solve **CASE-004: *The Murder of [Your Name]*** (where you are both victim and prime suspect), **CASE-005: *The Impostor Wearing Your Life*** (planted yellow-bicycle memory & lagging bathroom mirror), and **CASE-006: *The Thanksgiving That Happened Six Times*** (six Polaroids from 1994–tomorrow & Barnaby's frozen 8:47 PM watch) — interrogating your own alternate selves and sealing rulings that get written to the Sprite disk so dinner guests react to what you chose!
6. **Dive Into a Portal & Scan Hidden Rifts (`Realities` tab):**
   - Pick any world on the glowing **20-Portal Brass Wheel** (e.g., `R09 — The Perfect Life`) and click the center portal to dive through the swirling archway.
   - Sweep your cursor across the world vista watching the hot/cold **Signal Lock radar** to find and decode all **3 hidden dimensional rifts** for another Brass Key Shard.
7. **Run a Forensic Case (`Investigations` tab):**
   - Open **CASE-001: The Man Who Didn't Die**. Click **UV Forensic Lab** on an exhibit and toggle the **🔦 UV Blacklight** to uncover glowing invisible ink with your cursor.
   - Pin two exhibits with red string, solve the **Crack the Contradiction** deduction puzzle, cross-examine a witness, and seal your ruling to see the **Multiverse Gazette** outcome.
8. **Unlock the Brass Vault & R20 Finale (`Classified Archives` tab):**
   - Either collect **5 Brass Key Shards** *or* dial the hidden 3-Reality Anomaly Cipher directly on the Brass Vault Door: **`R08` • `R12` • `R19`** → click **Test Lock / Engage Cipher**.
   - Open **Unexplained Records** to inspect your personalized pre-dated **Form 000-Z** under UV blacklight, then click **Step Into R20 Finale →** to choose one of 3 permanent multiverse endings.

### Independent Fly.io Sprite & Connector Verification

Judges can verify live Fly.io Sprite execution and Sprites Connector wiring directly from a terminal:

```bash
# 1. Verify the AI Agent Sprite runtime & Sprites OpenRouter Connector status
curl -s https://dool-agent-b64xe.sprites.app/health | jq

# 2. Verify full end-to-end health (PostgreSQL + 20 realities + live Fly Sprite)
curl -s https://dool-web-b64xe.sprites.app/api/health | jq
```

Expected output confirms:
- `"runtime": "fly-sprite"`
- `"connectorConfigured": true`
- `"connectorEndpoint": "https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/..."`
- `"canonicalRealitiesSeeded": 20`

### Testing Evidence
- **TypeScript & Production Builds:** `npm run typecheck` (`0` errors) and `npm run build` (`20/20` static & API routes compiled) passed for both root Next.js `15.5.29` app and `services/sprite-agent/`.
- **9-Step Multi-Account E2E Suite (`scripts/verify-e2e.mjs`):** `9/9` passed, verifying Form 001-A registration, 5 alternate lives, Watson memory persistence, portal transit, case ruling persistence, **HTTP 403 cross-account privacy isolation**, shared Global Incident progress with zero PII leakage, and world clock ticks.
- **Live Production E2E Verification (`https://dool-web-b64xe.sprites.app` & `https://dool-web-production.up.railway.app`):** Verified `HTTP 200` on `/`, HD artwork, `/api/health`, `HTTP 201` Form 001-A registration with `Secure; HttpOnly` session cookie, `usedConnector: true` live multi-turn LLM responses (`nvidia/nemotron-3.5-super-vl:free` and `baidu/ernie-5.5-flash-preview:free`), `20/20` realities + `R09` rift persistence, and `HTTP 200 audio/mpeg` from `/api/watson/speak`.

### Important Notes for Judges
- **First-request cold wake:** Because Fly.io Sprites scale to zero when idle, the very first request after prolonged inactivity may take ~2–4 seconds to wake cleanly; subsequent requests respond in milliseconds.
- **Free OpenRouter tier models:** The provisioned OpenRouter Sprites Connector (`Lo5g0N2i4X-tTjw-0F9Agg`) currently routes through a resilient `$0`-cost cascade (`nvidia/nemotron-3.5-super-vl:free` → `baidu/ernie-5.5-flash-preview:free` → `nvidia/nemotron-3.5-lightning:free` → `google/gemma-4-31b-it:free` → `openrouter/free`) with a strict 16-second deadline budget. Adding credits to the connector immediately unlocks frontier paid models via `SPRITES_OPENROUTER_MODEL` without changing code.
- **Browser audio:** Clicking anywhere (such as dragging the brass key or pressing Unlock) satisfies browser autoplay policy so Watson's studio neural voice plays cleanly. A mute toggle is available on Watson's speech bubble and in the top bar.

---

## Problem Statement

1. **AI Agent UX Feels Like a Generic Chat Box:** Most personal AI agent demos wrap a single prompt in a flat SaaS sidebar. Users quickly lose interest because there is no physical metaphor, narrative progression, or tactile agency.
2. **Unsafe Credential Handling Inside Agent Sandboxes:** Giving an autonomous agent VM raw third-party API keys (`OPENAI_API_KEY`, `OPENROUTER_API_KEY`) exposes credentials to prompt injection, log leaks, or sandbox compromise.
3. **Uncontrolled LLM Writes Corrupt Shared State:** Allowing an LLM to write directly to a database leads to hallucinated lore, schema corruption, or leaking one user's private memories into another user's session.

---

## The Solution

**The Department of Other Lives (D.O.O.L.)** pairs an atmospheric, game-first multiverse detective interface with a hardened two-tier Fly.io Sprite architecture:

- **Physical Book-First Interface:** Instead of a login form or blank chat window, players physically unlock a `CLASSIFIED` leather book, inspect forensic documents under a cursor-tracking UV blacklight, dive through dimensional portals, and turn dials on a brass vault door.
- **Zero-Key Fly.io Sprite Agent Runtime:** All LLM reasoning runs inside `dool-agent` on a hardware-isolated Fly.io Sprite calling OpenRouter exclusively through Fly.io's managed **Sprites Connector** gateway (`https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/v1/chat/completions`) — zero raw provider API keys ever touch the Sprite's disk or environment.
- **Strict Proposal-Validation World Engine:** The AI agent *only* returns Zod-validated JSON proposals; the Next.js World Engine verifies authentication, ownership isolation, and schema integrity before committing any mutation to PostgreSQL.

---

## Key Features

| Feature | Description | Implementation |
|---|---|---|
| **Evidence Book Opening & Folio 00** | Tactile centered leather `CLASSIFIED` book, draggable brass key with magnetic snap + unlock SFX, 3D cover rotation, email-based returning user lookup, 4-page Form 001-A, and steampunk timeline machine. | `src/components/opening/EvidenceBookScene.tsx`, `BookRegistrationForm.tsx`, `SubjectDossierReveal.tsx` |
| **Watson — Animated Owl Detective** | Original Retina Pixar-inspired Victorian owl detective perched on the `CLASSIFIED` book with 8 live moods, proactive contextual reactions, memory persistence, and calm single-channel studio neural TTS (`en-US-AvaMultilingualNeural`). | `src/components/watson/WatsonCompanion.tsx`, `src/components/art/PixarWatsonPortrait.tsx`, `src/lib/watson-voice.ts`, `src/app/api/watson/speak/route.ts` |
| **Other Lives Interrogations** | Five generated alternate versions of the player (`R02`, `R09`, `R12`, `R14`, `R18`) with live Trust/Pressure gauges, multi-turn natural human dialogue, **⚡ Present Evidence!** confrontations, and unlockable secrets awarding Brass Key Shards. | `src/components/department/OtherLivesView.tsx`, `src/app/api/characters/[id]/chat/route.ts` |
| **20-Reality Portal Wheel & Rift Scanner** | Giant glowing Brass Portal Wheel indexing all 20 canonical worlds (`R01`–`R20`), swirling portal archway camera dive, tabbed archival dossiers, and an interactive cursor-radar **Aetheric Rift Scanner** concealing 3 decodable rifts per world. | `src/components/department/RealitiesView.tsx`, `src/components/art/RealityVistaArt.tsx`, `src/app/api/realities/` |
| **UV Forensic Lab & Detective Cases** | Three interconnected cases (`CASE-001`–`003`) featuring a 5-step checklist, red-string corkboard linking, cursor-tracking **🔦 UV Blacklight** exhibit lab, playable **Crack the Contradiction** deduction puzzles, witness cross-examinations, and Multiverse Gazette verdicts. | `src/components/department/InvestigationsView.tsx`, `src/app/api/investigations/` |
| **Shared Global Incidents** | Persistent cross-player anomalies (`INC-001`–`003`) where multiple accounts submit corroborated evidence validated by the Sprite Continuity Checker — advancing shared progress while sanitizing all private PII. | `src/components/department/GlobalIncidentsView.tsx`, `src/app/api/global-incidents/` |
| **Interactive Brass Vault & R20 Finale** | Playable Victorian Brass Vault Door unlocked by 5 Brass Key Shards or the 3-dial Anomaly Cipher (`R08 • R12 • R19`), opening 5 full-page UV-reactive classified archive folders (including personalized **Form 000-Z**) and the 3-ending **Coordinate R20** finale. | `src/components/department/ClassifiedArchivesView.tsx`, `src/components/art/InteractiveVaultDoor.tsx` |

---

## How It Works

1. **Intake & World Seeding:** Unlocking the Evidence Book checks the player's email (`POST /api/auth/identify`). First-time players submit `FORM 001-A` (`POST /api/onboarding/register-subject`), triggering the Fly Sprite's `REGISTRAR` module to generate a tailored biography, personal timeline, and 5 distinct alternate lives saved atomically to PostgreSQL.
2. **Authenticated Session Isolation:** Sessions use cryptographically random tokens hashed via HMAC-SHA256 in `HttpOnly; SameSite=Lax; Secure` cookies (`src/lib/auth.ts`). Every private dossier, alternate self, and conversation enforces strict subject ownership on the server.
3. **Live Multi-Turn Sprite Inference:** When the player talks to Watson, an Alternate Self, or a Witness (or slams physical evidence on the table), the Next.js API loads the latest chronological messages + memories from PostgreSQL and calls `dool-agent` over an authenticated service header (`X-DOOL-Service-Token`).
4. **Connector Execution & Anti-Repeat Guard:** `dool-agent` builds a true multi-turn `messages[]` array, calls OpenRouter through the Fly Sprites Connector gateway (zero `Authorization` header — Fly injects org credentials upstream), validates the structured JSON response with Zod, checks for repetition against recent assistant turns, and returns the proposal.
5. **World Commit & Audio Render:** Next.js commits validated messages, trust deltas, discoveries, and case verdicts to PostgreSQL; Watson's replies stream calm MP3 audio via `/api/watson/speak` through a global single-channel audio lock (`watsonVoice`) that prevents voice overlap across tabs.

---

## System Architecture

```mermaid
flowchart LR
    Browser["Player Browser<br/>Next.js 15 App UI + Web Audio + UV Lab"]
    WebSprite["Fly.io Sprite: dool-web<br/>Next.js 15.5.29 World Engine<br/>(Railway Mirror Also Live)"]
    DB[("PostgreSQL (Prisma ORM)<br/>20 Models: Subjects, Realities,<br/>Cases, Conversations, Incidents")]
    AgentSprite["Fly.io Sprite: dool-agent<br/>Authenticated Agent Microservice<br/>(Zero Raw API Keys)"]
    Connector["Fly.io Sprites Connector<br/>OpenRouter Gateway<br/>(Lo5g0N2i4X-tTjw-0F9Agg)"]
    LLMs["OpenRouter Model Cascade<br/>Nemotron Super VL / Ernie Flash /<br/>Nemotron Lightning / Gemma 4"]
    TTS["Microsoft Edge Neural TTS<br/>(en-US-AvaMultilingualNeural)"]

    Browser <-->|"HTTPS + HttpOnly Session Cookie"| WebSprite
    WebSprite <-->|"Prisma Client (20 Canonical Worlds + Private Subject Data)"| DB
    WebSprite <-->|"X-DOOL-Service-Token + Zod JSON Proposals"| AgentSprite
    AgentSprite <-->|"No Auth Header — Fly Sprite Request Signature"| Connector
    Connector <-->|"Managed Org Credentials"| LLMs
    WebSprite <-->|"Calm Voice MP3 Stream"| TTS
```

### Repository Structure

```text
├── prisma/
│   ├── schema.prisma              # 20 relational models (private + shared world state)
│   ├── seed.ts                    # Canonical seed: 20 realities, 19 links, 3 cases, 10 clues, 4 witnesses, 3 incidents
│   └── init.sql                   # Idempotent PostgreSQL DDL for zero-dependency container bootstrap
├── scripts/
│   ├── bootstrap-db.mjs           # Lightweight @prisma/client startup DDL bootstrapper
│   ├── dev-postgres.mjs           # Persistent local/Sprite PGlite PostgreSQL socket server (port 5433)
│   └── verify-e2e.mjs             # Automated 9-step 2-account E2E & HTTP 403 privacy test suite
├── services/sprite-agent/         # Standalone Fly.io Sprite Agent service (port 8080)
│   ├── src/server.ts              # HTTP router + X-DOOL-Service-Token auth + /health
│   ├── src/connector.ts           # Fly Sprites OpenRouter Connector auto-discovery + 16s budget cascade
│   ├── src/orchestrator.ts        # 6 agent modules (Registrar, Watson, Proactive, Character, Continuity)
│   ├── src/schemas.ts             # Strict Zod I/O schemas
│   └── setup-sprite.sh            # Fly.io Sprite provisioning helper
├── src/
│   ├── app/api/                   # 20 Next.js App Router API endpoints
│   ├── components/
│   │   ├── art/                   # Razor-sharp Retina vector art (Watson, Portraits, 20 Vistas, Vault Door)
│   │   ├── opening/               # Evidence Book, Form 001-A, Steampunk Machine, Dossier Reveal
│   │   ├── department/            # Shell, Office, My File, Other Lives, Realities, Investigations, Incidents, Archives
│   │   ├── watson/                # Persistent Watson companion & speech bubble
│   │   └── motion/                # SceneTransitionEngine (Portal Archway dive & reduced-motion support)
│   └── lib/                       # auth.ts, db.ts, sprite-client.ts, world-engine.ts, watson-voice.ts, audio.ts
├── Dockerfile                     # Multi-stage standalone Next.js production image (Railway/Fly)
├── docker-entrypoint.sh           # Runs bootstrap-db.mjs then starts standalone server.js
└── BUILD_LOG.md                   # Complete engineering verification & milestone log
```

---

## Technology Stack

| Layer | Technology | Role in D.O.O.L. |
|---|---|---|
| **Frontend** | Next.js `15.5.29` (App Router), React `19`, TypeScript `5.7`, Tailwind CSS `3.4`, Framer Motion `12.4`, Lucide Icons | Cinematic scene transitions, interactive UV/Rift/Vault game mechanics, responsive Victorian archival UI |
| **Visuals & Audio** | Custom Retina SVG Art Components, Three.js `0.173`, Web Audio API (`src/lib/audio.ts`) | Razor-sharp animated Watson & character portraits, 20 reality vistas, procedural unlock/gavel/portal SFX |
| **Voice Synthesis** | `msedge-tts` (`en-US-AvaMultilingualNeural`), optional ElevenLabs hook | Calm studio neural voice for Watson via single-channel `watsonVoice` controller |
| **Backend & Validation** | Next.js Route Handlers, Prisma ORM `6.3`, Zod `3.24` | Authoritative World Engine, strict JSON schema validation, 20 API routes |
| **Database** | PostgreSQL (`@electric-sql/pglite-socket` on Fly Sprite/local; Managed Postgres 18 on Railway) | Persistent storage for 20 relational models covering private dossiers and shared multiverse state |
| **AI Agent Runtime** | Fly.io Sprite (`dool-agent`, Node.js TypeScript service in `services/sprite-agent/`) | Hardware-isolated wake-on-request agent server hosting 6 specialized narrative/forensic modules |
| **AI Model Gateway** | Fly.io Sprites OpenRouter Connector (`Lo5g0N2i4X-tTjw-0F9Agg`) | Keyless authenticated LLM gateway running a fast multi-model cascade with anti-repeat retries |
| **Authentication** | Node `crypto.scryptSync` + HMAC-SHA256 `HttpOnly; SameSite=Lax; Secure` cookies | Password hashing, session management, and server-side HTTP 403 subject isolation |

---

## Integrations and Ecosystem

1. **Fly.io Sprites (`dool-agent` & `dool-web`):**
   - Both the AI agent microservice (`https://dool-agent-b64xe.sprites.app`, checkpoint `v13`) and primary web application (`https://dool-web-b64xe.sprites.app`, checkpoint `v3`) run as wake-on-request managed services inside the `opeyemi-moses` Fly.io organization.
2. **Fly.io Sprites OpenRouter Connector (`Lo5g0N2i4X-tTjw-0F9Agg`):**
   - Provisioned via Fly Sprites Connectors with least-privilege access policy (`{"name_prefix":"dool-"}`).
   - `services/sprite-agent/src/connector.ts` auto-discovers authorized connectors via `GET https://api.sprites.dev/v1/gateway/list` or uses `SPRITES_OPENROUTER_CONNECTION_ID`, sending zero `Authorization` headers so raw API keys never exist inside the Sprite.
3. **Railway (Managed PostgreSQL + Mirror Web Service):**
   - Independent production mirror (`https://dool-web-production.up.railway.app`) using Railway's private managed PostgreSQL 18 connected to the same live Fly.io Sprite `dool-agent`.
4. **Microsoft Edge Neural TTS (`msedge-tts`):**
   - Streams `audio/mpeg` (`en-US-AvaMultilingualNeural`) with custom calm prosody (`-6%` to `-9%` rate, `-2Hz` to `-3Hz` pitch) and in-memory caching (`src/app/api/watson/speak/route.ts`).

---

## Visual Walkthrough

<p align="center">
  <img src="public/art/office-hall.jpg" alt="The Department of Other Lives — Main Archival Hall" width="100%" />
  <br />
  <em>The Department of Other Lives Main Hall — Victorian archive backdrop framing the fixed carved-leather navigation, Watson perched on his Classified book, physical clipboards, and interactive Brass Key Shard mission tracker.</em>
</p>

<p align="center">
  <img src="public/art/reality-perfect.jpg" alt="Reality R09 — The Perfect Life" width="100%" />
  <br />
  <em>Reality R09 (The Perfect Life) — One of 20 explorable dimensional realities where players sweep the cursor-tracking Aetheric Rift Scanner to decode 3 hidden anomalies and recover Brass Key Shards.</em>
</p>

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** `20.18+` (or `22+` / `24+`) and **npm** `10+`
- Optional: **Fly.io Sprites CLI** (`~/.local/bin/sprite`) if deploying your own Sprite agent

### Installation

```bash
git clone https://github.com/OpeyemiMoses/department-of-other-lives.git
cd department-of-other-lives
npm install
npm --prefix services/sprite-agent install
```

### Environment Configuration

Copy `.env.example` to `.env` and fill in values as needed:

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection URL (defaults to local PGlite socket `127.0.0.1:5433`) |
| `SESSION_SECRET` | Yes | 32+ character HMAC secret for signing session tokens |
| `SPRITE_AGENT_URL` | Yes | URL of `services/sprite-agent` (`http://127.0.0.1:8080` locally, or `https://<sprite>.sprites.app`) |
| `SPRITE_SERVICE_TOKEN` | Yes | Shared internal bearer token sent in `X-DOOL-Service-Token` |
| `SPRITES_OPENROUTER_CONNECTION_ID` | Sprite only | Fly.io Sprites OpenRouter Connector ID (no raw API key required inside Sprite) |
| `SPRITES_OPENROUTER_MODEL` | Optional | Lead OpenRouter model (defaults to fast free cascade) |
| `WATSON_NEURAL_VOICE` | Optional | Edge Neural TTS voice (defaults to `en-US-AvaMultilingualNeural`) |

### Database Setup & Running Locally

Open three terminals (or run background processes):

```bash
# Terminal 1 — Start local persistent PostgreSQL socket (port 5433)
npm run db:local

# Terminal 2 — Push Prisma schema, seed 20 realities/cases/incidents, and start Sprite Agent (port 8080)
npx prisma generate && npm run db:push && npm run db:seed
npm run agent:dev

# Terminal 3 — Start Next.js app (port 3000)
npm run dev
```

Open **http://localhost:3000**.

### Production Build

```bash
npm run typecheck
npm run build
npm run start
```

---

## Live Deployment and Infrastructure

| Component | Host | Live URL / Identifier | Notes |
|---|---|---|---|
| **Primary Web App** | Fly.io Sprite (`opeyemi-moses`) | https://dool-web-b64xe.sprites.app | Managed HTTP service (`port 8080`), Next.js `15.5.29` standalone + persistent PGlite Postgres, checkpoint `v3` |
| **AI Agent Runtime** | Fly.io Sprite (`opeyemi-moses`) | https://dool-agent-b64xe.sprites.app | Managed HTTP service (`port 8080`), compiled TypeScript `dist/server.js`, checkpoint `v13` |
| **Model Connector** | Fly.io Sprites Connectors | `Lo5g0N2i4X-tTjw-0F9Agg` | Provisioned OpenRouter gateway with access policy `name_prefix: "dool-"` |
| **Backup Mirror + DB** | Railway (`department-of-other-lives`) | https://dool-web-production.up.railway.app | Dockerized Next.js + private Railway Managed PostgreSQL 18 (`auto-bootstrapped`) |

---

## Security and Trust

See [SECURITY.md](SECURITY.md) for our complete security policy and responsible disclosure instructions. Key implemented protections:

- **Zero Raw LLM API Keys in Sprite:** `dool-agent` never stores or sends an OpenRouter API key; Fly.io's Sprites gateway authenticates the calling Sprite and injects credentials upstream.
- **Authenticated Internal Sprite Boundary:** All `POST /v1/*` routes on `dool-agent` require `X-DOOL-Service-Token`; unauthorized calls receive `HTTP 401`.
- **Hard Subject Isolation (`HTTP 403`):** Every API route scopes reads/writes to the authenticated session's `subject.id`. Cross-account access to private alternate lives or character chats returns `HTTP 403 Forbidden` (verified by automated 2-account E2E tests).
- **Password & Session Security:** Passwords use per-user salted `crypto.scryptSync` with `crypto.timingSafeEqual`; sessions use HMAC-SHA256 hashed tokens in `HttpOnly; SameSite=Lax` cookies with automatic `Secure` enforcement on HTTPS (`x-forwarded-proto: https`).
- **Strict Input & AI Output Validation:** Every HTTP payload and every LLM response is validated through Zod schemas before touching PostgreSQL.

---

## Testing and Verification

| Check | Command / Target | Result |
|---|---|---|
| **Web App Typecheck** | `npm run typecheck` (`tsc --noEmit`) | Passed (0 errors) |
| **Sprite Agent Typecheck** | `npm --prefix services/sprite-agent run typecheck` | Passed (0 errors) |
| **Production Build** | `npm run build` (Next.js `15.5.29` + Prisma `6.19.3`) | Passed (`20/20` routes compiled) |
| **9-Step 2-Account E2E Suite** | `node scripts/verify-e2e.mjs` | **9/9 Passed** (including HTTP 403 isolation & shared `INC-002` convergence) |
| **Live Fly.io Sprite E2E** | `https://dool-web-b64xe.sprites.app` | Passed (`ROOT 200`, `health ok: true`, `20` realities, `REGISTER 201`, `usedConnector: true`, `R09 enter 200`, `audio/mpeg 200`) |
| **Live Railway Production E2E** | `https://dool-web-production.up.railway.app` | Passed (`health ok: true`, `20` realities, `REGISTER 201`, `usedConnector: true`, `R09 enter 200`, `audio/mpeg 200`) |

---

## Roadmap

### Completed
- Tactile Evidence Book opening with draggable brass key, 3D cover rotation, Folio 00 returning-user email recognition, Form 001-A, and Subject Dossier reveal.
- Live Fly.io Sprite agent (`dool-agent`) wired to Fly.io Sprites OpenRouter Connector (`Lo5g0N2i4X-tTjw-0F9Agg`) with fast multi-model cascade and anti-repetition guard.
- Animated Retina Pixar-style Watson companion with 8 moods and calm single-channel studio neural voice (`en-US-AvaMultilingualNeural`).
- All 20 canonical realities (`R01`–`R20`), Giant Brass Portal Wheel, Portal Archway camera dive, and interactive cursor-radar Rift Scanner.
- Other Lives & Witness interrogations with Trust/Pressure gauges and **⚡ Present Evidence!** confrontations.
- 3 interconnected cases with 5-step detective checklist, cursor-tracking **🔦 UV Blacklight Forensic Lab**, red-string linking, Contradiction Deduction Puzzles, and Multiverse Gazette rulings.
- Interactive Brass Vault Door (5 Key Shards or `R08 • R12 • R19` cipher), 5 full-page UV-reactive classified archive folders, and 3-ending Coordinate R20 finale.
- Live dual production deployments on Fly.io Sprites (`dool-web-b64xe.sprites.app`) and Railway (`dool-web-production.up.railway.app`).

### In Progress
- Recording the short demo video walkthrough for the Fly.io Hacksgiving submission.

### Planned
- Real-time Server-Sent Events (SSE) live ticker for cross-player Global Incident alerts.
- Optional custom ElevenLabs voice cloning support (`ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID` hooks are already wired in `/api/watson/speak`).
- Additional Fly.io Sprites Partner Connector integrations (such as Pinecone semantic memory search across cross-session investigations).

---

## Limitations and Known Issues

- **Free-tier upstream rate variance:** The default `$0`-cost OpenRouter free model cascade can occasionally experience upstream provider throttling; the Sprite handles this gracefully via automatic multi-model failover within a 16-second budget and a context-aware fallback.
- **Brass Key Shard & R20 Epilogue client cache:** Collected Brass Key Shards and the R20 ending selection currently persist in browser `localStorage` alongside PostgreSQL discoveries and case verdicts; moving Shard/Vault state into a dedicated Prisma column is planned next.
- **Automated headless Chrome verification:** Local Chrome DevTools MCP verification was blocked by a local Node `v20.18.0` engine check (`>=20.19.0`), so end-to-end verification was executed via live HTTP/cookie E2E scripts (`scripts/verify-e2e.mjs`) and direct manual browser testing.

---

## API and Developer Documentation

### Next.js Application API (`src/app/api/`)

| Method & Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/health` | Public | Verifies PostgreSQL connectivity, 20 seeded realities, and Fly Sprite + Connector reachability |
| `POST /api/auth/identify` | Public | Checks whether an email already holds a Subject File (Folio 00 lookup) |
| `POST /api/auth/login` / `logout` | Public | Authenticates returning subjects / clears `HttpOnly` session cookie |
| `GET /api/auth/me` | Cookie | Returns active subject profile, stats, world clock, and Sprite status |
| `POST /api/onboarding/register-subject` | Public | Processes Form 001-A, invokes Sprite `REGISTRAR`, persists Subject + 5 Alternate Lives |
| `GET /api/subject` | Cookie | Returns full private Subject Dossier, timeline, discoveries, rulings, and Watson trust |
| `GET /api/alternate-lives` | Cookie | Returns the authenticated subject's 5 isolated Alternate Lives |
| `GET/POST /api/watson` | Cookie | Loads Watson's history or sends a dialogue turn to `dool-agent` |
| `POST /api/watson/proactive` | Cookie | Triggers cooldown-guarded contextual Watson reactions to world events |
| `POST /api/watson/speak` | Cookie | Synthesizes calm `audio/mpeg` speech via `en-US-AvaMultilingualNeural` |
| `GET/POST /api/characters/[id]/chat` | Cookie | Multi-turn interrogation & `presentedEvidence` confrontation (enforces HTTP 403 isolation) |
| `GET /api/realities` | Cookie | Lists all 20 canonical realities with access status, anomalies, and connections |
| `POST /api/realities/[code]/enter` | Cookie | Records portal transit and persists decoded Rift Scanner discoveries |
| `GET /api/investigations` | Cookie | Loads Cases `001`–`003`, evidence exhibits, witnesses, and subject progress |
| `POST /api/investigations/[code]/evidence` | Cookie | Logs examined evidence and pins red-string corkboard connections |
| `POST /api/investigations/[code]/decide` | Cookie | Commits a permanent branching case verdict and world impact tag |
| `GET /api/global-incidents` | Cookie | Loads shared multiverse incidents (`INC-001`–`003`) and sanitized filings |
| `POST /api/global-incidents/[code]/contribute` | Cookie | Validates a field observation via Sprite `CONTINUITY_CHECKER` and advances shared progress |
| `GET/PATCH /api/notifications` | Cookie | Reads and marks departmental dispatches as read |
| `POST /api/world/tick` | Cookie | Advances event-driven world clock progression for returning players |

### Fly.io Sprite Agent API (`services/sprite-agent/`)

All `POST` routes require header `X-DOOL-Service-Token`:
- `GET /health` — Public runtime & connector diagnostics
- `POST /v1/registrar/generate-subject` — Personalized dossier + 5 alternate lives generator
- `POST /v1/watson/respond` — Multi-turn Watson detective orchestrator
- `POST /v1/watson/proactive` — Event-driven contextual Watson reaction
- `POST /v1/character/respond` — Multi-turn Alternate Self & Witness interrogation engine (supports `presentedEvidence`)
- `POST /v1/continuity/validate-contribution` — Shared-world continuity checker & PII sanitizer

---

## Contributing

Contributions, bug reports, and new reality/case proposals are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before opening an issue or pull request.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for full details.  
Copyright © 2026 Opeyemi Moses.

---

## Contact and Community

- **Live App (Fly.io Sprite):** https://dool-web-b64xe.sprites.app
- **Mirror App (Railway):** https://dool-web-production.up.railway.app
- **GitHub Repository:** https://github.com/OpeyemiMoses/department-of-other-lives
- **Author:** [Opeyemi Moses (@OpeyemiMoses)](https://github.com/OpeyemiMoses)
- **Built for:** [Fly.io Hacksgiving 2026](https://fly.io/hacksgiving/)
