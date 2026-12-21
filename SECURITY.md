# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `0.1.x-alpha` | Active development (not yet recommended for regulated production workloads) |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Once this repository is published on GitHub, enable **Private Vulnerability Reporting** in repository settings (`Security → Advisories → Report a vulnerability`) and report issues there. Do not send secrets, production tokens, or private user data in reports.

## Security Architecture Notes

- Passwords are hashed using Argon2id.
- Sessions are opaque server-stored tokens sent via `HttpOnly` cookies.
- Public ingestion keys (`rb_pub_*`) only authorize write-only ingestion routes and never grant read/admin access.
- Outbound notification webhooks are guarded against SSRF targeting private/loopback/link-local addresses.
- Integration credentials stored in the database are encrypted with AES-256-GCM using `ENCRYPTION_KEY`.
- Client-side and server-side sanitization are applied as defense-in-depth, though automated pattern detection cannot guarantee removal of every secret.
