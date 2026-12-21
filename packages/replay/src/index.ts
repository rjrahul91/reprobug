export interface ReplayEvent {
  type: number;
  data: unknown;
  timestamp: number;
}

export interface ReplayRecorderOptions {
  /** Must be explicitly true before recording starts. */
  consentGranted: boolean;
  /** Maximum number of events kept in memory. */
  maxEvents?: number;
  /** Maximum recording duration in ms (default 5 minutes). */
  maxDurationMs?: number;
  /** Block selector for sensitive DOM trees. */
  blockSelector?: string;
  /** Mask text selector. */
  maskTextSelector?: string;
  /** Callback invoked when recording stops due to limit. */
  onLimitReached?: (reason: "max_events" | "max_duration") => void;
}

export interface ReplaySnapshot {
  sessionKey: string;
  startedAt: string;
  durationMs: number;
  viewportWidth: number;
  viewportHeight: number;
  events: ReplayEvent[];
}

function generateSessionKey(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Privacy-first wrapper around rrweb.
 * - Disabled unless `consentGranted` is strictly true.
 * - Never records retroactively before start().
 * - Masks all inputs and honors `data-reprobug-block` / `data-reprobug-mask`.
 * - Enforces bounded event count and duration.
 */
export class ReplayRecorder {
  private events: ReplayEvent[] = [];
  private stopFn: (() => void) | null = null;
  private paused = false;
  private startedAt = 0;
  private sessionKey = generateSessionKey();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly maxEvents: number;
  private readonly maxDurationMs: number;
  private readonly blockSelector: string;
  private readonly maskTextSelector: string;
  private readonly onLimitReached?: (reason: "max_events" | "max_duration") => void;

  constructor(private options: ReplayRecorderOptions) {
    this.maxEvents = options.maxEvents ?? 2000;
    this.maxDurationMs = options.maxDurationMs ?? 5 * 60 * 1000;
    this.blockSelector = options.blockSelector ?? "[data-reprobug-block], [data-private]";
    this.maskTextSelector = options.maskTextSelector ?? "[data-reprobug-mask]";
    this.onLimitReached = options.onLimitReached;
  }

  public isRecording(): boolean {
    return this.stopFn !== null && !this.paused;
  }

  public getEventCount(): number {
    return this.events.length;
  }

  public getSessionKey(): string {
    return this.sessionKey;
  }

  public async start(): Promise<boolean> {
    if (!this.options.consentGranted) return false;
    if (typeof window === "undefined" || typeof document === "undefined") return false;
    if (this.stopFn) return true;

    const rrweb = await import("rrweb");
    this.events = [];
    this.paused = false;
    this.startedAt = Date.now();
    this.sessionKey = generateSessionKey();

    const stop = rrweb.record({
      emit: (event) => {
        if (this.paused) return;
        if (this.events.length >= this.maxEvents) {
          this.stop();
          this.onLimitReached?.("max_events");
          return;
        }
        this.events.push(event as ReplayEvent);
      },
      maskAllInputs: true,
      blockSelector: this.blockSelector,
      maskTextSelector: this.maskTextSelector,
      blockClass: "reprobug-block",
      maskTextClass: "reprobug-mask",
      slimDOMOptions: {
        script: true,
        comment: true,
        headFavicon: true,
        headWhitespace: true,
      },
      sampling: {
        mousemove: 100,
        scroll: 150,
        media: 800,
        input: "last",
      },
    });

    this.stopFn = stop ?? null;
    this.timer = setTimeout(() => {
      this.stop();
      this.onLimitReached?.("max_duration");
    }, this.maxDurationMs);

    return this.stopFn !== null;
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    if (this.options.consentGranted && this.stopFn) {
      this.paused = false;
    }
  }

  public stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.stopFn) {
      try {
        this.stopFn();
      } catch {
        // Ignore teardown errors to never break host app
      }
      this.stopFn = null;
    }
    this.paused = false;
  }

  public clear(): void {
    this.events = [];
    this.startedAt = 0;
  }

  public getSnapshot(): ReplaySnapshot | null {
    if (!this.options.consentGranted || this.events.length === 0) return null;
    const durationMs = this.startedAt > 0 ? Math.max(0, Date.now() - this.startedAt) : 0;
    return {
      sessionKey: this.sessionKey,
      startedAt: new Date(this.startedAt || Date.now()).toISOString(),
      durationMs,
      viewportWidth: typeof window !== "undefined" ? window.innerWidth : 1280,
      viewportHeight: typeof window !== "undefined" ? window.innerHeight : 720,
      events: [...this.events],
    };
  }
}

export * from "./player-config.js";
