# Release Notes — ReproBug `v0.1.0-alpha.0`

> **Alpha Preview:** This release is ready for local evaluation and contributor feedback. Live PostgreSQL/Docker verification and `zod` v4 major migration remain open before a production `1.0` tag.

## Highlights

- **ReproBug Brand & Identity:** Original dark navy & electric violet logo, icons, social previews, banner, and Mermaid architecture diagrams (*Every bug has a story.*).
- **Lightweight Browser SDK (`9.46 KB` gzipped):** Core standalone IIFE (`packages/sdk/dist/reprobug.global.js`) excludes `rrweb` by default. Vanilla JS users who want opt-in session replay can load the separate optional bundle (`packages/replay/dist/reprobug-replay.global.js`).
- **Privacy-First Pipeline:** Client- and server-side redaction (`@reprobug/privacy`) for URL params, JWTs, Bearer tokens, API keys, card-like digits, headers, and `data-reprobug-block` / `data-reprobug-mask`.
- **Interactive Sandboxed Session Replay:** `rrweb`-powered `ReplayPlayer` with play, pause, restart, seek scrubber, playback speed (0.5×–4×), error/network markers, fullscreen, and script-disabled iframe sandbox + restrictive CSP.
- **Security Hardening:** Upgraded `next` to `15.5.31`, `postcss` to `>=8.5.12`, `sharp` to `>=0.35.0`, `effect` to `>=3.22.1`, and `@fastify/swagger-ui` to `^6.1.5` — reducing production audit findings from **57 (5 critical, 21 high)** down to **2 high, 0 critical**. Fixed IPv4-mapped IPv6 hex SSRF bypass and enabled CSRF origin checks.
- **Retention & SMTP:** Scheduled data retention cleanup worker (`POST /api/v1/admin/retention/run`) and optional `nodemailer` SMTP transport.

## Known Limitations (`v0.1.0-alpha.0`)

- **Docker runtime verification pending:** Dockerfiles and `docker-compose.yml` are included, and a `docker` job is configured in `.github/workflows/ci.yml`, but live `docker compose up` was not executed on the authoring machine (no Docker runtime installed).
- **Remaining dependency advisories (`0 critical | 2 high | 0 moderate | 0 low`):**
  1. `zod@3.25.76` (patched in `>=4.6.6`, major v3 → v4 migration pending). Mitigated by Fastify `bodyLimit` caps and explicit schema `.max(...)` constraints.
  2. `deepmerge-ts` (patched in `>=8.0.0`): transitive inside Prisma config tooling, not exposed to untrusted runtime payloads.

## Good First Issues (Contributor Opportunities)

1. Add a real `reprobug` source-map upload helper in `@reprobug/cli`.
2. Add Firefox and WebKit browser projects to `tests/playwright.config.ts`.
3. Add customizable widget strings / i18n dictionary in `packages/sdk/src/widget.ts`.
4. Migrate `@reprobug/shared` schemas from Zod v3 to Zod v4 to clear the remaining transitive advisory.
5. Add visual timeline zoom controls to `apps/dashboard/src/components/ReplayPlayer.tsx`.
