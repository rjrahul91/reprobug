import { describe, expect, it } from "vitest";
import { computeErrorFingerprint, normalizeMessageForFingerprint, slugify } from "./fingerprint.js";
import { IngestReportSchema, SetupAdminSchema } from "./schemas.js";

describe("shared fingerprinting", () => {
  it("normalizes dynamic numbers, UUIDs, and URLs", () => {
    const a = normalizeMessageForFingerprint(
      "Failed order 12345 for 550e8400-e29b-41d4-a716-446655440000 at https://example.com/cart",
    );
    const b = normalizeMessageForFingerprint(
      "Failed order 99999 for 11111111-2222-3333-4444-555555555555 at https://other.test/pay",
    );
    expect(a).toBe(b);
  });

  it("produces matching fingerprints for equivalent errors", () => {
    const fp1 = computeErrorFingerprint({
      name: "TypeError",
      message: "Cannot read properties of undefined for user 12",
      sourceFile: "https://app.example.com/assets/checkout.js?v=1",
      line: 42,
    });
    const fp2 = computeErrorFingerprint({
      name: "TypeError",
      message: "Cannot read properties of undefined for user 987",
      sourceFile: "https://staging.example.com/assets/checkout.js?v=2",
      line: 42,
    });
    expect(fp1).toBe(fp2);
    expect(fp1).toHaveLength(16);
  });

  it("slugifies project names safely", () => {
    expect(slugify("My Awesome SaaS App!")).toBe("my-awesome-saas-app");
  });
});

describe("shared schemas", () => {
  it("enforces strong password on admin setup", () => {
    const weak = SetupAdminSchema.safeParse({
      email: "admin@example.com",
      name: "Admin",
      password: "short",
    });
    expect(weak.success).toBe(false);

    const strong = SetupAdminSchema.safeParse({
      email: "admin@example.com",
      name: "Admin User",
      password: "CorrectHorseBatteryStaple!9",
    });
    expect(strong.success).toBe(true);
  });

  it("accepts minimal text-only bug report without email or diagnostics", () => {
    const res = IngestReportSchema.safeParse({
      title: "Checkout button unresponsive",
      description: "Clicking Pay Now does nothing on Safari.",
    });
    expect(res.success).toBe(true);
  });
});
