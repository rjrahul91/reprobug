import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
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
  const [description, setDescription] = useState("Encountered an error while testing the interactive demo.");
  const [expectedBehavior, setExpectedBehavior] = useState("Operation should complete without errors.");
  const [severity, setSeverity] = useState<DemoSeverity>("HIGH");
  const [shareDiagnostics, setShareDiagnostics] = useState(true);
  const [consentReplay, setConsentReplay] = useState(false);

  useEffect(() => {
    setTitle(defaultTitle);
  }, [defaultTitle]);

  useEffect(() => {
    if (!open) return;
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rb-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rb-card w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 id="rb-modal-title" className="text-lg font-bold">
            Report a Bug <span className="text-xs font-normal text-amber-300">(Local Demo)</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--bg-2)] min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          className="space-y-3.5 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ title, description, expectedBehavior, severity, shareDiagnostics, consentReplay });
          }}
        >
          <div>
            <label htmlFor="rb-rep-title" className="block text-xs font-medium text-[var(--muted)] mb-1">
              Bug title *
            </label>
            <input
              ref={titleRef}
              id="rb-rep-title"
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border bg-[var(--bg-2)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="rb-rep-desc" className="block text-xs font-medium text-[var(--muted)] mb-1">
              What went wrong? *
            </label>
            <textarea
              id="rb-rep-desc"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border bg-[var(--bg-2)] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rb-rep-exp" className="block text-xs font-medium text-[var(--muted)] mb-1">
                Expected behavior
              </label>
              <input
                id="rb-rep-exp"
                value={expectedBehavior}
                onChange={(e) => setExpectedBehavior(e.target.value)}
                className="w-full rounded-lg border bg-[var(--bg-2)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="rb-rep-sev" className="block text-xs font-medium text-[var(--muted)] mb-1">
                Severity
              </label>
              <select
                id="rb-rep-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as DemoSeverity)}
                className="w-full rounded-lg border bg-[var(--bg-2)] px-3 py-2 text-sm"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border bg-[var(--bg-2)] p-3 space-y-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={shareDiagnostics}
                onChange={(e) => setShareDiagnostics(e.target.checked)}
                className="h-4 w-4 accent-violet-500"
              />
              <span>Share sanitized diagnostics ({diagnosticSummary})</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consentReplay}
                onChange={(e) => setConsentReplay(e.target.checked)}
                className="h-4 w-4 accent-violet-500"
              />
              <span>Attach sample session replay (opt-in consent)</span>
            </label>
            <p className="text-[11px] text-[var(--muted)]">
              Saved only to your browser&apos;s localStorage. Nothing is sent to any server.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rb-btn-secondary px-4 py-2 text-sm min-h-[44px]">
              Cancel
            </button>
            <button type="submit" className="rb-btn-primary px-4 py-2 text-sm min-h-[44px]">
              Submit Demo Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
