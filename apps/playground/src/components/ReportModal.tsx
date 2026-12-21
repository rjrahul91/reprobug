import React, { useEffect, useRef, useState } from "react";
import { Bug, ShieldCheck, X } from "lucide-react";
import type { DemoSeverity } from "../types";

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  defaultTitle: string;
  diagnosticSummary: string;
  onSubmit: (data: {
    title: string;
    description: string;
    expectedBehavior: string;
    severity: DemoSeverity;
    shareDiagnostics: boolean;
    consentReplay: boolean;
  }) => void;
}

export function ReportModal({
  open,
  onClose,
  defaultTitle,
  diagnosticSummary,
  onSubmit,
}: ReportModalProps) {
  const titleRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(
    "Encountered an error while testing the interactive demo.",
  );
  const [expectedBehavior, setExpectedBehavior] = useState(
    "Operation should complete without errors.",
  );
  const [severity, setSeverity] = useState<DemoSeverity>("HIGH");
  const [shareDiagnostics, setShareDiagnostics] = useState(true);
  const [consentReplay, setConsentReplay] = useState(false);

  useEffect(() => {
    setTitle(defaultTitle);
  }, [defaultTitle]);

  useEffect(() => {
    if (!open) return;
    titleRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rb-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-2xl shadow-black/60 animate-event-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--sidebar)] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-violet-500/15 text-violet-400 shrink-0">
              <Bug className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <h2 id="rb-modal-title" className="text-sm font-semibold tracking-tight truncate">
                Report a Bug
              </h2>
              <span className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-300 shrink-0">
                Local Demo
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-2)] hover:bg-[var(--elevated)] hover:text-[var(--text)] transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form
          className="p-5 space-y-4 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              title,
              description,
              expectedBehavior,
              severity,
              shareDiagnostics,
              consentReplay,
            });
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor="rb-rep-title" className="block text-[11px] font-medium text-[var(--text-2)]">
              Bug title <span className="text-rose-400">*</span>
            </label>
            <input
              ref={titleRef}
              id="rb-rep-title"
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short summary of the issue"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--text-2)]/60 focus:border-violet-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rb-rep-desc" className="block text-[11px] font-medium text-[var(--text-2)]">
              What went wrong? <span className="text-rose-400">*</span>
            </label>
            <textarea
              id="rb-rep-desc"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-2)]/60 resize-none focus:border-violet-400"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <div className="space-y-1.5 min-w-0">
              <label htmlFor="rb-rep-exp" className="block text-[11px] font-medium text-[var(--text-2)]">
                Expected behavior
              </label>
              <input
                id="rb-rep-exp"
                value={expectedBehavior}
                onChange={(e) => setExpectedBehavior(e.target.value)}
                className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--text)] focus:border-violet-400"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rb-rep-sev" className="block text-[11px] font-medium text-[var(--text-2)]">
                Severity
              </label>
              <select
                id="rb-rep-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as DemoSeverity)}
                className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs text-[var(--text)] focus:border-violet-400"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--sidebar)] p-3.5 space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={shareDiagnostics}
                onChange={(e) => setShareDiagnostics(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded accent-violet-500"
              />
              <span className="text-[var(--text)] leading-snug">
                Share sanitized diagnostics{" "}
                <span className="font-mono text-[11px] text-[var(--text-2)]">
                  ({diagnosticSummary})
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentReplay}
                onChange={(e) => setConsentReplay(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded accent-violet-500"
              />
              <span className="text-[var(--text)] leading-snug">
                Attach sample session replay (opt-in consent)
              </span>
            </label>
            <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--text-2)]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Saved only to your browser&apos;s localStorage. Zero data leaves your device.</span>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:bg-[var(--bg)] text-xs font-medium text-[var(--text)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-md bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-semibold transition-colors"
            >
              Submit Demo Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
