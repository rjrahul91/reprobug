# Installation Guide

## Prerequisites

- **Docker deployment:** Docker Engine + Docker Compose v2.
- **Local development:** Node.js `>=20.0.0`, `pnpm >=9.0.0`, PostgreSQL 15+.

## Quick Start with Docker Compose

```bash
cp .env.example .env
# Generate strong secrets:
# openssl rand -hex 32
docker compose up -d --build
```

Navigate to `http://localhost:3000/setup` to create the first administrator account.

## Local Development Without Docker

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm db:migrate
pnpm build
pnpm dev
```

To populate an explicitly labeled synthetic demo project after migrations run:

```bash
pnpm db:seed
```
