import { sanitizeText, sanitizeUrl } from "@reprobug/privacy";
import type { DemoIssue } from "../types";

export const STORAGE_KEY = "reprobug_playground_issues_v1";

export const INITIAL_DEMO_ISSUES: DemoIssue[] = [
  {
    id: "demo-101",
    title: "Checkout failed when promo code is empty",
    description:
      "Clicking 'Apply Promo' with an empty field throws a TypeError and leaves the Pay button disabled.",
    expectedBehavior: "Display inline validation message without crashing the checkout form.",
    stepsToReproduce: [
      "Open the sample storefront card.",
      "Leave the promo code input blank.",
      "Click 'Apply Promo' and observe the TypeError.",
    ],
    severity: "HIGH",
    status: "OPEN",
    browser: "Safari 17.4 · macOS",
    viewport: "1440×900",
    createdAt: "2026-12-21T09:15:00Z",
    isSyntheticSample: true,
    consentReplay: true,
    consoleLogs: [
      {
        id: "c1",
        level: "error",
        name: "TypeError",
        message: sanitizeText("Cannot read properties of undefined (reading 'price') token=demo_secret_123"),
        stack: `TypeError: Cannot read properties of undefined (reading 'price')\n    at applyPromo (storefront.tsx:142:18)\n    at onClick (storefront.tsx:211:9)`,
        timestamp: "09:15:02",
      },
    ],
    networkLogs: [
      {
        id: "n1",
        method: "POST",
        url: sanitizeUrl("https://demo.reprobug.local/api/promo/validate?api_key=demo_key_abc"),
        status: 500,
        durationMs: 412,
        category: "http_error",
        note: "Authorization header, cookies, and response body excluded by default.",
      },
    ],
    timeline: [
      { id: "t1", type: "navigation", label: "Loaded /checkout", offsetSec: 0 },
      { id: "t2", type: "click", label: "Clicked button#apply-promo", offsetSec: 4 },
      { id: "t3", type: "network", label: "POST /api/promo/validate → HTTP 500 (412ms)", offsetSec: 5 },
      { id: "t4", type: "error", label: "TypeError: Cannot read properties of undefined", offsetSec: 6 },
      { id: "t5", type: "report", label: "Visitor submitted sanitized bug report", offsetSec: 12 },
    ],
  },
  {
    id: "demo-102",
    title: "Clipboard API unavailable in insecure context",
    description: "Copy button fails gracefully with a warning when navigator.clipboard is restricted.",
    expectedBehavior: "Fallback copy dialog or readable error toast should appear.",
    stepsToReproduce: [
      "Trigger the Clipboard Error scenario in the playground.",
      "Inspect the console warning and timeline marker.",
    ],
    severity: "LOW",
    status: "OPEN",
    browser: "Chrome 131 · Windows",
    viewport: "1280×800",
    createdAt: "2026-12-21T08:40:00Z",
    isSyntheticSample: true,
    consentReplay: false,
    consoleLogs: [
      {
        id: "c2",
        level: "warn",
        name: "NotAllowedError",
        message: "Clipboard write permission denied by browser policy.",
        stack: "NotAllowedError: Clipboard write permission denied\n    at copySnippet (docs.tsx:38:11)",
        timestamp: "08:40:04",
      },
    ],
    networkLogs: [],
    timeline: [
      { id: "t21", type: "navigation", label: "Loaded /docs", offsetSec: 0 },
      { id: "t22", type: "click", label: "Clicked button#copy-install", offsetSec: 3 },
      { id: "t23", type: "error", label: "NotAllowedError: Clipboard permission denied", offsetSec: 3 },
    ],
  },
  {
    id: "demo-103",
    title: "Search autocomplete responds slowly (3.4s)",
    description: "Header product search exceeded the 1.5s slow-request threshold during checkout.",
    expectedBehavior: "Autocomplete results should return in under 400ms.",
    stepsToReproduce: [
      "Open the storefront search.",
      "Trigger the Slow API Response scenario.",
    ],
    severity: "MEDIUM",
    status: "RESOLVED",
    browser: "Firefox 133 · Linux",
    viewport: "390×844",
    createdAt: "2026-12-21T07:20:00Z",
    isSyntheticSample: true,
    consentReplay: false,
    consoleLogs: [],
    networkLogs: [
      {
        id: "n31",
        method: "GET",
        url: sanitizeUrl("https://demo.reprobug.local/api/search?q=keyboard&session=demo_sid"),
        status: 200,
        durationMs: 3420,
        category: "slow_request",
        note: "Flagged by slowRequestThresholdMs policy.",
      },
    ],
    timeline: [
      { id: "t31", type: "navigation", label: "Loaded /products", offsetSec: 0 },
      { id: "t32", type: "network", label: "GET /api/search → 200 (3420ms, slow)", offsetSec: 4 },
      { id: "t33", type: "report", label: "Resolved after adding DB index", offsetSec: 16 },
    ],
  },
];

export interface ReplayFrame {
  sec: number;
  cursorX: number;
  cursorY: number;
  headline: string;
  subtext: string;
  statusBanner?: string;
  statusKind?: "info" | "error" | "success";
  activeButton?: string;
}

export const SAMPLE_REPLAY_FRAMES: ReplayFrame[] = [
  {
    sec: 0,
    cursorX: 18,
    cursorY: 22,
    headline: "Sample Storefront Loaded",
    subtext: "Pro Developer Hoodie — $49.00",
    statusBanner: "Session recording active (synthetic sample)",
    statusKind: "info",
  },
  {
    sec: 4,
    cursorX: 52,
    cursorY: 62,
    headline: "Moving to Checkout Button",
    subtext: "Password & masked fields hidden automatically",
    activeButton: "checkout",
  },
  {
    sec: 8,
    cursorX: 54,
    cursorY: 64,
    headline: "POST /api/promo/validate → HTTP 500",
    subtext: "TypeError: Cannot read properties of undefined",
    statusBanner: "Error captured: TypeError (token=[REDACTED])",
    statusKind: "error",
    activeButton: "checkout",
  },
  {
    sec: 12,
    cursorX: 82,
    cursorY: 82,
    headline: "Visitor Opens Bug Reporting Widget",
    subtext: "Reviewing sanitized diagnostics before sending",
    activeButton: "widget",
  },
  {
    sec: 18,
    cursorX: 66,
    cursorY: 72,
    headline: "Report Submitted Locally",
    subtext: "Ready for triage inside the ReproBug dashboard",
    statusBanner: "Report saved to browser-local demo workspace",
    statusKind: "success",
  },
];
