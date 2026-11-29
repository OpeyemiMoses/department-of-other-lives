<p align="center">
  <img src="public/art/opening-desk.jpg" alt="The Department of Other Lives: Classified Evidence Book Desk" width="100%" />
</p>

# The Department of Other Lives (D.O.O.L.)

> **Every life you could have lived has a file. Some of them would like a word with you.**

[![Live on Fly.io Sprites](https://img.shields.io/badge/Live%20App-Fly.io%20Sprites-7C3AED)](https://dool-web-b64xe.sprites.app)
[![Sprite Agent](https://img.shields.io/badge/Agent%20Runtime-dool--agent%20Sprite-10B981)](https://dool-agent-b64xe.sprites.app/health)
[![Railway Mirror](https://img.shields.io/badge/Mirror-Railway%20%2B%20Postgres-0B0D0E)](https://dool-web-production.up.railway.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B)](LICENSE)

**The Department of Other Lives (D.O.O.L.)** is a persistent, strange multiverse mystery and interactive AI agent world built for **Fly.io Hacksgiving 2026**. Unlock a leather-bound `CLASSIFIED` Evidence Book on an observatory desk, file your real-world turning point, and step onto an engraved detective Murder Board where every pinned folder opens a different wing of a reality that does not behave cleanly.

Inside, you share a dining table with alternate versions of yourself (including opposite-gender selves, animals, objects, and custom realities you invent on the spot), steal their lives or erase them permanently, leave physical forensic files on a live Fly.io Sprite Linux disk, step into another self's body while AI plays your original self across the table, stand trial before an Internal Affairs Tribunal, and unlock forbidden proto-reality `R00: The Unwritten Draft`.

- **Primary Live App (Fly.io Sprite):** https://dool-web-b64xe.sprites.app
- **Live Agent Sprite Health (`dool-agent`):** https://dool-agent-b64xe.sprites.app/health
- **Mirror Deployment (Railway + Managed Postgres):** https://dool-web-production.up.railway.app
- **Source Repository:** https://github.com/OpeyemiMoses/department-of-other-lives

---

## Inside the Department

### 1. The Evidence Book & Engraved Murder Board
- **Physical Book Opening (`/`):** Drag the brass key onto the lock clasp of the `CLASSIFIED` book (or click **Unlock the File**). Returning emails log directly back into their saved dossier; new emails complete **Form 001-A** to generate a unique Subject Code, biography, and 5 personalized alternate lives in PostgreSQL.
- **Full-Screen Murder Board Hub:** After opening the book, the entire screen becomes an engraved mahogany and cork detective board with measured crimson SVG strings tying all 8 wings directly to the center **Office**. Clicking any pinned file enters that room cleanly with a **Go Back to Board** bar.
- **Haunted Self-Editing Board:** As your actions destabilize timelines, the board mutates behind your back: pinning a crimson `SUSPECT: YOU` / `WARRANT: ARREST ON SIGHT` card under `OFFICE`, tearing off an `EMPTY CHAIRS: X DECEASED` strip for eliminated selves, and taping dismissible sticky notes from Uncle Barnaby, Internal Affairs, or your displaced `R01` body onto the cork.

### 2. Thanksgiving Dinner Table, Body-Swap Piloting & Seances
- **Multi-Agent Dining Room:** Seat your living alternate selves alongside uninvited **Uncle Barnaby (`U-99`)**. Everyone replies directly to what you just said through the lens of their strange reality, or leans in for strict 1-on-1 private whispers under the table.
- **Pull From 20 Realities + Invent Any Reality:** Pull radically strange versions of yourself straight to dinner: **Opposite-Gender You (`R04`)**, **Grand Prix Racehorse You (`R05`)**, **Tuxedo Cat You (`R06`)**, **Crow You (`R13`)**, **Octopus You (`R15`)**, **Three Raccoons in Your Coat (`R17`)**, **Grandfather Clock You (`R19`)**, **94-Year-Old You (`R20`)**, or describe any custom premise you imagine (for example, a haunted vending machine or a medieval dentist) and summon them live.
- **Step Into Their Body (Body-Swap Mode):** Click **Step Into [Name]'s Body** in **Other Lives** or **Pilot** beside any living guest at dinner. You speak as them while an AI-controlled **Original You (`R01`)** pulls up a chair across the table to judge you. Return cleanly to `R01` anytime from the top bar.
- **Table Actions & Seances:** Carve the turkey, bow heads for Grace (triggering a hidden two-guest body swap), look under the table, accuse a fake, trigger wildcard chaos, type literally any free-form action (`Do Anything`), or **Hold a Seance** around an eliminated self's empty chair.

### 3. Reality Crimes, Identity Contamination & Internal Affairs Tribunal
- **Steal a Life or Eliminate a Self:** Permanently usurp or eliminate any alternate version of yourself from **Other Lives** or **Cover-Up & Rifts**, or invent any custom timeline paradox. Eliminated selves are permanently marked `DECEASED`, vanish from the living dinner table, leave an empty chair, and automatically write a real `<reality>_last_will.txt` file onto the Fly.io Sprite disk.
- **Cover-Up & Lie Low:** Every timeline crime leaves forensic clues and raises **Internal Affairs Suspicion Heat**. Bury clues, tamper with Sprite logs, frame Uncle Barnaby or a surviving alternate self, invent your own scheme, or **Lie Low** to bleed off heat.
- **Identity Contamination in My File:** Stealing other timelines physically mutates your **My File** dossier, crossing out your original `R01` origin in red ink and injecting inherited traits until you choose to **Re-Anchor in R01** or **Abandon R01 Forever**.
- **Playable Internal Affairs Tribunal:** Stand trial before the deadpan Department Arbiter while your surviving alternate selves (including animals and custom realities) take the witness stand. Testify freely, blackmail a witness, blame Barnaby, bribe the Arbiter, escape through a rift, or deliver a custom defense. Every hearing writes `tribunal_transcript.txt` to Sprite disk and permanently stamps a verdict onto **My File**.

### 4. Uncle Barnaby's Contraband Locker & Reality `R00`
Tucked at the bottom of the Murder Board and inside the Gathering Room sits **Uncle Barnaby's Contraband Locker**, offering three persistent Sprite-disk items:
- **Used Alibi from 1998:** Drops Heat by 40%, clears any active warrant, writes `alibi_1998_forged.txt` on Sprite disk, and injects a forged 1998 bronze goat auction into your **My File** timeline.
- **Jar of Borrowed Luck:** Guarantees your next Cover-Up move succeeds 100% without backfiring.
- **Unlisted Key to Reality `R00`:** Unlocks an interactive sandbox inside **Reality `R00: The Unwritten Draft`**, the half-sketched proto-reality D.O.O.L. tried to delete before `R01` existed (logged to `reality_r00_draft.txt`).

### 5. Haunted Fly.io Sprite Disk, Ghost Voicemails & Detective Cases
- **Backroom Files (Real Linux Disk):** Inspect real text files stored inside `dool-agent` at `/home/sprite/annex-memory/<subjectCode>/`. Snooping on private notes (`watson_private_notes.txt`, `unsent_draft_r02.txt`) updates real access logs so characters confront you later, and notes you plant on disk are read by the table.
- **Voicemails & 3 AM Ghost Intercepts:** Play late-night telephone recordings from Uncle Barnaby and your living selves, or tune into static-laced **3 AM Ghost Intercepts** from alternate selves you eliminated.
- **Personal & Archival Cases (`CASE-001` to `CASE-006`):** Examine exhibits under a cursor-tracking UV blacklight, connect clues with red string, cross-examine witnesses, and solve surreal personal cases including **CASE-004: The Murder of [Your Name]**, **CASE-005: The Impostor Wearing Your Life**, and **CASE-006: The Thanksgiving That Happened Six Times**.
- **20-Reality Portal Wheel & Brass Vault (`R19` to `R20`):** Dive through the 20-reality portal wheel, scan hidden dimensional rifts with a hot/cold cursor radar, collect 5 Brass Key Shards (or dial `R08`, `R12`, `R19`), and unseal the Annex R19 Vault.
- **Live Cross-Subject Multiverse Chaos Wire:** Every reality crime and Tribunal verdict broadcasts an anonymized bulletin (zero personal player names) into the **Global Incidents** shared wire alongside corroborated multiverse anomalies (`INC-001` to `INC-003`).
- **Watson Companion:** A circular owl detective perched at the bottom-left corner who remembers your actions, reacts bluntly when you commit timeline crimes, and keeps neural voice playback off by default (toggleable anytime in Settings or his bubble).

---

## Quick Walkthrough (3 Minutes)

1. Open https://dool-web-b64xe.sprites.app (no approval required; any email creates an isolated Subject File).
2. Unlock the `CLASSIFIED` Evidence Book, enter your email and turning point on Form 001-A, and arrive on the **Murder Board**.
3. Open **Dinner Table** to talk with your alternate selves and Uncle Barnaby, then visit **Pull From 20 Realities** to pull a Horse (`R05`), Opposite-Gender (`R04`), or custom reality to the table.
4. Click **Pilot** on a living guest (or **Step Into Their Body** in **Other Lives**) and speak at dinner while AI-controlled **Original You (`R01`)** argues with you across the table.
5. Open **Cover-Up & Rifts** to steal a life or eliminate a rival self, check the mutated **Murder Board** and **My File**, listen to their **3 AM Ghost Voicemail**, hold a **Table Seance**, stand trial in the **Internal Affairs Tribunal**, and visit **Barnaby's Locker** to unlock **Reality `R00`**.
6. Open **Backroom Files** to inspect the real Linux files (`r02_last_will.txt`, `tribunal_transcript.txt`, `alibi_1998_forged.txt`, `reality_r00_draft.txt`) written on `dool-agent`.

---

## Live Verification

Verify Fly.io Sprite execution and full end-to-end health directly from any terminal:

```bash
# 1. Verify the AI Agent Sprite runtime, 16 active modules, and Fly Sprites Connector
curl -4 -s https://dool-agent-b64xe.sprites.app/health | jq

# 2. Verify full web health (PostgreSQL + 20 seeded realities + live Fly Sprite)
curl -4 -s https://dool-web-b64xe.sprites.app/api/health | jq
```

Expected fields confirm:
- `"runtime": "fly-sprite"`
- `"connectorConfigured": true`
- `"canonicalRealitiesSeeded": 20`
- 16 active Sprite agent modules (`DIRECTOR`, `ARCHIVIST`, `INVESTIGATOR`, `CHARACTER_ENGINE`, `REGISTRAR`, `CONTINUITY_CHECKER`, `HAUNTED_SPRITE_DISK`, `CONVERGENCE_TABLE`, `PULL_REALITY_SELF`, `TIMELINE_SPLICER`, `VOICEMAIL_INTERCEPT`, `REALITY_CRIME_ENGINE`, `COVER_UP_ENGINE`, `TRIBUNAL_ENGINE`, `CONTRABAND_ENGINE`, `IDENTITY_ENGINE`)

> **Cold wake note:** Because Fly.io Sprites scale to zero when idle, the first request after inactivity may take 2 to 4 seconds to wake cleanly; subsequent requests respond immediately.

---

## System Architecture

```mermaid
flowchart LR
    Browser["Player Browser<br/>Next.js 15 UI + Murder Board + Web Audio"]
    WebSprite["Fly.io Sprite: dool-web<br/>Next.js 15.5.29 World Engine<br/>(Railway Mirror Also Live)"]
    DB[("PostgreSQL (Prisma ORM)<br/>20 Models: Subjects, Realities,<br/>Cases, Conversations, Chaos Wire")]
    AgentSprite["Fly.io Sprite: dool-agent<br/>16-Module Agent Microservice +<br/>Persistent Linux Annex Disk"]
    Connector["Fly.io Sprites Connector<br/>OpenRouter Gateway +<br/>Resilient Fallback Cascade"]
    TTS["Microsoft Edge Neural TTS<br/>(Optional Voice Synthesis)"]

    Browser <-->|"HTTPS + HttpOnly Session Cookie"| WebSprite
    WebSprite <-->|"Prisma Client (Private Isolation + Shared Wire)"| DB
    WebSprite <-->|"X-DOOL-Service-Token + Zod JSON Proposals"| AgentSprite
    AgentSprite <-->|"Authenticated Gateway"| Connector
    WebSprite <-->|"On-Demand MP3 Stream"| TTS
```

### Repository Structure

```text
├── prisma/
│   ├── schema.prisma              # 20 relational models (private dossiers + shared chaos wire)
│   ├── seed.ts                    # Canonical seed: 20 realities, links, 6 cases, clues, witnesses, incidents
│   └── init.sql                   # Idempotent PostgreSQL DDL for container bootstrap
├── scripts/
│   ├── bootstrap-db.mjs           # Lightweight @prisma/client startup DDL bootstrapper
│   ├── dev-postgres.mjs           # Persistent local/Sprite PGlite PostgreSQL socket server (port 5433)
│   └── verify-e2e.mjs             # Automated 2-account E2E & HTTP 403 privacy test suite
├── services/sprite-agent/         # Standalone Fly.io Sprite Agent service (port 8080)
│   ├── src/server.ts              # Authenticated HTTP router + /health diagnostics
│   ├── src/connector.ts           # Fly Sprites OpenRouter Connector + fast failover cascade
│   ├── src/disk-memory.ts         # Persistent Linux disk memory, ghost files, manhunt & R00 state
│   ├── src/orchestrator.ts        # 16 specialized AI modules + strict JSON recovery & dash sanitizer
│   ├── src/schemas.ts             # Strict Zod I/O schemas
│   └── setup-sprite.sh            # Fly.io Sprite provisioning helper
├── src/
│   ├── app/api/                   # Next.js App Router API endpoints (auth, dinner, manhunt, disk, cases)
│   ├── components/
│   │   ├── art/                   # Custom vector portraits, 20 reality vistas, interactive Brass Vault
│   │   ├── opening/               # Evidence Book, Form 001-A, Dossier Reveal
│   │   ├── department/            # Murder Board Shell, Office, My File, Other Lives, Anomaly Lab, Cases, Global Wire
│   │   ├── weird/                 # Fourth-wall Reality Bleed & mandatory department forms
│   │   ├── watson/                # Circular Watson detective companion
│   │   └── motion/                # Scene transitions & reduced-motion support
│   └── lib/                       # auth.ts, db.ts, sprite-client.ts, manhunt-types.ts, watson-voice.ts, audio.ts
├── Dockerfile                     # Multi-stage standalone Next.js production image
└── docker-entrypoint.sh           # Runs bootstrap-db.mjs then starts standalone server.js
```

---

## Technology Stack

| Layer | Technology | Role |
|---|---|---|
| **Frontend** | Next.js `15.5.29` (App Router), React `19`, TypeScript `5.7`, Tailwind CSS `3.4`, Framer Motion `12.4`, Lucide Icons | Engraved Murder Board UI, interactive UV/Rift/Vault mechanics, Dinner Table & Tribunal |
| **Visuals & Audio** | Custom SVG Art Components, Three.js `0.173`, Web Audio API (`src/lib/audio.ts`) | Portraits, 20 reality vistas, vintage telephone filter, procedural SFX |
| **Voice Synthesis** | `msedge-tts` (`en-US-AvaMultilingualNeural`), optional ElevenLabs hook | Optional neural TTS for Watson (off by default) and late-night voicemails |
| **Backend & Validation** | Next.js Route Handlers, Prisma ORM `6.19`, Zod `3.24` | Authoritative World Engine, ownership checks, strict schema validation |
| **Database** | PostgreSQL (`@electric-sql/pglite-socket` on Fly Sprite/local; Managed Postgres 18 on Railway) | Persistent storage across 20 relational models |
| **AI Agent Runtime** | Fly.io Sprite (`dool-agent`, Node.js TypeScript service in `services/sprite-agent/`) | Isolated wake-on-request runtime hosting 16 agent modules and persistent Linux disk files |
| **Authentication** | Node `crypto.scryptSync` + HMAC-SHA256 `HttpOnly; SameSite=Lax; Secure` cookies | Password hashing, session management, and server-side HTTP 403 subject isolation |

---

## Local Development

### Prerequisites
- **Node.js** `20.18+` (or `22+` / `24+`) and **npm** `10+`
- Optional: **Fly.io Sprites CLI** (`~/.local/bin/sprite`) if deploying your own Sprite

### Installation

```bash
git clone https://github.com/OpeyemiMoses/department-of-other-lives.git
cd department-of-other-lives
npm install
npm --prefix services/sprite-agent install
cp .env.example .env
```

### Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection URL (defaults to local PGlite socket `127.0.0.1:5433`) |
| `SESSION_SECRET` | Yes | 32+ character HMAC secret for signing session tokens |
| `SPRITE_AGENT_URL` | Yes | URL of `services/sprite-agent` (`http://127.0.0.1:8080` locally, or `https://<sprite>.sprites.app`) |
| `SPRITE_SERVICE_TOKEN` | Yes | Shared internal bearer token sent in `X-DOOL-Service-Token` |
| `SPRITES_OPENROUTER_CONNECTION_ID` | Sprite only | Fly.io Sprites OpenRouter Connector ID |
| `SPRITES_OPENROUTER_MODEL` | Optional | Lead OpenRouter model |
| `WATSON_NEURAL_VOICE` | Optional | Edge Neural TTS voice (defaults to `en-US-AvaMultilingualNeural`) |

### Run Locally

```bash
# Terminal 1: Start local persistent PostgreSQL socket (port 5433)
npm run db:local

# Terminal 2: Push Prisma schema, seed canonical world, and start Sprite Agent (port 8080)
npx prisma generate && npm run db:push && npm run db:seed
npm run agent:dev

# Terminal 3: Start Next.js app (port 3000)
npm run dev
```

Open **http://localhost:3000**.

---

## Live Infrastructure

| Component | Host | Live URL / Identifier | Notes |
|---|---|---|---|
| **Primary Web App** | Fly.io Sprite (`opeyemi-moses`) | https://dool-web-b64xe.sprites.app | Managed HTTP service (`port 8080`), Next.js `15.5.29` + persistent PGlite Postgres |
| **AI Agent Runtime** | Fly.io Sprite (`opeyemi-moses`) | https://dool-agent-b64xe.sprites.app | Managed HTTP service (`port 8080`), compiled `dist/server.js` + `/home/sprite/annex-memory` |
| **Model Connector** | Fly.io Sprites Connectors | `openrouter` (`<connection_id>`) | Provisioned OpenRouter gateway with access policy `name_prefix: "dool-"` |
| **Mirror + Managed DB** | Railway (`department-of-other-lives`) | https://dool-web-production.up.railway.app | Dockerized Next.js + private Railway Managed PostgreSQL 18 |

---

## Security and Isolation

See [SECURITY.md](SECURITY.md) for the complete security policy.
- **Authenticated Internal Sprite Boundary:** All `POST /v1/*` routes on `dool-agent` require `X-DOOL-Service-Token`; unauthorized calls return `HTTP 401`.
- **Hard Subject Isolation (`HTTP 403`):** Private dossiers, alternate lives, conversations, and Sprite disk folders are strictly scoped to the authenticated session's subject. Cross-account access returns `HTTP 403 Forbidden`.
- **Anonymized Shared Wire:** Global Incidents and the live Multiverse Chaos Wire strip personal player names before publishing shared events.
- **Strict Proposal Validation:** Every HTTP payload and AI output passes through Zod validation before touching PostgreSQL or disk state.

---

## Contributing & License

Contributions, bug reports, and new reality ideas are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

Licensed under the **MIT License** ([LICENSE](LICENSE)). Copyright © 2026 Opeyemi Moses.

- **Author:** [Opeyemi Moses (@OpeyemiMoses)](https://github.com/OpeyemiMoses)
- **Built for:** [Fly.io Hacksgiving 2026](https://fly.io/hacksgiving/)
