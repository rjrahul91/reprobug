# Changelog

All notable changes to ReproBug will be documented in this file.

## [0.1.0-alpha.0] — 2026-12-21

### Added
- Monorepo setup using `pnpm` workspaces and Turborepo.
- `@reprobug/shared`: Zod schemas, enums, pagination helpers, deterministic FNV-1a error fingerprinting.
- `@reprobug/privacy`: Client- and server-side redaction for URL query params, JWTs, Bearer tokens, API keys, card-like numbers, sensitive headers, DOM block/mask helpers, and consent state manager.
- `@reprobug/replay`: Opt-in `rrweb` session recorder wrapper with strict consent gating, bounded event/duration limits, and sandbox configuration.
- `@reprobug/sdk`: Framework-independent SDK (ESM, CJS, minified IIFE global, `.d.ts`) with Shadow DOM reporting widget, error/rejection capture, fetch/XHR failure capture, bounded action timeline, consent controls, and retry logic.
- `@reprobug/ui`: Shared status/severity badge style helpers.
- `@reprobug/api`: Fastify v5 REST API under `/api/v1` with Prisma/PostgreSQL schema, Argon2id auth, RBAC, projects/origins/key rotation, ingestion pipeline, issues/comments/export/merge, sessions, attachments, real analytics, GitHub issue sync & webhook verification, SSRF-safe webhook config, OpenAPI `/docs`, and local/S3 storage adapter.
- `@reprobug/dashboard`: Next.js App Router landing page (dark/light themes, no fake metrics), first-run `/setup`, `/login`, `/docs`, and authenticated dashboard (`/dashboard`, projects, issues, issue detail tabs, sessions, error logs, network logs, integrations, team, settings).
- `@reprobug/demo`: Interactive Vite demo storefront demonstrating errors, failed/slow requests, privacy masking, mobile overflow, and opt-in replay.
- Examples for Vanilla JS, React, and Next.js.
- Docker Compose (`docker-compose.yml` and `docker-compose.dev.yml`), Dockerfiles, GitHub Actions CI, issue/PR templates, SVG branding assets, Mermaid diagrams, and documentation.
