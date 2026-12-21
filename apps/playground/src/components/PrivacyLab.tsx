import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { sanitizeText, sanitizeUrl } from "@reprobug/privacy";

const PRESETS = [
  {
    label: "URL Token",
    mode: "url" as const,
    value: "https://shop.example.com/checkout?demo_token=example_token&api_key=demo_secret&page=2",
  },
  {
    label: "Bearer / Password",
    mode: "text" as const,
    value: "GET /me Bearer example_secret_bearer_token password=demo_password_123",
  },
  {
    label: "Card Number",
    mode: "text" as const,
    value: "Synthetic test card rejected: 4111 1111 1111 1111",
  },
];

export function PrivacyLab() {
  const [mode, setMode] = useState<"url" | "text">("url");
  const [rawInput, setRawInput] = useState(PRESETS[0].value);
  const [consent, setConsent] = useState(false);

  const output = mode === "url" ? sanitizeUrl(rawInput) : sanitizeText(rawInput);

  return (
    <div className="rounded-lg border bg-[var(--surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[var(--sidebar)] px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-medium">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>Local Privacy Sanitizer</span>
          <span className="font-mono text-[10px] text-[var(--text-2)]">@reprobug/privacy</span>
        </div>
        <div className="flex gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setMode(p.mode);
                setRawInput(p.value);
              }}
              className="rounded border bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text-2)] hover:text-[var(--text)] transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x">
        <div className="p-3.5 space-y-1.5">
          <label htmlFor="pl-input" className="block text-[11px] font-medium text-[var(--text-2)]">
            Synthetic input (never enter real credentials)
          </label>
          <textarea
            id="pl-input"
            rows={3}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            className="w-full rounded-md border bg-[var(--bg)] p-2.5 font-mono text-xs resize-none"
          />
        </div>
        <div className="p-3.5 space-y-1.5">
          <div className="text-[11px] font-medium text-emerald-400">Sanitized output (browser-local)</div>
          <pre className="min-h-[76px] overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2.5 font-mono text-xs text-emerald-300">
            {output || "(empty)"}
          </pre>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-[var(--sidebar)] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <code data-reprobug-block className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300">
            data-reprobug-block
          </code>
          <span className="text-[11px] text-[var(--text-2)]">excludes DOM subtree</span>
        </div>
        <label className="inline-flex items-center gap-2 cursor-pointer text-[11px]">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="accent-violet-400"
          />
          <span className={consent ? "text-emerald-400" : "text-[var(--text-2)]"}>
            Replay consent: {consent ? "granted" : "off (default)"}
          </span>
        </label>
      </div>
    </div>
  );
}
