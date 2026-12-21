import type { ConsentState } from "@reprobug/shared";

export function createDefaultConsent(): ConsentState {
  return {
    diagnostics: false,
    errorCapture: false,
    networkCapture: false,
    actionTimeline: false,
    sessionReplay: false,
    screenshot: false,
    updatedAt: new Date().toISOString(),
  };
}

export function mergeConsent(
  current: ConsentState,
  patch: Partial<Omit<ConsentState, "updatedAt">>,
): ConsentState {
  return {
    diagnostics: patch.diagnostics ?? current.diagnostics,
    errorCapture: patch.errorCapture ?? current.errorCapture,
    networkCapture: patch.networkCapture ?? current.networkCapture,
    actionTimeline: patch.actionTimeline ?? current.actionTimeline,
    sessionReplay: patch.sessionReplay ?? current.sessionReplay,
    screenshot: patch.screenshot ?? current.screenshot,
    updatedAt: new Date().toISOString(),
  };
}

export function canCapture(
  consent: ConsentState,
  category: "errorCapture" | "networkCapture" | "actionTimeline" | "sessionReplay" | "screenshot",
): boolean {
  if (category === "sessionReplay") {
    return consent.sessionReplay === true;
  }
  if (category === "screenshot") {
    return consent.screenshot === true;
  }
  return consent.diagnostics === true && consent[category] === true;
}
