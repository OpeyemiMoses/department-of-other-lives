# Contributing to The Department of Other Lives (D.O.O.L.)

Thank you for your interest in contributing to **The Department of Other Lives (D.O.O.L.)**! Every contribution — bug fixes, new realities, forensic cases, UI polish, or documentation improvements — is appreciated.

Please review our [Code of Conduct](CODE_OF_CONDUCT.md) before participating.

---

## Development Setup

1. **Fork & clone** the repository:
   ```bash
   git clone https://github.com/OpeyemiMoses/department-of-other-lives.git
   cd department-of-other-lives
   ```
2. **Install dependencies** for both the Next.js app and the Fly.io Sprite Agent:
   ```bash
   npm install
   npm --prefix services/sprite-agent install
   ```
3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   > **Security Rule:** Never commit `.env`, `.postgres-data/`, or any raw third-party API keys. Inside Fly.io Sprites, all OpenRouter model requests MUST route through a Fly.io Sprites Connector (`https://api.sprites.dev/v1/gateway/openrouter/...`).
4. **Start local database, Sprite agent, and web server:**
   ```bash
   npm run db:local
   npx prisma generate && npm run db:push && npm run db:seed
   npm run agent:dev
   npm run dev
   ```

---

## Architectural Guardrails

When modifying gameplay, AI prompts, or backend routes, please preserve these core invariants:

1. **Server-Side Authority:** The Sprite agent (`services/sprite-agent/`) returns Zod-validated JSON proposals only. Database mutations happen exclusively inside Next.js API routes / `src/lib/world-engine.ts` after verifying authentication and schema validity.
2. **Strict Subject Privacy Isolation:** Private dossiers, alternate lives, and character conversations must always verify `subjectId === auth.subject.id` and return `HTTP 403` for unauthorized cross-account requests.
3. **Zero Overlapping Audio:** All Watson voice playback must route through the single-channel singleton in `src/lib/watson-voice.ts`.
4. **Retina-Crisp Visuals:** Avoid low-resolution cropped raster thumbnails; use high-resolution backgrounds or crisp SVG/Canvas components under `src/components/art/`.

---

## Branching & Pull Request Process

1. Create a descriptive feature or fix branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Make focused, well-scoped commits with clear messages.
3. Verify builds and typechecks pass cleanly before opening a PR:
   ```bash
   npm run typecheck
   npm --prefix services/sprite-agent run typecheck
   npm run build
   ```
4. If you changed auth, privacy, or world-state endpoints, run the 9-step multi-account E2E suite:
   ```bash
   node scripts/verify-e2e.mjs
   ```
5. Open a Pull Request using the repository PR template and clearly describe what changed and how you verified it.

---

## Reporting Issues

- For bugs, use the **Bug Report** issue template and include reproduction steps, browser/OS, and any console or `/api/health` output.
- For new mysteries, realities, or mechanics, use the **Feature Request** template.
- For security issues, please follow [SECURITY.md](SECURITY.md) instead of filing a public issue.
