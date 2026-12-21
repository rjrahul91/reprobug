import { describe, expect, it } from "vitest";
import { ReplayRecorder, REPLAY_SANDBOX_ATTRIBUTES } from "./index.js";

describe("ReplayRecorder", () => {
  it("refuses to start without explicit consent", async () => {
    const recorder = new ReplayRecorder({ consentGranted: false });
    const started = await recorder.start();
    expect(started).toBe(false);
    expect(recorder.isRecording()).toBe(false);
    expect(recorder.getSnapshot()).toBeNull();
  });

  it("sandbox attributes never allow script execution", () => {
    expect(REPLAY_SANDBOX_ATTRIBUTES).not.toContain("allow-scripts");
  });
});
