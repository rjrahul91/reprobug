# Privacy & Masking

ReproBug uses defense-in-depth sanitization on both the client SDK (`@reprobug/privacy`) and the Fastify API.

## HTML Attributes

- `data-reprobug-block`: Excludes the element and its descendants from action descriptors and replay capture.
- `data-reprobug-mask`: Masks text inside the element during replay.

Password, email, tel, number, hidden, and payment-like inputs are masked automatically.

## Automatic Redaction

- Sensitive URL query parameters (`token`, `api_key`, `password`, `secret`, `code`, `session`, etc.)
- URL basic-auth credentials (`user:pass@host`)
- Bearer/Basic tokens, JWTs, GitHub tokens, AWS keys, Stripe-like secret keys, and card-like digit sequences
- Sensitive HTTP headers (`authorization`, `cookie`, `set-cookie`, `x-api-key`, `x-csrf-token`)

## Limitations

- Automated pattern detection cannot guarantee removal of every secret.
- DOM replay reconstructs HTML/CSS mutations and is not a video recording; cross-origin iframes and WebGL/canvas content are not captured.
- Operators are responsible for configuring HTTPS, retention policies, and applicable privacy compliance (e.g., GDPR).
