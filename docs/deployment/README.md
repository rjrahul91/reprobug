# Deployment & Operations

## Production Checklist

1. Generate strong unique values for `SESSION_SECRET`, `ENCRYPTION_KEY`, and `POSTGRES_PASSWORD`.
2. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, and terminate TLS using a reverse proxy (Caddy, Nginx, or Traefik).
3. Restrict exposed ports — only expose the reverse proxy (`80`/`443`) publicly.
4. Configure PostgreSQL backups (`pg_dump`) and object storage backups (`./storage` volume or S3 bucket).

## Reverse Proxy Note

Ensure your reverse proxy forwards `X-Forwarded-Proto: https` and `X-Forwarded-For` headers so cookies and rate limits behave properly.

## Backup & Restore (PostgreSQL)

```bash
# Backup
docker compose exec postgres pg_dump -U reprobug reprobug > backup.sql

# Restore
cat backup.sql | docker compose exec -T postgres psql -U reprobug reprobug
```
