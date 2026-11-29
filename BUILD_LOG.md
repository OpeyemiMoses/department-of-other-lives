# THE DEPARTMENT OF OTHER LIVES (D.O.O.L.) — BUILD LOG

**Hackathon:** Fly.io Hacksgiving (`fly.io/hacksgiving`)  
**Workspace:** `/Users/user/.gemini/antigravity/scratch/dool`  
**Last Updated:** 2026-11-28

---

## Architecture Summary

- **Web App & World Engine:** Next.js 15 App Router, TypeScript, Tailwind CSS, Framer Motion, Three.js, Zod, Prisma ORM (`prisma/schema.prisma`, 20 models).
- **Canonical Shared-World Database:** PostgreSQL (running locally via `@electric-sql/pglite-socket` persisted at `.postgres-data/` on port `5433`; switches directly to Fly Managed Postgres or Neon via `DATABASE_URL`).
- **Agent Runtime:** Dedicated authenticated service (`services/sprite-agent`, port `8080`) deployed live on Fly.io Sprite (`dool-agent`, checkpoint `v3`), routing OpenRouter calls exclusively through the Fly Sprites Connector (`https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/v1/chat/completions`) with zero raw API keys stored inside the Sprite.
- **Authority Model:** AI proposes (Zod-validated JSON) → App validates (ownership + Zod) → World Engine commits (PostgreSQL transaction) → UI renders.

---

## Milestones

- [x] **P0 — Opening Experience & Foundation:**
  - Dark antique desk scene with warm overhead lamp illumination and floating dust motes (`EvidenceBookScene.tsx`).
  - Tactile physical `CLASSIFIED` leather Evidence Book with brass clasp, layered paper edges, D.O.O.L. meridian insignia, and separate draggable antique brass key (mouse + touch pointer drag with magnetic snapping, lock illumination, key rotation, procedural Web Audio unlock SFX, tap/keyboard fallback).
  - Visible 3D leather cover rotation around spine + smooth camera dive into physical pages.
  - 4-page physical `FORM 001-A` Subject Registration with 3D page turns, skippable optional pages, ink focus lines, signature, private ledger seal, and document-processing sequence (`BookRegistrationForm.tsx`).
  - Classified Subject Dossier Reveal with animated red `CONFIDENTIAL` stamp, archival portrait, 5 cross-referenced alternate lives, and camera pull-out into the Department (`SubjectDossierReveal.tsx`).
- [x] **P1 — Main Office & 3D Watson:**
  - Original Three.js WebGL 3D animated owl detective (`WatsonCanvas3D.tsx`) with large amber eyes, gaze tracking, blinking, 8 facial expressions, round brass spectacles, detective trench coat & tie, tiny notebook, articulated flapping wings, perched on a physical 3D `CLASSIFIED` book (with crisp SVG fallback).
  - Staged fly-in + landing entrance with owl flutter SFX, persistent companion dock across all views, reusable typewriter speech bubble with suggested replies, voice playback toggle, history drawer, and event-driven proactive reactions with cooldowns (`WatsonCompanion.tsx`).
  - Archival filing-cabinet navigation shell (`DepartmentShell.tsx`) + atmospheric Main Office (`OfficeView.tsx`).
- [x] **P2 — The Multiverse:**
  - All 20 canonical realities (`R01`–`R20`) seeded into PostgreSQL (`prisma/seed.ts`) with distinct visual atmospheres, rules, histories, connections, access restrictions, cinematic portal-travel transitions, and in-reality anomaly scanning (`RealitiesView.tsx`).
  - Five generated alternate lives per subject with procedural archival portraits, statuses (`ACTIVE`, `MISSING`, `UNREACHABLE`, `CLASSIFIED`), zoom-into-character transitions, and persisted conversations (`OtherLivesView.tsx`).
- [x] **P3 — Investigations:**
  - Three interconnected cases (`CASE-001` The Man Who Didn't Die, `CASE-002` The Missing Version, `CASE-003` The File That Arrived Before You).
  - Visual evidence board with interactive red-string thread pinning, zoomable/tiltable forensic inspection lamp modal, live witness interviews (Clara Osei, Julian Sterling, Vesper Marlowe, The Lighthouse Keeper), and persisted branching verdicts (`InvestigationsView.tsx`).
- [x] **P4 — Shared Universe & Privacy Isolation:**
  - Shared-world Global Incidents (`INC-001`–`003`) validated through the Sprite Continuity Checker (`GlobalIncidentsView.tsx`).
  - Event-driven returning-player world progression (`POST /api/world/tick`) + Canonical World Clock.
  - Classified Archives vault (`ClassifiedArchivesView.tsx`).

---

## Tests & Verification Log

- [x] `services/sprite-agent`: `npm run typecheck` — **PASSED (0 errors)**
- [x] Root Next.js App: `npm run typecheck && npm run build` — **PASSED (0 errors, 18/18 routes built)**
- [x] Prisma PostgreSQL sync & seed: `npx prisma db push && npm run db:seed` — **PASSED (20 realities, 19 connections, 3 cases, 10 evidence items, 4 witnesses, 3 global incidents)**
- [x] **Resolved bug during verification:** Initial `next build` stalled on `next/font/google` font fetch timeout -> replaced with non-blocking `<link>` + fallback CSS variables so builds succeed reliably offline and in Docker.
- [x] **Resolved bug during verification:** Prisma + PGlite-socket threw `42P05 prepared statement "s1" already exists` -> appended `&pgbouncer=true&connection_limit=1` to local dev `DATABASE_URL`.
- [x] **9-Step E2E & 2-Account Isolation Suite (`node scripts/verify-e2e.mjs`) — 9/9 PASSED:**
  1. `/api/health` confirmed PostgreSQL connected, 20 realities seeded, Sprite Agent reachable.
  2. Account A (`DOOL-MA33-204`) registered via Form 001-A with 5 alternate lives.
  3. Watson dialogue replied (`nervous`) and persisted 5 conversation messages + memory.
  4. Reality `R08` portal transit & `ANOM-R08-A` anomaly logged.
  5. `CASE-001` evidence inspected, board thread pinned, and branching decision persisted.
  6. Independent Account B (`DOOL-DEFF-549`) registered cleanly.
  7. Privacy isolation enforced: Account B probing Account A's private alternate self returned **HTTP 403 Forbidden**; zero private PII leaked.
  8. Shared world verified: Account A (`R08`) and Account B (`R12`) both corroborated `INC-002`, advancing canonical progress to 70% visible to both without exposing private names/emails.
  9. Returning-player world progression tick succeeded cleanly.
- [x] **UX Refinement (2026-11-28 23:05):** Centered the Evidence Book dead-center on the antique desk, removed the box around the physical skeleton key so it rests directly on the wood surface beside the book (on desktop and mobile), and added **Folio 00 Email Registry Verification** (`POST /api/auth/identify`) right inside the open book so returning subjects are immediately recognized and restore full persisted progress while first-time users flow seamlessly into Form 001-A.
- [x] **Futuristic Celestial Game-World Overhaul & Watson Neural Voice (2026-11-28 23:32):**
  - Replaced left sidebar with a **Celestial / Zodiac Forecast Top Navigation HUD** (`DepartmentShell.tsx`) featuring rotating zodiac astrolabe geometry, live Meridian Forecast ticker (`WAXING MERIDIAN • R08 ☌ R12`), glowing constellation tabs (`☉ Bridge`, `⚶ Portals`, `♊ Other Lives`, `☤ Cases`, `♅ Convergence`, `☽ My File`, `♄ Vault R19`), and Explorer Rank telemetry.
  - Transformed all 20 canonical realities into **living, glowing, swirling circular Dimensional Portals** (`RealitiesView.tsx`) with zodiac sigils; clicking any portal launches a **camera-dive warp-tunnel transition** originating from that exact portal (`SceneTransitionEngine.tsx`) into an interactive futuristic reality chamber with anomaly scanner nodes and connected wormhole mini-portals.
  - Upgraded Watson's voice to studio neural TTS (`POST /api/watson/speak` using `en-US-AvaMultilingualNeural`, matching the warm, crisp, smooth American narrator tone of `/Users/user/Downloads/8604667881912748392.MP4`, with animated voice equalizer bars, replay control, and optional ElevenLabs cloned voice hook).
- [x] **Exact Design Sheet Rebuild (2026-11-29 00:13):** Rebuilt every screen to match the user's 4 uploaded Pixar-meets-Victorian design sheets using custom generated & cropped high-res artwork in `public/art/` (Opening Desk with peeking Watson + beveled `UNLOCK THE FILE`, Steampunk Brass Processing Machine, Subject Dossier Clipboard + Active Investigations Clipboard + 3 bottom parchment cards in Main Office, carved leather-and-brass navigation stack, Pixar Watson with all 8 live expression portraits, Giant Brass Multiverse Portal Wheel + 20-world parchment index + swirling portal archway camera dive + tabbed Reality Detail vista, Detective Corkboard with red strings + Witness Interviews, Global Incidents parchment timeline with Reality Bleed banner, Brass Vault Door + 5 metal drawers in Classified Archives, and fixed Other Lives optimistic live chat with unblocked bottom-left Watson dock).
- [x] **Resolved bug during verification (2026-11-29 00:17):** `src/lib/auth.ts` previously set `secure: process.env.NODE_ENV === "production"`, which caused `next start` over plain `http://localhost:3000` / `http://127.0.0.1:3000` (and Safari) to reject `dool_session` cookies and fail authenticated chats with HTTP 401 -> fixed to inspect `x-forwarded-proto === "https"` / `FLY_APP_NAME` / `FORCE_SECURE_COOKIE` so HTTPS production deployments enforce `Secure` while local HTTP works cleanly across all browsers.
- [x] **Resolved bug during verification (2026-11-29 00:19):** Next.js webpack bundling broke `ws` inside `msedge-tts` (`t.mask is not a function`, HTTP 502 on `/api/watson/speak`) -> added `serverExternalPackages: ["msedge-tts", "ws"]` to `next.config.ts` so Watson's studio neural voice (`en-US-AvaMultilingualNeural`) streams live `audio/mpeg` cleanly.
- [x] **Live LLM Speed/Quality, Zero-Blur Retina Art, & Active Gameplay Overhaul (2026-11-29 00:48):**
  - Diagnosed why `openrouter/free` fell back to a canned reply (free reasoning models burned token budgets in `reasoning` leaving empty `content`). Upgraded Fly Sprite (`dool-agent`, checkpoint `v7`) to a fast non-reasoning model cascade led by `nvidia/nemotron-3.5-lightning:free` (~850ms) -> `baidu/ernie-5.5-flash-preview:free` -> `nvidia/nemotron-3.5-super-vl:free` -> `google/gemma-4-31b-it:free` with resilient JSON normalization (`usedConnector: true` verified live on both normal dialogue and evidence confrontation).
  - Replaced all blurry `<250px` cropped thumbnails with razor-sharp Retina vector illustrations (`PixarWatsonPortrait.tsx`, `IllustratedPortrait.tsx`, `RealityVistaArt.tsx`, `PortalArchwayArt`, `RealityBleedBanner`, `InteractiveVaultDoor.tsx`), keeping only crisp `1376×768` HD scenes (`opening-desk.jpg`, `office-hall.jpg`, `reality-perfect.jpg`).
  - Added real playable game loops: **Live Trust/Pressure Gauge + "Present Evidence!" Confrontations** in Other Lives & Witness Interviews, **Interactive Aetheric Rift Scanner** (cursor hot/cold signal lock + 3 hidden rifts per reality across all 20 worlds), **Collectible Brass Key Shards (5/5 HUD + Toast rewards)**, and an **Interactive Victorian Brass Vault Door** with 5 shard locks + playable 3-dial Anomaly Cipher (`R08 • R12 • R19`) to unseal `R20`.
- [x] **Resolved 3 live UX bugs (2026-11-29 01:13):**
  1. **Calmer Watson Voice + Zero Overlap:** Added global single-channel `watsonVoice` controller ([watson-voice.ts](file:///Users/user/.gemini/antigravity/scratch/dool/src/lib/watson-voice.ts)) with `AbortController` + monotonic sequence guard so switching tabs or rapid reactions can never overlap audio; calmed `en-US-AvaMultilingualNeural` prosody to `-6%` to `-9%` rate and `-2Hz` to `-3Hz` pitch.
  2. **Natural Human Multi-Turn Dialogue & Anti-Repeat Guard (Sprite checkpoint `v10`):** Fixed why `nemotron-3.5-lightning:free` parroted prior turns verbatim (history was stuffed into a single `user` string + older `asc` DB slice). Upgraded Sprite (`nvidia/nemotron-3.5-super-vl:free` -> `baidu/ernie-5.5-flash-preview:free`) to true multi-turn JSON `messages[]`, `presence_penalty: 0.65`, natural human conversational prompt, live prose salvage, and automatic anti-duplication retry (`3/3` consecutive distinct `usedConnector: true` replies verified live).
  3. **Fixed Realities Portal Client-Side Crash:** Aligned [RealitiesView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/RealitiesView.tsx) to `/api/realities`'s real fields (`connectedRealities`, `knownAnomalies`, `description`, `effectiveAccess`, `atmosphereTheme`) with defensive array guards across all 20 realities and persisted Rift Scanner discoveries in `/api/realities/[code]/enter`.
- [x] **Fixed Sidebar, Full Vault Archive Exhibits & Full Detective Investigation Suite (2026-11-29 01:33):**
  - Pinned left Department sidebar fixed on desktop (`lg:fixed lg:inset-y-0 lg:left-0 lg:w-[248px]`) so it never moves while scrolling.
  - Turned every unlocked Vault Drawer in [ClassifiedArchivesView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/ClassifiedArchivesView.tsx) into a full-page interactive classified archive viewer with personalized **Form 000-Z**, **144 Hz Broadcast Transcript**, **Arthur Vance Dual Autopsy**, **Platform 12 Manifest**, **1989 R18 Pruning**, **1894 Founding Charter**, interactive **🔦 UV Blacklight toggle** revealing invisible Elena Kestrel & Watson ink, and a playable **Coordinate R20 Final Chamber** with 3 permanent multiverse endings.
  - Upgraded [InvestigationsView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/InvestigationsView.tsx) with a live **5-Step Detective Checklist**, cursor-tracking **🔦 UV Blacklight Forensic Lab** on every evidence exhibit, playable **Crack the Contradiction Deduction Puzzles** unlocking killer cross-examination questions, and a **D.O.O.L. Multiverse Gazette** verdict reveal.
- [x] **Book Cover Bleed-Through Fix & Interactive Settings Modal (2026-11-29 02:34):**
  - Fixed CSS 3D backface z-fighting in [EvidenceBookScene.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/opening/EvidenceBookScene.tsx) by mounting the interior Folio 00 page and mirrored `EX LIBRIS` inside-cover only while `isCoverOpen` is true and adding solid opaque cover backing + `WebkitBackfaceVisibility: "hidden"` + `translateZ(2px)`.
  - Built interactive [SettingsModal.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/ui/SettingsModal.tsx) wired to the Settings gear button on both the Opening Desk and Department Shell (live SFX toggle, Watson Neural Voice toggle, Cinematic Motion toggle, live `/api/health` Sprite/DB telemetry, and local Vault Shard reset).
- [x] **Surreal Dinner Actions, Personal Self-Cases (004–006) & Custom Reality Summoning (2026-11-29 04:24):**
  - Added 3 deeply weird personal detective cases built dynamically around the player's own name, city, and choices ([personal-cases.ts](file:///Users/user/.gemini/antigravity/scratch/dool/src/lib/personal-cases.ts) + [InvestigationsView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/InvestigationsView.tsx)): **CASE-004: The Murder of You**, **CASE-005: The Impostor Wearing Your Life**, and **CASE-006: The Thanksgiving That Happened Six Times** — with UV blacklight clues, deduction puzzles, live interrogation of your own alternate selves, and rulings written to both Postgres and the Fly.io Sprite disk.
  - Overhauled the Thanksgiving Dinner Table with 8 rotating non-repetitive Uncle Barnaby agendas (eliminating casserole/cliché repetition), **4 Surreal Table Actions** (**Carve the Turkey**, **Bow for Grace** secret two-guest **Body Swap**, **Look Under Table**, **Accuse a Fake**), and private **Whisper Under the Table** alliances.
  - Added **Grandfather Clock You (`clock`)**, **Three Raccoons in Your Coat (`raccoons`)**, **94-Year-Old You (`elder`)** museum portraits in [IllustratedPortrait.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/art/IllustratedPortrait.tsx) plus **Custom "Invent Any Reality" Free-Form Pull** (`POST /api/anomalies/pull-reality { customPrompt }`).
- [x] **Dinner Table Redesign & Pull From All 20 Realities (2026-11-29 03:35):**
  - Replaced neon colors, pulsing badges, emoji stickers, and pill clutter across [AnomalyLabView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/AnomalyLabView.tsx), [RealityBleedEngine.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/weird/RealityBleedEngine.tsx), [DepartmentShell.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/DepartmentShell.tsx), [OfficeView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/OfficeView.tsx), and [OtherLivesView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/OtherLivesView.tsx) with D.O.O.L.'s authentic warm mahogany, aged parchment, hairline brass, and generous whitespace.
  - Fixed **Thanksgiving Dinner Table** chat flow: displays the user's message immediately (`You · R01`), reveals guest replies sequentially one-by-one with natural speaking indicators, and rewrote dialogue around sharp Thanksgiving bragging, petty family chaos, and dry deadpan Uncle Barnaby.
  - Added **Pull From 20 Realities** (`POST /v1/pull-reality` + `/api/anomalies/pull-reality` + [reality-pull-catalog.ts](file:///Users/user/.gemini/antigravity/scratch/dool/src/lib/reality-pull-catalog.ts)) allowing players to pull opposite-gender, billionaire, Victorian, and non-human versions of themselves (**Horse**, **Tuxedo Cat**, **Crow**, **Octopus**) with custom museum portraits in [IllustratedPortrait.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/art/IllustratedPortrait.tsx) and seat them directly at Thanksgiving dinner.
  - Built Haunted Fly.io Sprite Linux Filesystem Engine ([disk-memory.ts](file:///Users/user/.gemini/antigravity/scratch/dool/services/sprite-agent/src/disk-memory.ts)) storing real persistent files under `/home/sprite/annex-memory/<subjectCode>/` with live Linux `inode`/`mode`/`atime` snoop traps, user-planted files, and Form 44-B ledger auto-injected into Watson, Character Chat, and Convergence Table prompts.
  - Added **The Convergence Table** + unprunable **Anomaly U-99 (Uncle Barnaby Vance)** multi-agent dinner argument engine (`/v1/convergence/round`), **Timeline Splice Chamber** spawning persistent split-personality **6th Chimera Selves (`R-ERR`)** in PostgreSQL (`/v1/splice/create` + `/api/anomalies/splice`), and **144 Hz Lo-Fi Intercepted Voicemails** with per-character neural voices + Web Audio telephone bandpass / tape flutter / live oscilloscope DSP ([voicemail-audio.ts](file:///Users/user/.gemini/antigravity/scratch/dool/src/lib/voicemail-audio.ts)).
  - Added **Fourth-Wall Reality Bleed Engine** ([RealityBleedEngine.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/weird/RealityBleedEngine.tsx)) with browser tab title hijacking, ghost typing toasts, sidebar UI gaslighting, mandatory wax-sealed **Form 44-B / 77-G / 144-U** audits, and 4.5s upside-down **Counter-Prune Retaliation** when threatening branch pruning.
  - Built unified 4-tab [AnomalyLabView.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/department/AnomalyLabView.tsx) + bespoke Retina SVG `"chimera"` & `"uncle-u99"` portraits in [IllustratedPortrait.tsx](file:///Users/user/.gemini/antigravity/scratch/dool/src/components/art/IllustratedPortrait.tsx).

---

## Deployment Status & Blockers

- **GitHub Public Repository:** **LIVE** at `https://github.com/OpeyemiMoses/department-of-other-lives`
- **Production Web App on Fly.io Sprite (`opeyemi-moses` org):** **LIVE** at `https://dool-web-b64xe.sprites.app` (wake-on-request Next.js 15.5.29 + persistent PostgreSQL auto-bootstrapped with 80 DDL statements + 20 canonical realities, checkpoint `v3`).
- **Mirror Web App & PostgreSQL (Railway):** **LIVE (`SUCCESS`)** at `https://dool-web-production.up.railway.app` (Project `department-of-other-lives` / `f561729e-b370-42fe-8751-51f03fb2bfa9`, `dool-web` deployment `f8176b2e-cd18-418b-9969-a9e4f20bb159` + managed Railway `Postgres`).
- **Fly.io Sprite (`opeyemi-moses` org):** **LIVE** at `https://dool-agent-b64xe.sprites.app` (`sprite-a3c12236-54ae-43fb-b77a-a3d0c889180b`), wake-on-request managed `dool-agent` service on port `8080`, checkpoint `v10` saved.
- **Fly.io Sprites Connector (`openrouter`):** **LIVE & AUTHORIZED** (`Lo5g0N2i4X-tTjw-0F9Agg`, managed `provisioned` connector with least-privilege access policy `name_prefix: "dool-"`). Zero raw API keys inside the Sprite; multi-model cascade (`nvidia/nemotron-3.5-super-vl:free` → `baidu/ernie-5.5-flash-preview:free` → `nvidia/nemotron-3.5-lightning:free`) verified live at \$0 cost.
