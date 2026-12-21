import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { sanitizeText, sanitizeUrl } from "@reprobug/privacy";

const PRESETS = [
  {
    label: "URL Token",
    mode: "url" as const,
    value: "https://shop.example.com/checkout?demo_token=example_token&page=2&api_key=demo_secret",
  },
  {
    label: "Log Secret",
    mode: "text" as const,
    value: "Error calling API: Bearer example_secret_bearer_token password=demo_password_123",
  },
  {
    label: "Card Pattern",
    mode: "text" as const,
    value: "Synthetic test card rejected: 4111 1111 1111 1111 (fake test value)",
  },
];

export function PrivacyLab() {
  const [mode, setMode] = useState<"url" | "text">("url");
  const [rawInput, setRawInput] = useState(PRESETS[0].value);
  const [replayConsent, setReplayConsent] = useState(false);

  const sanitized = mode === "url" ? sanitizeUrl(rawInput) : sanitizeText(rawInput);

  return (
    <div className="rb-card p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h3 className="font-semibold text-base">Interactive Privacy Lab</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setMode(p.mode);
                setRawInput(p.value);
              }}
              className="rb-btn-secondary px-3 py-1.5 text-xs"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[var(--muted)]">
        Powered locally in your browser by <code className="font-mono">@reprobug/privacy</code>.{" "}
        <strong className="text-amber-300">Do not enter real credentials or personal data.</strong>
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="privacy-raw" className="block text-xs font-semibold text-[var(--muted)] mb-1.5">
            Original synthetic input
          </label>
          <textarea
            id="privacy-raw"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={4}
            className="w-full rounded-lg border bg-[var(--bg-2)] p-3 font-mono text-xs"
          />
        </div>
        <div>
          <div className="block text-xs font-semibold text-emerald-400 mb-1.5">
            Sanitized output (local browser preview)
          </div>
          <pre className="min-h-[98px] overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 font-mono text-xs text-emerald-300">
            {sanitized || "(empty)"}
          </pre>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 text-xs">
        <div className="rounded-lg border bg-[var(--bg-2)] p-3 space-y-1.5">
          <div className="font-semibold">DOM Blocking &amp; Masking</div>
          <div data-reprobug-block className="rounded border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 font-mono text-red-300">
            data-reprobug-block → excluded from capture
          </div>
          <input
            type="password"
            readOnly
            value="masked-example-value"
            aria-label="Example masked password input"
            className="w-full rounded border bg-[var(--bg)] px-2.5 py-1.5 text-xs"
          />
        </div>

        <label className="rounded-lg border bg-[var(--bg-2)] p-3 flex flex-col justify-center gap-2 cursor-pointer">
          <span className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={replayConsent}
              onChange={(e) => setReplayConsent(e.target.checked)}
              className="h-4 w-4 accent-violet-500"
            />
            Explicit Session Replay Consent
          </span>
          <span className="text-[var(--muted)]">
            Status:{" "}
            <strong className={replayConsent ? "text-emerald-400" : "text-amber-300"}>
              {replayConsent ? "Consent granted (opt-in active)" : "Disabled by default (no recording)"}
            </strong>
          </span>
        </label>
      </div>
    </div>
  );
}
