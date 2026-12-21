import {
  canCapture,
  createDefaultConsent,
  getSafeElementDescriptor,
  mergeConsent,
  sanitizeActionEvent,
  sanitizeError,
  sanitizeNetworkEvent,
  sanitizeReportPayload,
  sanitizeUrl,
} from "@reprobug/privacy";
import type {
  ActionEventInput,
  CapturedError,
  ConsentState,
  IngestReportInput,
  NetworkEventInput,
} from "@reprobug/shared";
import {
  BoundedBuffer,
  detectBrowserInfo,
  generateIdempotencyKey,
  isUrlBlocked,
} from "./helpers.js";
import type { ReproBugConfig, ManualReportInput, SubmitResult } from "./types.js";
import { ReproBugWidget } from "./widget.js";

declare const __REPROBUG_IIFE__: boolean | undefined;

export type { ReproBugConfig, ManualReportInput, SubmitResult };

interface ReplayController {
  start(): Promise<boolean>;
  stop(): void;
  clear(): void;
  getEventCount(): number;
  getSnapshot(): {
    sessionKey: string;
    durationMs: number;
    viewportWidth: number;
    viewportHeight: number;
    events: unknown[];
  } | null;
}

class ReproBugClient {
  private initialized = false;
  private config: ReproBugConfig | null = null;
  private consent: ConsentState = createDefaultConsent();
  private errorBuffer = new BoundedBuffer<CapturedError>(50);
  private networkBuffer = new BoundedBuffer<NetworkEventInput>(80);
  private actionBuffer = new BoundedBuffer<ActionEventInput>(150);
  private widget: ReproBugWidget | null = null;
  private replay: ReplayController | null = null;
  private originalFetch: typeof window.fetch | null = null;
  private originalXhrOpen: typeof XMLHttpRequest.prototype.open | null = null;
  private originalXhrSend: typeof XMLHttpRequest.prototype.send | null = null;
  private cleanupFns: Array<() => void> = [];

  public init(config: ReproBugConfig): void {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return; // SSR-safe no-op
    }
    if (this.initialized) {
      return; // Duplicate init protection
    }

    try {
      const sampleRate = config.sampleRate ?? 1;
      if (sampleRate <= 0 || Math.random() > sampleRate) {
        return;
      }

      const maxBuf = config.maxBufferSize ?? 100;
      this.errorBuffer = new BoundedBuffer(Math.min(50, maxBuf));
      this.networkBuffer = new BoundedBuffer(Math.min(100, maxBuf));
      this.actionBuffer = new BoundedBuffer(Math.min(200, maxBuf));

      this.config = {
        captureConsole: true,
        captureNetwork: true,
        captureActions: true,
        sessionReplay: false,
        maskSensitiveData: true,
        showWidget: true,
        widgetTheme: "dark",
        widgetPosition: "bottom-right",
        widgetAccentColor: "#8B5CF6",
        widgetButtonLabel: "Report Bug",
        slowRequestThresholdMs: 3000,
        blockedUrlPatterns: [],
        ...config,
      };

      this.consent = mergeConsent(createDefaultConsent(), {
        diagnostics: this.config.initialConsent?.diagnostics ?? true,
        errorCapture: this.config.initialConsent?.errorCapture ?? this.config.captureConsole ?? true,
        networkCapture:
          this.config.initialConsent?.networkCapture ?? this.config.captureNetwork ?? true,
        actionTimeline:
          this.config.initialConsent?.actionTimeline ?? this.config.captureActions ?? true,
        sessionReplay: this.config.initialConsent?.sessionReplay ?? false, // Always opt-in by default
        screenshot: this.config.initialConsent?.screenshot ?? false,
      });

      this.initialized = true;

      if (this.config.captureConsole) this.installErrorListeners();
      if (this.config.captureNetwork) this.installNetworkListeners();
      if (this.config.captureActions) this.installActionListeners();

      if (this.config.showWidget) {
        this.widget = new ReproBugWidget({
          theme: this.config.widgetTheme ?? "dark",
          position: this.config.widgetPosition ?? "bottom-right",
          accentColor: this.config.widgetAccentColor ?? "#8B5CF6",
          buttonLabel: this.config.widgetButtonLabel ?? "Report Bug",
          replayAvailable: Boolean(this.config.sessionReplay),
          getConsent: () => ({ ...this.consent }),
          getDiagnosticPreview: () => ({
            errorCount: this.errorBuffer.size(),
            networkCount: this.networkBuffer.size(),
            actionCount: this.actionBuffer.size(),
            replayEvents: this.replay?.getEventCount() ?? 0,
            pageUrl: sanitizeUrl(window.location.href),
          }),
          onSubmit: (input) => this.submitReport(input),
          onConsentChange: (patch) => this.setConsent(patch),
        });
        this.widget.mount();
      }

      if (this.config.sessionReplay && this.consent.sessionReplay) {
        void this.startReplayIfAvailable();
      }
    } catch (err) {
      this.config?.onError?.(err);
    }
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public openWidget(): void {
    this.widget?.open();
  }

  public closeWidget(): void {
    this.widget?.close();
  }

  public setConsent(patch: Partial<Omit<ConsentState, "updatedAt">>): void {
    this.consent = mergeConsent(this.consent, patch);
    if (!this.consent.diagnostics) {
      this.errorBuffer.clear();
      this.networkBuffer.clear();
      this.actionBuffer.clear();
    }
    if (this.consent.sessionReplay && this.config?.sessionReplay) {
      void this.startReplayIfAvailable();
    } else if (!this.consent.sessionReplay && this.replay) {
      this.replay.stop();
      this.replay.clear();
    }
  }

  public revokeConsent(): void {
    this.consent = createDefaultConsent();
    this.errorBuffer.clear();
    this.networkBuffer.clear();
    this.actionBuffer.clear();
    if (this.replay) {
      this.replay.stop();
      this.replay.clear();
    }
  }

  public getConsent(): ConsentState {
    return { ...this.consent };
  }

  public captureError(error: unknown): void {
    if (!this.initialized || !canCapture(this.consent, "errorCapture")) return;
    try {
      const errObj =
        error instanceof Error
          ? error
          : new Error(typeof error === "string" ? error : "Captured non-Error value");
      const captured = sanitizeError({
        name: errObj.name || "Error",
        message: errObj.message || String(error),
        stack: errObj.stack,
        url: typeof window !== "undefined" ? sanitizeUrl(window.location.href) : undefined,
        timestamp: new Date().toISOString(),
        release: this.config?.release,
      });
      this.errorBuffer.push(captured);
      if (canCapture(this.consent, "actionTimeline")) {
        this.actionBuffer.push(
          sanitizeActionEvent({
            type: "error",
            label: `${captured.name}: ${captured.message}`.slice(0, 180),
            timestamp: captured.timestamp,
          }),
        );
      }
    } catch {
      // Never break host app
    }
  }

  public async submitReport(input: ManualReportInput): Promise<SubmitResult> {
    if (!this.config) {
      return { ok: false, error: "ReproBug SDK is not initialized." };
    }

    const includeDiag = input.includeDiagnostics ?? this.consent.diagnostics;
    const includeReplay = Boolean(
      input.includeReplay && this.consent.sessionReplay && this.replay?.getEventCount(),
    );

    let replaySessionId: string | undefined;
    if (includeReplay && this.replay) {
      const snapshot = this.replay.getSnapshot();
      if (snapshot && snapshot.events.length > 0) {
        replaySessionId = snapshot.sessionKey;
        await this.sendWithRetry("/api/v1/ingest/replays", {
          sessionKey: snapshot.sessionKey,
          consentGranted: true,
          pageUrl: sanitizeUrl(window.location.href),
          durationMs: snapshot.durationMs,
          viewportWidth: snapshot.viewportWidth,
          viewportHeight: snapshot.viewportHeight,
          events: snapshot.events,
        }).catch(() => undefined);
      }
    }

    const rawPayload: IngestReportInput = {
      idempotencyKey: generateIdempotencyKey(),
      title: input.title,
      description: input.description,
      expectedBehavior: input.expectedBehavior,
      stepsToReproduce: input.stepsToReproduce,
      contactEmail: input.contactEmail,
      severity: input.severity ?? "MEDIUM",
      pageUrl: typeof window !== "undefined" ? sanitizeUrl(window.location.href) : undefined,
      release: this.config.release,
      tags: input.tags,
      browser: detectBrowserInfo(),
      consent: this.consent,
      errors: includeDiag && this.consent.errorCapture ? this.errorBuffer.getAll() : undefined,
      networkEvents:
        includeDiag && this.consent.networkCapture ? this.networkBuffer.getAll() : undefined,
      actionEvents:
        includeDiag && this.consent.actionTimeline ? this.actionBuffer.getAll() : undefined,
      screenshotDataUrl: input.screenshotDataUrl,
      replaySessionId,
    };

    const payload = sanitizeReportPayload(rawPayload);

    try {
      const res = await this.sendWithRetry("/api/v1/ingest/reports", payload);
      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { id?: string };
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.ok) {
        return {
          ok: false,
          error: body?.error?.message || `Server responded with HTTP ${res.status}`,
        };
      }

      const reportId = body.data?.id;
      if (reportId) this.config.onReportSubmitted?.(reportId);
      return { ok: true, reportId };
    } catch (err) {
      this.config.onError?.(err);
      return { ok: false, error: "Could not reach ReproBug server. Please try again." };
    }
  }

  public destroy(): void {
    for (const fn of this.cleanupFns) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
    this.cleanupFns = [];

    if (this.originalFetch && typeof window !== "undefined") {
      window.fetch = this.originalFetch;
      this.originalFetch = null;
    }
    if (this.originalXhrOpen && typeof XMLHttpRequest !== "undefined") {
      XMLHttpRequest.prototype.open = this.originalXhrOpen;
      this.originalXhrOpen = null;
    }
    if (this.originalXhrSend && typeof XMLHttpRequest !== "undefined") {
      XMLHttpRequest.prototype.send = this.originalXhrSend;
      this.originalXhrSend = null;
    }

    this.replay?.stop();
    this.replay?.clear();
    this.replay = null;

    this.widget?.destroy();
    this.widget = null;

    this.errorBuffer.clear();
    this.networkBuffer.clear();
    this.actionBuffer.clear();
    this.config = null;
    this.initialized = false;
  }

  private async startReplayIfAvailable(): Promise<void> {
    if (typeof window === "undefined" || !this.consent.sessionReplay) return;
    try {
      if (!this.replay) {
        if (typeof __REPROBUG_IIFE__ !== "undefined" && __REPROBUG_IIFE__) {
          const globalReplay = (window as unknown as {
            ReproBugReplay?: { ReplayRecorder: new (opts: { consentGranted: boolean }) => ReplayController };
          }).ReproBugReplay;
          if (!globalReplay) return;
          this.replay = new globalReplay.ReplayRecorder({ consentGranted: true });
        } else {
          const mod = await import("@reprobug/replay");
          this.replay = new mod.ReplayRecorder({ consentGranted: true });
        }
      }
      await this.replay.start();
    } catch {
      // Optional replay package unavailable; continue gracefully
    }
  }

  private async sendWithRetry(path: string, body: unknown, maxRetries = 2): Promise<Response> {
    if (!this.config) throw new Error("Not initialized");
    const url = `${this.config.endpoint.replace(/\/+$/, "")}${path}`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-ReproBug-Project": this.config.projectId,
      "X-ReproBug-Key": this.config.publicKey,
    };

    const fetcher = this.originalFetch ?? window.fetch.bind(window);
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetcher(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          keepalive: true,
        });
        if (res.status < 500 && res.status !== 429) {
          return res;
        }
        lastError = new Error(`HTTP ${res.status}`);
      } catch (err) {
        lastError = err;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
      }
    }
    throw lastError;
  }

  private installErrorListeners(): void {
    const onError = (event: ErrorEvent) => {
      if (!canCapture(this.consent, "errorCapture")) return;
      const err = sanitizeError({
        name: event.error?.name || "Error",
        message: event.message || "Script error",
        stack: event.error?.stack,
        sourceFile: event.filename || undefined,
        line: typeof event.lineno === "number" ? event.lineno : undefined,
        column: typeof event.colno === "number" ? event.colno : undefined,
        url: sanitizeUrl(window.location.href),
        timestamp: new Date().toISOString(),
        release: this.config?.release,
      });
      this.errorBuffer.push(err);
      if (canCapture(this.consent, "actionTimeline")) {
        this.actionBuffer.push(
          sanitizeActionEvent({
            type: "error",
            label: `${err.name}: ${err.message}`.slice(0, 180),
            timestamp: err.timestamp,
          }),
        );
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      if (!canCapture(this.consent, "errorCapture")) return;
      const reason = event.reason;
      const name = reason instanceof Error ? reason.name : "UnhandledRejection";
      const message =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
            ? reason
            : "Unhandled promise rejection";
      const err = sanitizeError({
        name,
        message,
        stack: reason instanceof Error ? reason.stack : undefined,
        url: sanitizeUrl(window.location.href),
        timestamp: new Date().toISOString(),
        release: this.config?.release,
      });
      this.errorBuffer.push(err);
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    this.cleanupFns.push(() => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    });
  }

  private installNetworkListeners(): void {
    if (!this.config) return;
    const endpoint = this.config.endpoint;
    const patterns = this.config.blockedUrlPatterns ?? [];
    const slowThreshold = this.config.slowRequestThresholdMs ?? 3000;

    if (typeof window.fetch === "function" && !this.originalFetch) {
      const origFetch = window.fetch.bind(window);
      this.originalFetch = origFetch;
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const rawUrl =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.toString()
              : input.url;
        if (isUrlBlocked(rawUrl, endpoint, patterns)) {
          return origFetch(input, init);
        }
        const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
        const start = performance.now();
        try {
          const response = await origFetch(input, init);
          const durationMs = Math.round(performance.now() - start);
          if (canCapture(this.consent, "networkCapture")) {
            if (!response.ok || durationMs >= slowThreshold) {
              this.networkBuffer.push(
                sanitizeNetworkEvent({
                  method,
                  url: rawUrl,
                  status: response.status,
                  durationMs,
                  failureCategory: !response.ok ? "http_error" : "slow_request",
                  timestamp: new Date().toISOString(),
                }),
              );
            }
          }
          return response; // Never consumes response stream
        } catch (err) {
          const durationMs = Math.round(performance.now() - start);
          if (canCapture(this.consent, "networkCapture")) {
            const isAbort = err instanceof DOMException && err.name === "AbortError";
            this.networkBuffer.push(
              sanitizeNetworkEvent({
                method,
                url: rawUrl,
                durationMs,
                failureCategory: isAbort ? "aborted" : "network_error",
                errorMessage: err instanceof Error ? err.message : "Network request failed",
                timestamp: new Date().toISOString(),
              }),
            );
          }
          throw err;
        }
      };
    }

    if (typeof XMLHttpRequest !== "undefined" && !this.originalXhrOpen) {
      const origOpen = XMLHttpRequest.prototype.open;
      const origSend = XMLHttpRequest.prototype.send;
      this.originalXhrOpen = origOpen;
      this.originalXhrSend = origSend;
      const self = this;

      const metaMap = new WeakMap<XMLHttpRequest, { method: string; url: string; start: number }>();

      XMLHttpRequest.prototype.open = function (
        this: XMLHttpRequest,
        method: string,
        url: string | URL,
        ...rest: unknown[]
      ) {
        metaMap.set(this, { method: method.toUpperCase(), url: String(url), start: 0 });
        return origOpen.apply(this, [method, url, ...rest] as Parameters<typeof origOpen>);
      };

      XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
        const meta = metaMap.get(this);
        if (meta && !isUrlBlocked(meta.url, endpoint, patterns)) {
          meta.start = performance.now();
          this.addEventListener("loadend", () => {
            if (!canCapture(self.consent, "networkCapture")) return;
            const durationMs = Math.round(performance.now() - meta.start);
            if (this.status === 0 || this.status >= 400 || durationMs >= slowThreshold) {
              self.networkBuffer.push(
                sanitizeNetworkEvent({
                  method: meta.method,
                  url: meta.url,
                  status: this.status,
                  durationMs,
                  failureCategory: this.status === 0 ? "network_error" : this.status >= 400 ? "http_error" : "slow_request",
                  timestamp: new Date().toISOString(),
                }),
              );
            }
          });
        }
        return origSend.call(this, body);
      };
    }
  }

  private installActionListeners(): void {
    const onClick = (e: MouseEvent) => {
      if (!canCapture(this.consent, "actionTimeline")) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("#reprobug-widget-root")) return;
      const desc = getSafeElementDescriptor(target);
      this.actionBuffer.push(
        sanitizeActionEvent({
          type: "click",
          label: `Click ${desc}`,
          target: desc,
          url: sanitizeUrl(window.location.href),
          timestamp: new Date().toISOString(),
        }),
      );
    };

    const onPopState = () => {
      if (!canCapture(this.consent, "actionTimeline")) return;
      this.actionBuffer.push(
        sanitizeActionEvent({
          type: "navigation",
          label: `Navigate ${sanitizeUrl(window.location.pathname + window.location.search)}`,
          url: sanitizeUrl(window.location.href),
          timestamp: new Date().toISOString(),
        }),
      );
    };

    let lastScrollMilestone = 0;
    const onScroll = () => {
      if (!canCapture(this.consent, "actionTimeline")) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.round((window.scrollY / maxScroll) * 100));
      const milestone = Math.floor(pct / 25) * 25;
      if (milestone > 0 && milestone !== lastScrollMilestone) {
        lastScrollMilestone = milestone;
        this.actionBuffer.push(
          sanitizeActionEvent({
            type: "scroll",
            label: `Scroll ${milestone}%`,
            timestamp: new Date().toISOString(),
          }),
        );
      }
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("scroll", onScroll, { passive: true });
    this.cleanupFns.push(() => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("scroll", onScroll);
    });
  }
}

export const ReproBug = new ReproBugClient();
export default ReproBug;
