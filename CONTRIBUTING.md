# Contributing to ReproBug

Thank you for your interest in contributing to ReproBug.

## Local Development Setup

```bash
pnpm install
cp .env.example .env
# Start PostgreSQL (or use docker compose -f docker-compose.dev.yml up -d)
pnpm db:generate
pnpm db:migrate
pnpm build
pnpm dev
```

## Branch Naming

- `feat/<short-description>`
- `fix/<short-description>`
- `docs/<short-description>`
- `chore/<short-description>`

## Coding Standards

- TypeScript strict mode across all packages and apps.
- Validate external inputs with Zod schemas from `@reprobug/shared`.
- Apply sanitization via `@reprobug/privacy` for any telemetry or user-submitted fields.
- Format code with Prettier (`pnpm format:check`).

## Testing Requirements

Before opening a pull request, verify:

```bash
pnpm build
pnpm typecheck
pnpm test
```

## Pull Request Process

1. Keep pull requests focused on a single change.
2. Never commit secrets, `.env` files, or real user data.
3. Update documentation whenever behavior, API contracts, or env vars change.
4. Reference any related issue number in your PR description.
