export type DemoSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type DemoStatus = "OPEN" | "RESOLVED";

export interface DemoConsoleEntry {
  id: string;
  level: "error" | "warn" | "info";
  name: string;
  message: string;
  stack: string;
  timestamp: string;
}

export interface DemoNetworkEntry {
  id: string;
  method: string;
  url: string;
  status: number;
  durationMs: number;
  category: "http_error" | "slow_request" | "network_error";
  note: string;
}

export interface DemoTimelineEntry {
  id: string;
  type: "navigation" | "click" | "network" | "error" | "report";
  label: string;
  offsetSec: number;
}

export interface DemoIssue {
  id: string;
  title: string;
  description: string;
  expectedBehavior: string;
  stepsToReproduce: string[];
  severity: DemoSeverity;
  status: DemoStatus;
  browser: string;
  viewport: string;
  createdAt: string;
  isSyntheticSample: boolean;
  consentReplay: boolean;
  consoleLogs: DemoConsoleEntry[];
  networkLogs: DemoNetworkEntry[];
  timeline: DemoTimelineEntry[];
}
