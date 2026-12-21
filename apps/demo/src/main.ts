import { ReproBug } from "@reprobug/sdk";

const logEl = document.getElementById("log") as HTMLElement;
const endpointInput = document.getElementById("cfg-endpoint") as HTMLInputElement;
const projectInput = document.getElementById("cfg-project") as HTMLInputElement;
const keyInput = document.getElementById("cfg-key") as HTMLInputElement;
const replayCheckbox = document.getElementById("chk-replay") as HTMLInputElement;

function log(msg: string) {
  logEl.textContent = `[${new Date().toLocaleTimeString()}] ${msg}\n` + logEl.textContent;
}

function initSdk() {
  ReproBug.destroy();
  ReproBug.init({
    endpoint: endpointInput.value.trim() || "http://localhost:4000",
    projectId: projectInput.value.trim() || "demo-project-id",
    publicKey: keyInput.value.trim() || "demo-public-key",
    captureConsole: true,
    captureNetwork: true,
    captureActions: true,
    sessionReplay: replayCheckbox.checked,
    maskSensitiveData: true,
    slowRequestThresholdMs: 500,
    onReportSubmitted: (id) => log(`Report submitted! ID: ${id}`),
  });
  log("ReproBug SDK initialized.");
}

initSdk();

document.getElementById("btn-init")?.addEventListener("click", initSdk);
document.getElementById("btn-open-widget")?.addEventListener("click", () => ReproBug.openWidget());

replayCheckbox.addEventListener("change", () => {
  ReproBug.setConsent({ sessionReplay: replayCheckbox.checked });
  log(`Session replay consent ${replayCheckbox.checked ? "granted" : "revoked"}.`);
});

document.getElementById("btn-ok")?.addEventListener("click", () => {
  log("Item added to demo cart (action recorded).");
});

document.getElementById("btn-broken")?.addEventListener("click", () => {
  log("Throwing intentional TypeError...");
  const fakeCart: { item?: { price: number } } = {};
  const err = new TypeError("Cannot read properties of undefined (reading 'price') token=demo_secret_123");
  ReproBug.captureError(err);
  // Also demonstrate real value read guarded cleanly
  void fakeCart.item?.price;
});

document.getElementById("btn-net-fail")?.addEventListener("click", async () => {
  log("Triggering simulated failed API request...");
  await fetch("/api/demo-missing-endpoint?api_key=should_be_redacted").catch(() => undefined);
});

document.getElementById("btn-net-slow")?.addEventListener("click", async () => {
  log("Simulating slow API response...");
  await new Promise((r) => setTimeout(r, 650));
  log("Simulated slow task finished.");
});
