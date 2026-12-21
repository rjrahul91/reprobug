import type { ConsentState, IssueSeverity, WidgetPosition, WidgetTheme } from "@reprobug/shared";
import type { ManualReportInput, SubmitResult } from "./types.js";

export interface WidgetMountOptions {
  theme: WidgetTheme;
  position: WidgetPosition;
  accentColor: string;
  buttonLabel: string;
  replayAvailable: boolean;
  getConsent: () => ConsentState;
  getDiagnosticPreview: () => {
    errorCount: number;
    networkCount: number;
    actionCount: number;
    replayEvents: number;
    pageUrl: string;
  };
  onSubmit: (input: ManualReportInput) => Promise<SubmitResult>;
  onConsentChange: (patch: Partial<Omit<ConsentState, "updatedAt">>) => void;
}

function getPositionCss(position: WidgetPosition): string {
  switch (position) {
    case "bottom-left":
      return "bottom: 20px; left: 20px;";
    case "top-right":
      return "top: 20px; right: 20px;";
    case "top-left":
      return "top: 20px; left: 20px;";
    case "bottom-right":
    default:
      return "bottom: 20px; right: 20px;";
  }
}

export class ReproBugWidget {
  private host: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private isOpen = false;
  private lastFocused: HTMLElement | null = null;
  private screenshotDataUrl: string | undefined;
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(private readonly options: WidgetMountOptions) {}

  public mount(): void {
    if (typeof document === "undefined" || this.host) return;
    const host = document.createElement("div");
    host.id = "reprobug-widget-root";
    host.setAttribute("data-reprobug-block", "true");
    document.body.appendChild(host);
    this.host = host;
    this.shadow = host.attachShadow({ mode: "open" });

    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && this.isOpen) {
        this.close();
      }
    };
    window.addEventListener("keydown", this.keydownHandler);
    this.render();
  }

  public open(): void {
    if (!this.host) this.mount();
    if (this.isOpen) return;
    this.lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.isOpen = true;
    this.render();
    const titleInput = this.shadow?.querySelector<HTMLInputElement>("#br-title");
    titleInput?.focus();
  }

  public close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.render();
    this.lastFocused?.focus();
  }

  public destroy(): void {
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
    this.host?.remove();
    this.host = null;
    this.shadow = null;
    this.isOpen = false;
  }

  private resolveDark(): boolean {
    if (this.options.theme === "dark") return true;
    if (this.options.theme === "light") return false;
    return typeof window !== "undefined"
      ? window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true
      : true;
  }

  private render(): void {
    if (!this.shadow) return;
    const dark = this.resolveDark();
    const accent = this.options.accentColor || "#8B5CF6";
    const pos = getPositionCss(this.options.position);
    const preview = this.options.getDiagnosticPreview();
    const consent = this.options.getConsent();

    const bg = dark ? "#111827" : "#FFFFFF";
    const surface = dark ? "#151D2E" : "#F8FAFC";
    const border = dark ? "#243044" : "#E2E8F0";
    const text = dark ? "#F8FAFC" : "#0F172A";
    const muted = dark ? "#94A3B8" : "#64748B";

    this.shadow.innerHTML = `
      <style>
        :host { all: initial; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        * { box-sizing: border-box; }
        .br-trigger {
          position: fixed; ${pos} z-index: 2147483000;
          display: inline-flex; align-items: center; gap: 8px;
          padding: 10px 16px; border-radius: 9999px; border: 1px solid ${border};
          background: ${accent}; color: #FFFFFF; font-size: 13px; font-weight: 600;
          cursor: pointer; box-shadow: 0 10px 25px rgba(0,0,0,0.35);
          transition: transform 120ms ease, opacity 120ms ease;
        }
        .br-trigger:hover { transform: translateY(-1px); opacity: 0.95; }
        .br-trigger:focus-visible { outline: 2px solid #A78BFA; outline-offset: 2px; }
        .br-backdrop {
          position: fixed; inset: 0; z-index: 2147483001;
          background: rgba(2, 6, 23, 0.65); display: flex;
          align-items: center; justify-content: center; padding: 16px;
        }
        .br-dialog {
          width: 100%; max-width: 480px; max-height: 92vh; overflow-y: auto;
          background: ${bg}; color: ${text}; border: 1px solid ${border};
          border-radius: 14px; padding: 20px; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
        }
        .br-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
        .br-title-row { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; }
        .br-close {
          background: transparent; border: none; color: ${muted}; font-size: 20px;
          cursor: pointer; width: 32px; height: 32px; border-radius: 8px;
        }
        .br-close:hover { background: ${surface}; color: ${text}; }
        .br-field { margin-bottom: 12px; }
        .br-label { display: block; font-size: 12px; font-weight: 600; color: ${muted}; margin-bottom: 5px; }
        .br-input, .br-textarea, .br-select {
          width: 100%; padding: 9px 11px; border-radius: 8px; border: 1px solid ${border};
          background: ${surface}; color: ${text}; font-size: 13px; font-family: inherit;
        }
        .br-input:focus, .br-textarea:focus, .br-select:focus {
          outline: 2px solid ${accent}; outline-offset: -1px;
        }
        .br-textarea { min-height: 76px; resize: vertical; }
        .br-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .br-box {
          padding: 10px 12px; border-radius: 8px; border: 1px solid ${border};
          background: ${surface}; margin-bottom: 12px; font-size: 12px;
        }
        .br-check { display: flex; align-items: center; gap: 8px; font-size: 12px; color: ${text}; margin-bottom: 6px; cursor: pointer; }
        .br-muted { color: ${muted}; font-size: 11px; margin-top: 4px; }
        .br-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
        .br-btn {
          padding: 9px 14px; border-radius: 8px; border: 1px solid ${border};
          font-size: 13px; font-weight: 600; cursor: pointer;
        }
        .br-btn-secondary { background: ${surface}; color: ${text}; }
        .br-btn-primary { background: ${accent}; border-color: ${accent}; color: #FFFFFF; }
        .br-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .br-status { margin-top: 10px; padding: 10px 12px; border-radius: 8px; font-size: 12px; }
        .br-status-ok { background: rgba(34,197,94,0.15); color: #22C55E; border: 1px solid rgba(34,197,94,0.3); }
        .br-status-err { background: rgba(239,68,68,0.15); color: #EF4444; border: 1px solid rgba(239,68,68,0.3); }
        .br-shot-preview { display: flex; align-items: center; gap: 8px; margin-top: 6px; font-size: 11px; color: ${muted}; }
        .br-shot-preview img { max-height: 48px; border-radius: 4px; border: 1px solid ${border}; }
        @media (max-width: 520px) {
          .br-row { grid-template-columns: 1fr; }
          .br-dialog { padding: 16px; }
        }
      </style>
      ${
        !this.isOpen
          ? `<button type="button" class="br-trigger" id="br-open" aria-label="Report a bug">
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <rect x="8" y="6" width="8" height="14" rx="4"></rect>
                 <path d="m19 7-3 2"></path><path d="m5 7 3 2"></path>
                 <path d="m19 19-3-2"></path><path d="m5 19 3-2"></path>
                 <path d="M20 13h-4"></path><path d="M4 13h4"></path>
               </svg>
               <span></span>
             </button>`
          : `<div class="br-backdrop" id="br-backdrop">
               <div class="br-dialog" role="dialog" aria-modal="true" aria-labelledby="br-heading">
                 <div class="br-header">
                   <div class="br-title-row" id="br-heading">
                     <span>Report a Bug</span>
                   </div>
                   <button type="button" class="br-close" id="br-close" aria-label="Close bug report dialog">&times;</button>
                 </div>
                 <form id="br-form">
                   <div class="br-field">
                     <label class="br-label" for="br-title">Bug title *</label>
                     <input class="br-input" id="br-title" name="title" required minlength="2" maxlength="200" placeholder="Short summary of the issue" />
                   </div>
                   <div class="br-field">
                     <label class="br-label" for="br-desc">What went wrong? *</label>
                     <textarea class="br-textarea" id="br-desc" name="description" required maxlength="5000" placeholder="Describe what happened"></textarea>
                   </div>
                   <div class="br-field">
                     <label class="br-label" for="br-expected">Expected behavior (optional)</label>
                     <input class="br-input" id="br-expected" name="expectedBehavior" maxlength="2000" placeholder="What did you expect to happen?" />
                   </div>
                   <div class="br-field">
                     <label class="br-label" for="br-steps">Steps to reproduce (optional)</label>
                     <textarea class="br-textarea" style="min-height:56px" id="br-steps" name="stepsToReproduce" maxlength="4000" placeholder="1. Click ...\n2. Observe ..."></textarea>
                   </div>
                   <div class="br-row">
                     <div class="br-field">
                       <label class="br-label" for="br-severity">Severity</label>
                       <select class="br-select" id="br-severity" name="severity">
                         <option value="LOW">Low</option>
                         <option value="MEDIUM" selected>Medium</option>
                         <option value="HIGH">High</option>
                         <option value="CRITICAL">Critical</option>
                       </select>
                     </div>
                     <div class="br-field">
                       <label class="br-label" for="br-email">Contact email (optional)</label>
                       <input class="br-input" id="br-email" name="contactEmail" type="email" maxlength="255" placeholder="you@example.com" />
                     </div>
                   </div>
                   <div class="br-field">
                     <label class="br-label" for="br-shot">Screenshot attachment (optional, max 5MB)</label>
                     <input class="br-input" id="br-shot" type="file" accept="image/png,image/jpeg,image/webp" />
                     <div id="br-shot-wrap"></div>
                   </div>
                   <div class="br-box">
                     <label class="br-check">
                       <input type="checkbox" id="br-consent-diag" ${consent.diagnostics ? "checked" : ""} />
                       <span>Share sanitized diagnostics (${preview.errorCount} errors, ${preview.networkCount} network, ${preview.actionCount} actions)</span>
                     </label>
                     ${
                       this.options.replayAvailable
                         ? `<label class="br-check">
                              <input type="checkbox" id="br-consent-replay" ${consent.sessionReplay ? "checked" : ""} />
                              <span>Attach session replay (${preview.replayEvents} masked events)</span>
                            </label>`
                         : ""
                     }
                     <div class="br-muted">Passwords, tokens, cookies, and sensitive query parameters are redacted before sending.</div>
                   </div>
                   <div id="br-status"></div>
                   <div class="br-actions">
                     <button type="button" class="br-btn br-btn-secondary" id="br-cancel">Cancel</button>
                     <button type="submit" class="br-btn br-btn-primary" id="br-submit">Submit Report</button>
                   </div>
                 </form>
               </div>
             </div>`
      }
    `;

    // Safe textContent assignment for configurable button label (prevents XSS)
    const labelSpan = this.shadow.querySelector("#br-open span");
    if (labelSpan) labelSpan.textContent = this.options.buttonLabel || "Report Bug";

    this.shadow.querySelector("#br-open")?.addEventListener("click", () => this.open());
    this.shadow.querySelector("#br-close")?.addEventListener("click", () => this.close());
    this.shadow.querySelector("#br-cancel")?.addEventListener("click", () => this.close());
    this.shadow.querySelector("#br-backdrop")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this.close();
    });

    const diagCb = this.shadow.querySelector<HTMLInputElement>("#br-consent-diag");
    diagCb?.addEventListener("change", () => {
      this.options.onConsentChange({
        diagnostics: diagCb.checked,
        errorCapture: diagCb.checked,
        networkCapture: diagCb.checked,
        actionTimeline: diagCb.checked,
      });
    });

    const replayCb = this.shadow.querySelector<HTMLInputElement>("#br-consent-replay");
    replayCb?.addEventListener("change", () => {
      this.options.onConsentChange({ sessionReplay: replayCb.checked });
    });

    const fileInput = this.shadow.querySelector<HTMLInputElement>("#br-shot");
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) {
        this.screenshotDataUrl = undefined;
        this.updateShotPreview();
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.showStatus("Screenshot exceeds 5MB limit.", false);
        fileInput.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          this.screenshotDataUrl = reader.result;
          this.updateShotPreview();
        }
      };
      reader.readAsDataURL(file);
    });

    const form = this.shadow.querySelector<HTMLFormElement>("#br-form");
    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await this.handleSubmit(form);
    });
  }

  private updateShotPreview(): void {
    const wrap = this.shadow?.querySelector("#br-shot-wrap");
    if (!wrap) return;
    if (!this.screenshotDataUrl) {
      wrap.innerHTML = "";
      return;
    }
    wrap.innerHTML = `<div class="br-shot-preview"><img alt="Attached screenshot preview" /><button type="button" class="br-btn br-btn-secondary" style="padding:3px 8px;font-size:11px" id="br-remove-shot">Remove</button></div>`;
    const img = wrap.querySelector("img");
    if (img) img.src = this.screenshotDataUrl;
    wrap.querySelector("#br-remove-shot")?.addEventListener("click", () => {
      this.screenshotDataUrl = undefined;
      const input = this.shadow?.querySelector<HTMLInputElement>("#br-shot");
      if (input) input.value = "";
      this.updateShotPreview();
    });
  }

  private showStatus(message: string, ok: boolean): void {
    const el = this.shadow?.querySelector("#br-status");
    if (!el) return;
    const div = document.createElement("div");
    div.className = `br-status ${ok ? "br-status-ok" : "br-status-err"}`;
    div.setAttribute("role", ok ? "status" : "alert");
    div.textContent = message;
    el.innerHTML = "";
    el.appendChild(div);
  }

  private async handleSubmit(form: HTMLFormElement): Promise<void> {
    const submitBtn = this.shadow?.querySelector<HTMLButtonElement>("#br-submit");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
    }
    try {
      const fd = new FormData(form);
      const diagChecked =
        this.shadow?.querySelector<HTMLInputElement>("#br-consent-diag")?.checked ?? false;
      const replayChecked =
        this.shadow?.querySelector<HTMLInputElement>("#br-consent-replay")?.checked ?? false;

      const result = await this.options.onSubmit({
        title: String(fd.get("title") ?? "").trim(),
        description: String(fd.get("description") ?? "").trim(),
        expectedBehavior: String(fd.get("expectedBehavior") ?? "").trim() || undefined,
        stepsToReproduce: String(fd.get("stepsToReproduce") ?? "").trim() || undefined,
        contactEmail: String(fd.get("contactEmail") ?? "").trim() || undefined,
        severity: (String(fd.get("severity") ?? "MEDIUM") as IssueSeverity) || "MEDIUM",
        includeDiagnostics: diagChecked,
        includeReplay: replayChecked,
        screenshotDataUrl: this.screenshotDataUrl,
      });

      if (result.ok) {
        this.showStatus(
          result.reportId
            ? `Report submitted successfully (ID: ${result.reportId.slice(0, 8)}).`
            : "Report submitted successfully.",
          true,
        );
        this.screenshotDataUrl = undefined;
        form.reset();
        this.updateShotPreview();
        setTimeout(() => this.close(), 1400);
      } else {
        this.showStatus(result.error || "Failed to submit report. Please retry.", false);
      }
    } catch {
      this.showStatus("Network error while submitting report. Please retry.", false);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Report";
      }
    }
  }
}
