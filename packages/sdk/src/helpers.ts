import type { BrowserInfo } from "@reprobug/shared";

export function detectBrowserInfo(): BrowserInfo {
  if (typeof navigator === "undefined" || typeof window === "undefined") {
    return { device: "unknown" };
  }
  const ua = navigator.userAgent;
  let browser = "Unknown";
  let browserVersion: string | undefined;

  if (/Edg\/([\d.]+)/.test(ua)) {
    browser = "Edge";
    browserVersion = RegExp.$1;
  } else if (/Chrome\/([\d.]+)/.test(ua) && !/Chromium/.test(ua)) {
    browser = "Chrome";
    browserVersion = RegExp.$1;
  } else if (/Firefox\/([\d.]+)/.test(ua)) {
    browser = "Firefox";
    browserVersion = RegExp.$1;
  } else if (/Version\/([\d.]+).*Safari/.test(ua)) {
    browser = "Safari";
    browserVersion = RegExp.$1;
  }

  let os = "Unknown";
  if (/Windows NT/.test(ua)) os = "Windows";
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/Android/.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Linux/.test(ua)) os = "Linux";

  const width = window.innerWidth;
  let device: BrowserInfo["device"] = "desktop";
  if (/Mobi|Android.*Mobile|iPhone/i.test(ua) || width < 768) {
    device = "mobile";
  } else if (/iPad|Tablet/i.test(ua) || width < 1024) {
    device = "tablet";
  }

  return {
    browser,
    browserVersion,
    os,
    device,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    userAgent: ua.slice(0, 512),
    locale: navigator.language?.slice(0, 32),
  };
}

export function generateIdempotencyKey(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `br_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export function isUrlBlocked(url: string, endpoint: string, patterns: Array<string | RegExp>): boolean {
  const normalizedEndpoint = endpoint.replace(/\/+$/, "");
  if (normalizedEndpoint && url.startsWith(normalizedEndpoint)) return true;
  if (url.includes("/api/v1/ingest/")) return true;
  return patterns.some((pattern) =>
    typeof pattern === "string" ? url.includes(pattern) : pattern.test(url),
  );
}

/**
 * Bounded FIFO ring buffer to prevent unbounded memory growth.
 */
export class BoundedBuffer<T> {
  private items: T[] = [];
  constructor(private readonly maxSize: number) {}

  push(item: T): void {
    if (this.maxSize <= 0) return;
    if (this.items.length >= this.maxSize) {
      this.items.shift();
    }
    this.items.push(item);
  }

  getAll(): T[] {
    return [...this.items];
  }

  size(): number {
    return this.items.length;
  }

  clear(): void {
    this.items = [];
  }
}
