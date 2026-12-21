import { describe, expect, it } from "vitest";
import { canCapture, createDefaultConsent, mergeConsent } from "./consent.js";
import {
  escapeHtml,
  REDACTED,
  sanitizeHeaders,
  sanitizeMetadata,
  sanitizeText,
  sanitizeUrl,
} from "./sanitizer.js";
import { sanitizeReportPayload } from "./payload.js";

describe("privacy sanitizer", () => {
  it("redacts sensitive query parameters and URL credentials", () => {
    const dirty = "https://user:pass@app.example.com/reset?token=abc123&page=2&api_key=xyz";
    const clean = sanitizeUrl(dirty);
    expect(clean).not.toContain("user:pass");
    expect(clean).not.toContain("abc123");
    expect(clean).not.toContain("xyz");
    expect(clean).toContain("page=2");
    expect(clean).toContain(encodeURIComponent(REDACTED));
  });

  it("redacts relative URLs safely", () => {
    const clean = sanitizeUrl("/oauth/callback?code=secretcode&tab=profile");
    expect(clean.startsWith("/oauth/callback")).toBe(true);
    expect(clean).not.toContain("secretcode");
    expect(clean).toContain("tab=profile");
  });

  it("scrubs bearer tokens, JWTs, API keys, and card numbers", () => {
    const sample =
      "Authorization Bearer my-super-secret-token jwt=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U gh=ghp_1234567890abcdefghijklmnop card=4111 1111 1111 1111";
    const clean = sanitizeText(sample);
    expect(clean).not.toContain("my-super-secret-token");
    expect(clean).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(clean).not.toContain("ghp_1234567890");
    expect(clean).not.toContain("4111 1111");
  });

  it("filters out authorization and cookie headers", () => {
    const clean = sanitizeHeaders({
      Authorization: "Bearer secret",
      Cookie: "sid=123",
      "Content-Type": "application/json",
    });
    expect(clean).toEqual({ "content-type": "application/json" });
  });

  it("redacts sensitive metadata keys and escapes HTML", () => {
    expect(sanitizeMetadata({ apiKey: "123", route: "/home" })).toEqual({
      apiKey: REDACTED,
      route: "/home",
    });
    expect(escapeHtml("<script>alert('x')</script>")).toBe(
      "&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;",
    );
  });

  it("sanitizes nested report payloads", () => {
    const clean = sanitizeReportPayload({
      title: "Error with token=supersecret123",
      description: "Failed calling endpoint",
      severity: "HIGH",
      pageUrl: "https://example.com/app?session=abcd",
      networkEvents: [
        {
          method: "post",
          url: "https://api.example.com/login?password=secret",
          status: 500,
          durationMs: 320,
          failureCategory: "http_error",
        },
      ],
    });
    expect(clean.title).not.toContain("supersecret123");
    expect(clean.pageUrl).not.toContain("abcd");
    expect(clean.networkEvents?.[0]?.url).not.toContain("secret");
    expect(clean.networkEvents?.[0]?.method).toBe("POST");
  });
});

describe("privacy consent", () => {
  it("defaults all capture permissions to false", () => {
    const consent = createDefaultConsent();
    expect(canCapture(consent, "errorCapture")).toBe(false);
    expect(canCapture(consent, "networkCapture")).toBe(false);
    expect(canCapture(consent, "actionTimeline")).toBe(false);
    expect(canCapture(consent, "sessionReplay")).toBe(false);
    expect(canCapture(consent, "screenshot")).toBe(false);
  });

  it("requires explicit consent for replay independently of diagnostics", () => {
    const base = createDefaultConsent();
    const diagOnly = mergeConsent(base, { diagnostics: true, errorCapture: true });
    expect(canCapture(diagOnly, "errorCapture")).toBe(true);
    expect(canCapture(diagOnly, "sessionReplay")).toBe(false);

    const withReplay = mergeConsent(diagOnly, { sessionReplay: true });
    expect(canCapture(withReplay, "sessionReplay")).toBe(true);
  });
});
