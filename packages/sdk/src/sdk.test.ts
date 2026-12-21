// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReproBug } from "./index.js";

describe("ReproBug SDK", () => {
  afterEach(() => {
    ReproBug.destroy();
    vi.restoreAllMocks();
  });

  it("initializes safely and protects against duplicate init", () => {
    ReproBug.init({
      projectId: "proj-1",
      publicKey: "rb_pub_test",
      endpoint: "http://localhost:4000",
      showWidget: true,
    });
    expect(ReproBug.isInitialized()).toBe(true);
    expect(document.getElementById("reprobug-widget-root")).not.toBeNull();

    // Second init is a no-op
    ReproBug.init({
      projectId: "proj-2",
      publicKey: "rb_pub_other",
      endpoint: "http://localhost:4000",
      showWidget: true,
    });
    expect(document.querySelectorAll("#reprobug-widget-root")).toHaveLength(1);
  });

  it("keeps sessionReplay consent false by default", () => {
    ReproBug.init({
      projectId: "proj-1",
      publicKey: "rb_pub_test",
      endpoint: "http://localhost:4000",
      showWidget: false,
      sessionReplay: true,
    });
    expect(ReproBug.getConsent().sessionReplay).toBe(false);
  });

  it("captures and sanitizes errors, and clears buffers on consent revocation", async () => {
    const fetchSpy = vi.spyOn(window, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true, data: { id: "rep-123" } }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    ReproBug.init({
      projectId: "proj-1",
      publicKey: "rb_pub_test",
      endpoint: "http://localhost:4000",
      showWidget: false,
    });
    ReproBug.captureError(new Error("Boom token=supersecret123"));
    const result = await ReproBug.submitReport({
      title: "Test report",
      description: "Something broke",
    });

    expect(result.ok).toBe(true);
    expect(result.reportId).toBe("rep-123");
    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(sentBody.errors).toHaveLength(1);
    expect(sentBody.errors[0].message).not.toContain("supersecret123");

    ReproBug.revokeConsent();
    expect(ReproBug.getConsent().diagnostics).toBe(false);
  });
});
