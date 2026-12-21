<p align="center">
  <img src="assets/branding/logo-dark.svg" alt="ReproBug Logo" width="240" />
</p>

<h1 align="center">ReproBug</h1>

<p align="center">
  <strong>Every bug has a story.</strong><br />
  Capture. Replay. Reproduce. Resolve.
</p>

<p align="center">
  <img src="assets/branding/readme-banner.svg" alt="ReproBug Banner" width="100%" />
</p>

<p align="center">
  <a href="https://rjrahul91.github.io/reprobug/">
    <img alt="Live Interactive Demo" src="https://img.shields.io/badge/%E2%96%B6%20Live%20Demo-Open%20Playground-8B5CF6?style=for-the-badge" />
  </a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-8B5CF6" />
  <img alt="Status: Alpha" src="https://img.shields.io/badge/version-v0.1.0--alpha.0-6366F1" />
  <img alt="Self-Hosted" src="https://img.shields.io/badge/deployment-self--hosted-22C55E" />
  <img alt="SDK Size" src="https://img.shields.io/badge/browser%20SDK-9.5%20KB%20gzip-A78BFA" />
</p>

<p align="center">
  <strong>Try it now (browser-local, no signup):</strong> <a href="https://rjrahul91.github.io/reprobug/">https://rjrahul91.github.io/reprobug/</a>
</p>

## Interactive Demo

<p align="center">
  <img src="assets/screenshots/reprobug-demo.gif" alt="ReproBug End-to-End Demo" width="100%" />
</p>

## Screenshots

| Authenticated Dashboard (Dark) | Dashboard (Light) |
| --- | --- |
| ![ReproBug Dashboard Dark](assets/screenshots/dashboard-dark.png) | ![ReproBug Dashboard Light](assets/screenshots/dashboard-light.png) |

| Issue Detail & Redacted Diagnostics | Issue List |
| --- | --- |
| ![ReproBug Issue Detail](assets/screenshots/issue-detail.png) | ![ReproBug Issue List](assets/screenshots/issue-list.png) |

| Project Setup | Error Monitoring | Network Diagnostics |
| --- | --- | --- |
| ![ReproBug Projects](assets/screenshots/project-setup.png) | ![ReproBug Error Monitoring](assets/screenshots/error-monitoring.png) | ![ReproBug Network Diagnostics](assets/screenshots/network-diagnostics.png) |

| Session Replay | Integrations | Landing Page (Dark) |
| --- | --- | --- |
| ![ReproBug Session Replay](assets/screenshots/session-replay.png) | ![ReproBug Integrations](assets/screenshots/integrations.png) | ![ReproBug Landing Dark](assets/screenshots/landing-dark.png) |

| Interactive Widget (Desktop) | Mobile Widget (390×844) | First-Run Setup |
| --- | --- | --- |
| ![ReproBug Widget Desktop](assets/screenshots/bug-widget-desktop.png) | ![ReproBug Widget Mobile](assets/screenshots/bug-widget-mobile.png) | ![ReproBug Setup](assets/screenshots/setup.png) |

Additional screenshots in `assets/screenshots/`: `landing-light.png`, `login.png`, `docs.png`.

## Overview

**ReproBug** is an open-source, self-hosted, privacy-first bug reporting and session replay platform built as a TypeScript monorepo. It helps developers, freelancers, QA engineers, and teams turn vague user complaints into reproducible, actionable bug reports — entirely on their own infrastructure.

- No mandatory paid API
- No mandatory cloud account
- No subscriptions or vendor lock-in
- MIT licensed

## Key Features

- **Shadow DOM Bug Reporting Widget:** Isolated, accessible dialog with dark/light themes, diagnostic preview, optional screenshot upload, and text-only submission support.
- **Error Monitoring & Fingerprinting:** Automatic JS error & unhandled rejection capture with deterministic grouping and occurrence counts.
- **Network Diagnostics:** Captures failed/slow `fetch` and `XMLHttpRequest` calls while excluding `Authorization`, cookies, and request/response bodies by default.
- **Privacy-Safe Action Timeline:** Bounded rolling buffer of clicks, navigation, scroll milestones, and errors — never raw keystrokes.
- **Consent-Based Session Replay:** Opt-in `rrweb` DOM replay disabled by default. No retroactive recording and sandboxed playback without `allow-scripts`.
- **Privacy Sanitization Pipeline:** Client- and server-side redaction of URL query params, JWTs, Bearer tokens, API keys, and card-like numbers, plus `data-reprobug-block` and `data-reprobug-mask`.
- **Issue Management & Real Analytics:** Search, filter, paginate, comment, merge duplicates, export Markdown/JSON, and view real DB-backed metrics.
- **Security-First API:** Fastify v5 + Prisma + PostgreSQL, Argon2id password hashing, HttpOnly sessions, RBAC, AES-256-GCM credential encryption, and SSRF protection for outbound webhooks.

## Architecture

See Mermaid source diagrams in [`assets/diagrams/`](assets/diagrams/):
- [`system-architecture.mmd`](assets/diagrams/system-architecture.mmd)
- [`privacy-pipeline.mmd`](assets/diagrams/privacy-pipeline.mmd)
- [`bug-lifecycle.mmd`](assets/diagrams/bug-lifecycle.mmd)

## Database Compatibility

ReproBug works with **any standard PostgreSQL 15+ database** (self-hosted PostgreSQL, Docker Compose, VPS, or managed providers such as optional Neon PostgreSQL). Set `DATABASE_URL` (and optionally `DATABASE_URL_UNPOOLED` for direct migrations) in `.env` or `.env.local`. No cloud provider is mandatory.

## Quick Start (Docker)

> *Note: Dockerfiles and Compose manifests are included, though live `docker compose up` runtime verification has not yet been executed on a Docker-enabled host.*

```bash
git clone <actual-repository-url>
cd reprobug
cp .env.example .env
# Edit .env to set strong SESSION_SECRET, ENCRYPTION_KEY, and POSTGRES_PASSWORD
docker compose up -d --build
```

Then open:
- Dashboard & Landing Page: `http://localhost:3000`
- First-Run Admin Setup: `http://localhost:3000/setup`
- Backend API OpenAPI Docs: `http://localhost:4000/docs`

## Local Development

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm build
pnpm typecheck
pnpm test
```

## SDK Installation & Usage

```ts
import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "PROJECT_ID",
  publicKey: "PUBLIC_INGESTION_KEY",
  endpoint: "https://your-reprobug-instance.com",
  captureConsole: true,
  captureNetwork: true,
  captureActions: true,
  sessionReplay: false, // Explicit opt-in only
  maskSensitiveData: true
});
```

Available methods:
- `ReproBug.openWidget()` / `ReproBug.closeWidget()`
- `ReproBug.captureError(error)`
- `ReproBug.submitReport(report)`
- `ReproBug.setConsent(consent)` / `ReproBug.revokeConsent()`
- `ReproBug.destroy()`

## Repository Structure

```text
reprobug/
├── apps/
│   ├── dashboard/    # Next.js App Router landing page & developer dashboard
│   ├── api/          # Fastify v5 REST API, Prisma schema & OpenAPI docs
│   └── demo/         # Interactive demo storefront
├── packages/
│   ├── sdk/          # Framework-independent SDK + Shadow DOM widget
│   ├── replay/       # Consent-gated rrweb wrapper & player config
│   ├── privacy/      # Client/server sanitization & consent helpers
│   ├── shared/       # Zod schemas, enums & error fingerprinting
│   ├── ui/           # Shared status/severity badge tokens
│   └── config/       # Shared tsconfig presets
├── examples/         # Vanilla JS, React, and Next.js examples
├── assets/           # Original SVG branding assets & Mermaid diagrams
├── docs/             # Installation, SDK, privacy & deployment guides
└── tests/            # Playwright E2E configuration & smoke tests
```

## Privacy & Security Limitations

ReproBug applies defense-in-depth sanitization, masking attributes, consent controls, and retention settings. However, no automated sanitizer can guarantee detection of every secret or legal compliance (e.g., GDPR). Operators are responsible for configuring HTTPS, secrets, retention policies, and privacy notices appropriate for their deployment.

## Documentation

- [Installation Guide](docs/installation/README.md)
- [SDK Reference](docs/sdk/README.md)
- [Privacy & Masking](docs/privacy/README.md)
- [Deployment](docs/deployment/README.md)

## Contributing & License

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

Licensed under the [MIT License](LICENSE).
