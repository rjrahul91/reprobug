# ReproBug Roadmap

## Completed in `v0.1.0-alpha.0`

- [x] pnpm + Turborepo TypeScript monorepo
- [x] Normalized PostgreSQL schema via Prisma ORM (23 models)
- [x] First-run admin setup, Argon2id auth, HttpOnly sessions, RBAC
- [x] Project management, allowed origins, public key generation & rotation
- [x] Framework-independent JavaScript SDK (`@reprobug/sdk`) with ESM/CJS/IIFE/DTS builds
- [x] Shadow DOM bug reporting widget (dark/light, accessible dialog, diagnostic preview, optional screenshot)
- [x] Error monitoring & deterministic fingerprinting
- [x] Network diagnostics (fetch/XHR, header/body exclusion)
- [x] Privacy-safe action timeline & bounded ring buffers
- [x] Opt-in consent-based `rrweb` session recording wrapper (`@reprobug/replay`)
- [x] Client + server privacy sanitization pipeline (`@reprobug/privacy`)
- [x] Issue management (search, filter, paginate, comments, merge, export MD/JSON, delete)
- [x] Real database-backed analytics & empty states
- [x] GitHub issue creation & HMAC-verified webhook endpoint (plus Markdown fallback)
- [x] SSRF-protected outbound webhook configuration
- [x] Public landing page & dashboard shell (responsive, dark/light themes)
- [x] Interactive demo app & framework examples
- [x] Dockerfiles, Docker Compose, GitHub Actions CI, OpenAPI `/docs`
- [x] Original SVG branding assets & Mermaid architecture diagrams
- [x] Unit tests for `shared`, `privacy`, `replay`, `sdk`, and `api` security helpers

## Planned (Next Milestones)

- [ ] Interactive visual `rrweb-player` embedded directly inside Issue Detail → Session Replay tab (with error/network timeline markers)
- [ ] Scheduled background retention cleanup worker for expired reports, replays, and attachments
- [ ] SMTP email delivery implementation for password reset & notification alerts
- [ ] Live end-to-end Playwright suite executed against running PostgreSQL + API + Dashboard + Demo
- [ ] Real captured product screenshots & demo GIF (`assets/screenshots/*`)
- [ ] Full Docker build & `docker compose up` verification in a Docker-enabled environment
- [ ] Final project name/trademark resolution (see README note regarding existing commercial "ReproBug Inc.")

## Experimental / Future Ideas

- [ ] Source map upload and stack trace de-minification
- [ ] Optional AI-assisted triage summary plugin (disabled by default, bring-your-own-key)
