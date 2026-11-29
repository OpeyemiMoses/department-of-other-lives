# Security Policy

## Supported Versions

Security updates and patches are actively maintained on the `main` branch and deployed to both live environments:

| Version / Environment | Supported |
|---|---|
| `main` (`https://dool-web-b64xe.sprites.app`) | Yes |
| `main` (`https://dool-web-production.up.railway.app`) | Yes |
| `services/sprite-agent` (`https://dool-agent-b64xe.sprites.app`) | Yes |

---

## Security Architecture Highlights

- **Zero Raw Third-Party API Keys in Fly.io Sprites:** `services/sprite-agent` communicates with OpenRouter exclusively through the Fly.io Sprites Connector gateway (`https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/v1/chat/completions`) with zero `Authorization` headers or stored provider keys inside the Sprite.
- **Authenticated Internal Agent Boundary:** All `POST /v1/*` routes on the Sprite Agent require the `X-DOOL-Service-Token` header and reject unauthenticated requests with `HTTP 401`.
- **Cross-Account Subject Isolation:** Private dossiers, generated alternate selves, and conversation histories enforce strict server-side ownership checks and return `HTTP 403 Forbidden` to other authenticated users.
- **Session & Password Hardening:** Passwords are hashed with per-user salted `crypto.scryptSync` and compared with `crypto.timingSafeEqual`. Session cookies are `HttpOnly`, `SameSite=Lax`, HMAC-SHA256 hashed in PostgreSQL, and marked `Secure` on HTTPS deployments.
- **Dependency Hygiene:** Production builds run patched Next.js `15.5.29` (remediating CVE-2025-66478 and related advisories).

---

## Reporting a Vulnerability

**Please do NOT open a public GitHub issue for security vulnerabilities.**

Instead, please report security issues privately using GitHub Security Advisories on this repository:

1. Go to the **Security** tab of `https://github.com/OpeyemiMoses/department-of-other-lives`.
2. Click **Report a vulnerability** to open a private advisory.
3. Include:
   - Affected endpoint, file, or deployment URL
   - Clear reproduction steps or proof-of-concept
   - Potential impact and any suggested remediation

You can expect an acknowledgment within **48 hours** and a prioritized fix timeline for verified issues. Thank you for helping keep D.O.O.L. safe!
