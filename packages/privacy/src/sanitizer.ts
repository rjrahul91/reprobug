export const REDACTED = "[REDACTED]";

export const DEFAULT_SENSITIVE_PARAMS = [
  "token",
  "access_token",
  "refresh_token",
  "id_token",
  "api_key",
  "apikey",
  "key",
  "secret",
  "client_secret",
  "password",
  "passwd",
  "pwd",
  "auth",
  "authorization",
  "cookie",
  "session",
  "sessionid",
  "sid",
  "code",
  "signature",
  "sig",
  "email",
  "ssn",
  "card",
  "cvv",
  "pin",
];

export const DEFAULT_SENSITIVE_HEADERS = [
  "authorization",
  "proxy-authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-auth-token",
  "x-csrf-token",
  "x-xsrf-token",
  "x-reprobug-key",
];

const SECRET_PATTERNS: Array<{ name: string; regex: RegExp; replacement: string }> = [
  // Bearer / Basic tokens
  {
    name: "bearer",
    regex: /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi,
    replacement: "$1 [REDACTED]",
  },
  // JWTs
  {
    name: "jwt",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    replacement: "[REDACTED_JWT]",
  },
  // GitHub tokens
  {
    name: "github",
    regex: /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
    replacement: "[REDACTED_TOKEN]",
  },
  // AWS access key IDs
  {
    name: "aws_key",
    regex: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g,
    replacement: "[REDACTED_AWS_KEY]",
  },
  // Generic key=value / secret=value assignments
  {
    name: "kv_secret",
    regex:
      /\b(password|passwd|pwd|secret|api_?key|access_?token|refresh_?token|auth_?token|id_?token|private_?key|token|session(?:_?id)?)\s*([:=])\s*["']?([^\s"',;&}]+)["']?/gi,
    replacement: "$1$2[REDACTED]",
  },
  // Potential credit card numbers (13-19 digits, spaced or hyphenated)
  {
    name: "credit_card",
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
    replacement: "[REDACTED_CARD]",
  },
  // Stripe-like secret keys
  {
    name: "sk_key",
    regex: /\b(sk_(?:live|test)_[A-Za-z0-9]{16,})\b/g,
    replacement: "[REDACTED_KEY]",
  },
];

export interface SanitizeOptions {
  sensitiveParams?: string[];
  redactEmails?: boolean;
}

/**
 * Redacts sensitive patterns from arbitrary text (error messages, stack traces, descriptions).
 * Note: Automated pattern redaction is defense-in-depth and cannot guarantee detection of all secrets.
 */
export function sanitizeText(input: string, options: SanitizeOptions = {}): string {
  if (!input) return input;
  let result = input;
  for (const pattern of SECRET_PATTERNS) {
    result = result.replace(pattern.regex, pattern.replacement);
  }
  if (options.redactEmails) {
    result = result.replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      "[REDACTED_EMAIL]",
    );
  }
  return result;
}

/**
 * Sanitizes a URL by redacting sensitive query parameters and scrubbing credentials in userinfo.
 */
export function sanitizeUrl(rawUrl: string, options: SanitizeOptions = {}): string {
  if (!rawUrl) return rawUrl;
  const sensitive = new Set(
    (options.sensitiveParams ?? DEFAULT_SENSITIVE_PARAMS).map((p) => p.toLowerCase()),
  );

  try {
    const isRelative = rawUrl.startsWith("/") || rawUrl.startsWith("./") || rawUrl.startsWith("../");
    const parsed = new URL(rawUrl, isRelative ? "http://reprobug.local" : undefined);

    // Never leak basic-auth credentials in URLs
    if (parsed.username || parsed.password) {
      parsed.username = "";
      parsed.password = "";
    }

    for (const key of Array.from(parsed.searchParams.keys())) {
      const lower = key.toLowerCase();
      if (
        sensitive.has(lower) ||
        lower.includes("token") ||
        lower.includes("secret") ||
        lower.includes("password") ||
        lower.includes("apikey") ||
        lower.includes("api_key")
      ) {
        parsed.searchParams.set(key, REDACTED);
      } else {
        const val = parsed.searchParams.get(key) ?? "";
        const cleaned = sanitizeText(val, options);
        if (cleaned !== val) {
          parsed.searchParams.set(key, cleaned);
        }
      }
    }

    if (isRelative) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return parsed.toString();
  } catch {
    // Fallback for malformed URLs
    return sanitizeText(rawUrl, options);
  }
}

/**
 * Filters out sensitive HTTP headers. Returns a safe shallow copy.
 */
export function sanitizeHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const blocked = new Set(DEFAULT_SENSITIVE_HEADERS);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    const lower = k.toLowerCase();
    if (blocked.has(lower) || lower.includes("auth") || lower.includes("cookie")) {
      continue;
    }
    if (typeof v === "string") {
      out[lower] = sanitizeText(v);
    } else if (Array.isArray(v)) {
      out[lower] = sanitizeText(v.join(", "));
    }
  }
  return out;
}

/**
 * Returns true if a DOM element (or any ancestor) should be blocked from capture.
 */
export function isElementBlocked(el: Element | null): boolean {
  if (!el || typeof el.closest !== "function") return false;
  if (el.closest("[data-reprobug-block]")) return true;
  if (el.closest("[data-private]")) return true;
  return false;
}

/**
 * Returns true if a DOM element (or any ancestor) should be masked.
 */
export function isElementMasked(el: Element | null): boolean {
  if (!el || typeof el.closest !== "function") return false;
  if (el.closest("[data-reprobug-mask]")) return true;
  const tag = el.tagName?.toLowerCase();
  if (tag === "input") {
    const type = (el.getAttribute("type") ?? "text").toLowerCase();
    if (["password", "email", "tel", "number", "hidden"].includes(type)) return true;
    const name = `${el.getAttribute("name") ?? ""} ${el.getAttribute("autocomplete") ?? ""}`.toLowerCase();
    if (/(pass|card|cc-|cvv|cvc|ssn|secret|token|otp|pin)/.test(name)) return true;
  }
  if (tag === "textarea") return true;
  return false;
}

/**
 * Produces a privacy-safe selector/identifier for an element without capturing private text values.
 */
export function getSafeElementDescriptor(el: Element | null): string {
  if (!el) return "unknown";
  if (isElementBlocked(el)) return "[blocked]";
  const tag = el.tagName?.toLowerCase() ?? "el";
  const id = el.id ? `#${el.id.slice(0, 40)}` : "";
  const dataId = el.getAttribute("data-testid") || el.getAttribute("data-reprobug-label");
  if (dataId) return `${tag}${id}[${sanitizeText(dataId).slice(0, 50)}]`;
  const role = el.getAttribute("role");
  const rolePart = role ? `[role=${role}]` : "";
  const classNames =
    typeof el.className === "string"
      ? el.className
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((c) => `.${c.slice(0, 24)}`)
          .join("")
      : "";
  return `${tag}${id}${rolePart}${classNames}`.slice(0, 120);
}

/**
 * Sanitizes an arbitrary flat metadata object for safe storage.
 */
export function sanitizeMetadata(
  metadata?: Record<string, string | number | boolean | null>,
): Record<string, string | number | boolean | null> | undefined {
  if (!metadata) return undefined;
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(metadata)) {
    const lowerKey = key.toLowerCase();
    if (/(pass|secret|token|cookie|auth|card|cvv|ssn|api_?key)/.test(lowerKey)) {
      out[key] = REDACTED;
      continue;
    }
    out[key] = typeof value === "string" ? sanitizeText(value) : value;
  }
  return out;
}

/**
 * Escapes HTML special characters so user-submitted content is never rendered as executable HTML.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
