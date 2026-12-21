import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import {
  decryptSecret,
  encryptSecret,
  hasMinimumRole,
  isSafeWebhookUrl,
  validateScreenshotDataUrl,
  verifyGithubWebhookSignature,
} from "./security.js";

describe("API security utilities", () => {
  it("encrypts and decrypts secrets using AES-256-GCM", () => {
    const secret = "ghp_very_sensitive_integration_token_12345";
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it("blocks SSRF attempts targeting localhost, metadata, IPv6, CGNAT, and private IP ranges", () => {
    expect(isSafeWebhookUrl("http://127.0.0.1:8080/hook")).toBe(false);
    expect(isSafeWebhookUrl("http://localhost:4000/api")).toBe(false);
    expect(isSafeWebhookUrl("http://[::1]:8080/hook")).toBe(false);
    expect(isSafeWebhookUrl("http://[::ffff:127.0.0.1]/hook")).toBe(false);
    expect(isSafeWebhookUrl("http://[fe80::1]/hook")).toBe(false);
    expect(isSafeWebhookUrl("http://100.64.0.1/internal")).toBe(false);
    expect(isSafeWebhookUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isSafeWebhookUrl("http://10.0.0.5/internal")).toBe(false);
    expect(isSafeWebhookUrl("http://192.168.1.1/admin")).toBe(false);
    expect(isSafeWebhookUrl("http://172.16.0.1/")).toBe(false);
    expect(isSafeWebhookUrl("file:///etc/passwd")).toBe(false);
    expect(isSafeWebhookUrl("https://hooks.example.com/reprobug")).toBe(true);
  });

  it("verifies GitHub webhook HMAC-SHA256 signatures safely", () => {
    const body = JSON.stringify({ action: "closed" });
    const secret = "whsec_test_secret";
    const sig = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
    expect(verifyGithubWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyGithubWebhookSignature(body, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyGithubWebhookSignature(body, undefined, secret)).toBe(false);
  });

  it("enforces role hierarchy accurately", () => {
    expect(hasMinimumRole("INSTANCE_ADMIN", "PROJECT_OWNER")).toBe(true);
    expect(hasMinimumRole("MAINTAINER", "DEVELOPER")).toBe(true);
    expect(hasMinimumRole("VIEWER", "DEVELOPER")).toBe(false);
    expect(hasMinimumRole("DEVELOPER", "MAINTAINER")).toBe(false);
  });

  it("validates allowed screenshot MIME types and byte limits", () => {
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    expect(validateScreenshotDataUrl(tinyPng, 1024)?.mimeType).toBe("image/png");
    expect(validateScreenshotDataUrl("data:image/svg+xml;base64,PHN2Zz4=", 1024)).toBeNull();
    expect(validateScreenshotDataUrl(tinyPng, 4)).toBeNull();
  });
});
