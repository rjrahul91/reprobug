import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  Clipboard,
  Clock,
  Copy,
  Download,
  Github,
  Menu,
  Moon,
  Network,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { sanitizeText, sanitizeUrl } from "@reprobug/privacy";
import { ReproBugLogo } from "./components/Logo";
import { PrivacyLab } from "./components/PrivacyLab";
import { ReplayView } from "./components/ReplayView";
import { ReportModal } from "./components/ReportModal";
import { INITIAL_DEMO_ISSUES, STORAGE_KEY } from "./data/seed";
import type {
  DemoConsoleEntry,
  DemoIssue,
  DemoNetworkEntry,
  DemoSeverity,
  DemoStatus,
  DemoTimelineEntry,
} from "./types";

type DashTab = "overview" | "issues" | "sessions" | "console" | "network" | "privacy";
type DetailTab = "overview" | "console" | "network" | "timeline" | "replay" | "privacy";

const CLONE_CMD = "git clone https://github.com/rjrahul91/reprobug.git";
const DOCKER_CMD = "cd reprobug && cp .env.example .env && docker compose up -d --build";
const SDK_CODE = `import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "PROJECT_ID",
  publicKey: "PUBLIC_INGESTION_KEY",
  endpoint: "https://your-reprobug-instance.com",
  captureConsole: true,
  captureNetwork: true,
  captureActions: true,
  sessionReplay: false,
  maskSensitiveData: true
});`;

function sevClass(sev: DemoSeverity): string {
  switch (sev) {
    case "CRITICAL":
      return "border-red-500/40 bg-red-500/15 text-red-400";
    case "HIGH":
      return "border-amber-500/40 bg-amber-500/15 text-amber-300";
    case "MEDIUM":
      return "border-violet-500/40 bg-violet-500/15 text-violet-300";
    default:
      return "border-slate-500/40 bg-slate-500/15 text-slate-300";
  }
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [issues, setIssues] = useState<DemoIssue[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as DemoIssue[];
    } catch {
      // fallback to seed
    }
    return INITIAL_DEMO_ISSUES;
  });

  // Live Playground state
  const [liveConsole, setLiveConsole] = useState<DemoConsoleEntry[]>([]);
  const [liveNetwork, setLiveNetwork] = useState<DemoNetworkEntry[]>([]);
  const [liveTimeline, setLiveTimeline] = useState<DemoTimelineEntry[]>([
    { id: "init-1", type: "navigation", label: "Demo storefront loaded", offsetSec: 0 },
  ]);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [suggestedTitle, setSuggestedTitle] = useState("Checkout failed on empty promo code");
  const [announcement, setAnnouncement] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  // Dashboard state
  const [dashTab, setDashTab] = useState<DashTab>("overview");
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DEMO_ISSUES[0].id);
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DemoStatus>("ALL");
  const [sevFilter, setSevFilter] = useState<"ALL" | DemoSeverity>("ALL");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(issues));
    } catch {
      // ignore storage quota errors
    }
  }, [issues]);

  const copyText = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    setAnnouncement("Copied to clipboard.");
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const announce = (msg: string) => setAnnouncement(msg);

  // Scenario triggers (100% browser-local synthetic data)
  const triggerScenario = (kind: "checkout" | "typeerror" | "network" | "slow" | "clipboard" | "privacy") => {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    const offset = liveTimeline.length * 2;

    if (kind === "checkout") {
      setLiveTimeline((p) => [
        ...p,
        { id: `t-${Date.now()}-1`, type: "click", label: "Checkout button clicked", offsetSec: offset },
        { id: `t-${Date.now()}-2`, type: "network", label: "POST /api/promo/validate → HTTP 500", offsetSec: offset + 1 },
        { id: `t-${Date.now()}-3`, type: "error", label: "TypeError: Cannot read 'price'", offsetSec: offset + 1 },
      ]);
      setLiveNetwork((p) => [
        {
          id: `n-${Date.now()}`,
          method: "POST",
          url: sanitizeUrl("https://demo.reprobug.local/api/promo/validate?api_key=demo_secret"),
          status: 500,
          durationMs: 412,
          category: "http_error",
          note: "Synthetic HTTP 500 (demo only). Headers & body excluded.",
        },
        ...p,
      ]);
      setLiveConsole((p) => [
        {
          id: `c-${Date.now()}`,
          level: "error",
          name: "TypeError",
          message: sanitizeText("Cannot read properties of undefined (reading 'price') token=demo_secret_123"),
          stack: "TypeError: Cannot read properties of undefined (reading 'price')\n    at applyPromo (storefront.tsx:142:18)\n    at HTMLButtonElement.onClick (storefront.tsx:211:9)",
          timestamp: ts,
        },
        ...p,
      ]);
      setSuggestedTitle("Broken checkout: HTTP 500 & TypeError");
      setActiveStep(2);
      announce("Broken checkout error captured. You can now click Report a Bug.");
    } else if (kind === "typeerror") {
      setLiveConsole((p) => [
        {
          id: `c-${Date.now()}`,
          level: "error",
          name: "TypeError",
          message: "Cannot invoke method 'toFixed' on undefined",
          stack: "TypeError: Cannot invoke method 'toFixed' on undefined\n    at formatTotal (cart.ts:27:14)",
          timestamp: ts,
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        ...p,
        { id: `t-${Date.now()}`, type: "error", label: "TypeError: formatTotal failed", offsetSec: offset },
      ]);
      setSuggestedTitle("Cart total calculation threw TypeError");
      setActiveStep(2);
      announce("Synthetic TypeError captured.");
    } else if (kind === "network") {
      setLiveNetwork((p) => [
        {
          id: `n-${Date.now()}`,
          method: "GET",
          url: sanitizeUrl("https://demo.reprobug.local/api/orders?token=demo_token_xyz"),
          status: 503,
          durationMs: 620,
          category: "http_error",
          note: "Synthetic 503 Service Unavailable. Token query param redacted.",
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        ...p,
        { id: `t-${Date.now()}`, type: "network", label: "GET /api/orders → HTTP 503 (620ms)", offsetSec: offset },
      ]);
      setSuggestedTitle("Orders API returned HTTP 503");
      setActiveStep(2);
      announce("Failed API request captured with redacted token.");
    } else if (kind === "slow") {
      setLiveNetwork((p) => [
        {
          id: `n-${Date.now()}`,
          method: "GET",
          url: "https://demo.reprobug.local/api/search?q=hoodie",
          status: 200,
          durationMs: 3250,
          category: "slow_request",
          note: "Exceeded slowRequestThresholdMs (synthetic demo latency).",
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        ...p,
        { id: `t-${Date.now()}`, type: "network", label: "GET /api/search → 200 (3250ms, slow)", offsetSec: offset },
      ]);
      setSuggestedTitle("Slow search API response (3.25s)");
      setActiveStep(2);
      announce("Slow API response captured.");
    } else if (kind === "clipboard") {
      setLiveConsole((p) => [
        {
          id: `c-${Date.now()}`,
          level: "warn",
          name: "NotAllowedError",
          message: "Clipboard API unavailable in restricted iframe/context.",
          stack: "NotAllowedError: Write permission denied\n    at copyInstallCmd (widget.ts:88:12)",
          timestamp: ts,
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        ...p,
        { id: `t-${Date.now()}`, type: "error", label: "Clipboard write denied (NotAllowedError)", offsetSec: offset },
      ]);
      setSuggestedTitle("Clipboard copy failed in restricted context");
      setActiveStep(2);
      announce("Clipboard warning captured.");
    } else if (kind === "privacy") {
      setDashTab("privacy");
      document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
      announce("Opened Interactive Privacy Lab.");
    }
  };

  const resetPlayground = () => {
    setLiveConsole([]);
    setLiveNetwork([]);
    setLiveTimeline([{ id: "init-1", type: "navigation", label: "Demo storefront loaded", offsetSec: 0 }]);
    setActiveStep(1);
    announce("Playground events reset.");
  };

  const handleReportSubmit = (input: {
    title: string;
    description: string;
    expectedBehavior: string;
    severity: DemoSeverity;
    shareDiagnostics: boolean;
    consentReplay: boolean;
  }) => {
    const newId = `user-${Date.now().toString(36)}`;
    const newIssue: DemoIssue = {
      id: newId,
      title: sanitizeText(input.title),
      description: sanitizeText(input.description),
      expectedBehavior: sanitizeText(input.expectedBehavior),
      stepsToReproduce: [
        "Opened ReproBug Interactive Playground.",
        "Triggered a synthetic scenario.",
        "Submitted report via local demo widget.",
      ],
      severity: input.severity,
      status: "OPEN",
      browser: navigator.userAgent.includes("Chrome") ? "Chrome · Browser" : "Web Browser",
      viewport: `${window.innerWidth}×${window.innerHeight}`,
      createdAt: new Date().toISOString(),
      isSyntheticSample: false,
      consentReplay: input.consentReplay,
      consoleLogs: input.shareDiagnostics ? liveConsole : [],
      networkLogs: input.shareDiagnostics ? liveNetwork : [],
      timeline: input.shareDiagnostics
        ? [...liveTimeline, { id: `rep-${Date.now()}`, type: "report", label: "Submitted local bug report", offsetSec: liveTimeline.length * 2 }]
        : [],
    };
    setIssues((prev) => [newIssue, ...prev]);
    setSelectedId(newId);
    setDashTab("issues");
    setDetailTab("overview");
    setActiveStep(3);
    setModalOpen(false);
    announce(`Bug report "${newIssue.title}" saved to local demo workspace.`);
    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
  };

  const selectedIssue = issues.find((i) => i.id === selectedId) ?? issues[0] ?? null;

  const filteredIssues = useMemo(() => {
    return issues.filter((i) => {
      if (statusFilter !== "ALL" && i.status !== statusFilter) return false;
      if (sevFilter !== "ALL" && i.severity !== sevFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [issues, search, statusFilter, sevFilter]);

  const stats = useMemo(() => {
    const open = issues.filter((i) => i.status === "OPEN").length;
    const resolved = issues.filter((i) => i.status === "RESOLVED").length;
    const errors = issues.reduce((acc, i) => acc + i.consoleLogs.length, 0);
    return { total: issues.length, open, resolved, errors };
  }, [issues]);

  const toggleResolve = (id: string) => {
    setIssues((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next: DemoStatus = i.status === "OPEN" ? "RESOLVED" : "OPEN";
        if (next === "RESOLVED") setActiveStep(4);
        announce(`Issue marked ${next.toLowerCase()}.`);
        return { ...i, status: next };
      }),
    );
  };

  const allConsoleLogs = issues.flatMap((i) => i.consoleLogs.map((c) => ({ ...c, issueTitle: i.title, issueId: i.id })));
  const allNetworkLogs = issues.flatMap((i) => i.networkLogs.map((n) => ({ ...n, issueTitle: i.title, issueId: i.id })));

  const navButtons: Array<{ id: DashTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "issues", label: "Issues", icon: Bug },
    { id: "sessions", label: "Sessions", icon: Play },
    { id: "console", label: "Console", icon: Terminal },
    { id: "network", label: "Network", icon: Network },
    { id: "privacy", label: "Privacy", icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen">
      <a href="#playground" className="skip-link">
        Skip to interactive playground
      </a>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b backdrop-blur bg-[var(--bg)]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#top" className="rounded-md">
            <ReproBugLogo />
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm text-[var(--muted)]" aria-label="Primary">
            <a href="#playground" className="hover:text-[var(--text)]">Playground</a>
            <a href="#workspace" className="hover:text-[var(--text)]">Dashboard</a>
            <a href="#features" className="hover:text-[var(--text)]">Features</a>
            <a href="#quickstart" className="hover:text-[var(--text)]">Docs</a>
            <a
              href="https://github.com/rjrahul91/reprobug"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--text)]"
            >
              <Github className="h-4 w-4" /> GitHub
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="rounded-lg border p-2.5 text-[var(--muted)] hover:text-[var(--text)] min-h-[40px] min-w-[40px] inline-flex items-center justify-center"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300 mb-5">
              <span>Public Interactive Demo</span>
              <span aria-hidden="true">•</span>
              <span>Browser-Local Only</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Every bug has a story.
            </h1>
            <p className="mt-3 text-lg font-medium text-violet-400">
              Reproduce bugs without the guesswork.
            </p>
            <p className="mt-3 text-sm sm:text-base text-[var(--muted)] max-w-lg leading-relaxed">
              Privacy-first debugging for modern developers. Trigger synthetic errors below, submit a sanitized report, inspect diagnostics, and replay sessions — completely inside your browser.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#playground" className="rb-btn-primary px-5 py-3 text-sm inline-flex items-center gap-2 min-h-[44px]">
                <Play className="h-4 w-4" /> Launch Playground
              </a>
              <a
                href="https://github.com/rjrahul91/reprobug"
                target="_blank"
                rel="noreferrer"
                className="rb-btn-secondary px-5 py-3 text-sm inline-flex items-center gap-2 min-h-[44px]"
              >
                <Github className="h-4 w-4" /> View on GitHub
              </a>
            </div>
          </div>

          <div className="rb-card p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--muted)] uppercase tracking-wider">Live Bug Report Preview</span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300 font-semibold">
                SYNTHETIC
              </span>
            </div>
            <div>
              <div className="text-lg font-bold">Checkout failed</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-red-400">TypeError</span>
                <span aria-hidden="true" className="text-[var(--muted)]">•</span>
                <span className="text-[var(--muted)]">Safari · Mobile</span>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[var(--muted)] font-mono">
                <span>Timeline</span>
                <span>00:08 / 00:18</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-2)] overflow-hidden">
                <div className="h-full w-1/2 rounded-full bg-violet-500" />
              </div>
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 font-mono text-red-300">
                POST /api/promo/validate · HTTP 500 · 412ms
              </div>
            </div>
          </div>
        </section>

        {/* Credibility bar */}
        <div className="border-y bg-[var(--bg-2)]/60">
          <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-semibold text-[var(--muted)]">
            <span>Open Source</span>
            <span>MIT License</span>
            <span className="font-mono text-violet-400">9.46 KB gzipped core SDK</span>
            <span>Self-Hosted PostgreSQL</span>
          </div>
        </div>

        {/* Interactive Playground */}
        <section id="playground" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Interactive Playground</h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Follow the guided 4-step workflow. All data stays locally in your browser.
              </p>
            </div>
            <button type="button" onClick={resetPlayground} className="rb-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 min-h-[40px]">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
            </button>
          </div>

          {/* Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold" role="list" aria-label="Demo steps">
            {[
              { n: 1, label: "Trigger Error" },
              { n: 2, label: "Report Bug" },
              { n: 3, label: "Inspect Diagnostics" },
              { n: 4, label: "Resolve Issue" },
            ].map((s) => (
              <div
                key={s.n}
                role="listitem"
                className={`rounded-lg border px-3 py-2 flex items-center gap-2 ${
                  activeStep >= s.n
                    ? "border-violet-500/50 bg-violet-500/15 text-violet-300"
                    : "bg-[var(--card)] text-[var(--muted)]"
                }`}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/30 font-mono text-[11px]">
                  {s.n}
                </span>
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          {/* Split Playground */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Demo App */}
            <div className="rb-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-3 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[var(--muted)]">Demo Application</span>
                <span className="text-amber-300 font-mono">Intentional Demo Errors</span>
              </div>

              <div className="rounded-xl border bg-[var(--bg-2)] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-bold">Pro Developer Hoodie</div>
                  <div className="text-xs text-[var(--muted)]">Sample Storefront • $49.00</div>
                </div>
                <button
                  type="button"
                  onClick={() => triggerScenario("checkout")}
                  className="rounded-lg bg-red-600 hover:bg-red-500 text-white px-4 py-2.5 text-xs font-semibold min-h-[44px]"
                >
                  Broken Checkout Button
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <button type="button" onClick={() => triggerScenario("typeerror")} className="rb-btn-secondary px-3 py-2.5 min-h-[44px]">
                  JS TypeError
                </button>
                <button type="button" onClick={() => triggerScenario("network")} className="rb-btn-secondary px-3 py-2.5 min-h-[44px]">
                  Failed API Request
                </button>
                <button type="button" onClick={() => triggerScenario("slow")} className="rb-btn-secondary px-3 py-2.5 min-h-[44px]">
                  Slow API Response
                </button>
                <button type="button" onClick={() => triggerScenario("clipboard")} className="rb-btn-secondary px-3 py-2.5 min-h-[44px]">
                  Clipboard Error
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="rb-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <Bug className="h-4 w-4" /> Report a Bug
                </button>
                <button
                  type="button"
                  onClick={() => triggerScenario("privacy")}
                  className="rb-btn-secondary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-400" /> Privacy Masking Demo
                </button>
              </div>
            </div>

            {/* Debugger Stream */}
            <div className="rb-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b pb-3 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[var(--muted)]">ReproBug Debugger</span>
                  <span className="font-mono text-[var(--muted)]">
                    {liveConsole.length} err · {liveNetwork.length} net
                  </span>
                </div>
                <ul className="space-y-2 max-h-[250px] overflow-y-auto text-xs font-mono">
                  {liveTimeline.map((ev) => (
                    <li
                      key={ev.id}
                      className="flex items-center gap-2 rounded-lg border bg-[var(--bg-2)] px-3 py-2"
                    >
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          ev.type === "error"
                            ? "bg-red-500"
                            : ev.type === "network"
                              ? "bg-amber-400"
                              : "bg-violet-400"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate flex-1">{ev.label}</span>
                      <span className="text-[var(--muted)] shrink-0">+{ev.offsetSec}s</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#workspace"
                onClick={() => setDashTab("issues")}
                className="rb-btn-secondary px-4 py-2.5 text-xs text-center min-h-[44px] inline-flex items-center justify-center"
              >
                Inspect Report in Dashboard →
              </a>
            </div>
          </div>
        </section>

        {/* Interactive Debugging Dashboard */}
        <section id="workspace" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rb-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-[var(--bg-2)] px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileDrawer((v) => !v)}
                  aria-label="Toggle workspace menu"
                  className="md:hidden rounded-lg border p-2"
                >
                  {mobileDrawer ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
                <span className="font-bold text-sm">Playground Workspace</span>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  Demo Mode (localStorage)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIssues(INITIAL_DEMO_ISSUES);
                    setSelectedId(INITIAL_DEMO_ISSUES[0].id);
                    announce("Synthetic demo data restored.");
                  }}
                  className="rb-btn-secondary px-3 py-1.5"
                >
                  Reset Data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Clear all local demo reports?")) {
                      setIssues([]);
                      announce("All demo reports cleared.");
                    }
                  }}
                  className="rb-btn-secondary px-3 py-1.5 text-red-400 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-[200px_1fr] min-h-[480px]">
              {/* Sidebar */}
              <aside className={`${mobileDrawer ? "block" : "hidden"} md:block border-b md:border-b-0 md:border-r bg-[var(--bg-2)]/50 p-2 space-y-1`}>
                {navButtons.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDashTab(item.id);
                        setMobileDrawer(false);
                      }}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium min-h-[40px] ${
                        dashTab === item.id
                          ? "bg-violet-500/15 text-violet-300"
                          : "text-[var(--muted)] hover:bg-[var(--card)] hover:text-[var(--text)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </aside>

              {/* Workspace Body */}
              <div className="p-4 sm:p-6 space-y-5 overflow-x-hidden">
                {dashTab === "overview" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      {[
                        { label: "Reports", val: stats.total, icon: Bug, cls: "text-violet-400" },
                        { label: "Open", val: stats.open, icon: AlertTriangle, cls: "text-amber-400" },
                        { label: "Resolved", val: stats.resolved, icon: CheckCircle2, cls: "text-emerald-400" },
                        { label: "Errors", val: stats.errors, icon: Terminal, cls: "text-red-400" },
                      ].map((k) => {
                        const Icon = k.icon;
                        return (
                          <div key={k.label} className="rounded-lg border bg-[var(--bg-2)] p-4">
                            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                              <span>{k.label}</span>
                              <Icon className={`h-4 w-4 ${k.cls}`} />
                            </div>
                            <div className="mt-1.5 text-2xl font-bold tabular-nums">{k.val}</div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">Recent Issues (Synthetic Demo Data)</h3>
                      {issues.length === 0 ? (
                        <div className="rounded-lg border p-6 text-center text-xs text-[var(--muted)]">
                          No demo reports stored. Trigger a scenario above or click Reset Data.
                        </div>
                      ) : (
                        <div className="divide-y rounded-lg border">
                          {issues.slice(0, 5).map((issue) => (
                            <button
                              key={issue.id}
                              type="button"
                              onClick={() => {
                                setSelectedId(issue.id);
                                setDashTab("issues");
                                setDetailTab("overview");
                              }}
                              className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left text-xs hover:bg-[var(--bg-2)]"
                            >
                              <span className="font-medium">{issue.title}</span>
                              <span className="flex items-center gap-2">
                                <span className={`rounded border px-2 py-0.5 font-semibold ${sevClass(issue.severity)}`}>
                                  {issue.severity}
                                </span>
                                <span className={issue.status === "RESOLVED" ? "text-emerald-400" : "text-amber-300"}>
                                  {issue.status}
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {dashTab === "issues" && (
                  <div className="space-y-4">
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                      <div className="relative">
                        <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--muted)]" />
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search demo issues..."
                          aria-label="Search demo issues"
                          className="w-full rounded-lg border bg-[var(--bg-2)] pl-9 pr-3 py-2 text-xs"
                        />
                      </div>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as "ALL" | DemoStatus)}
                        aria-label="Filter by status"
                        className="rounded-lg border bg-[var(--bg-2)] px-3 py-2 text-xs"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="OPEN">Open</option>
                        <option value="RESOLVED">Resolved</option>
                      </select>
                      <select
                        value={sevFilter}
                        onChange={(e) => setSevFilter(e.target.value as "ALL" | DemoSeverity)}
                        aria-label="Filter by severity"
                        className="rounded-lg border bg-[var(--bg-2)] px-3 py-2 text-xs"
                      >
                        <option value="ALL">All Severities</option>
                        <option value="CRITICAL">Critical</option>
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                      </select>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
                      <div className="space-y-2 max-h-[380px] overflow-y-auto">
                        {filteredIssues.map((i) => (
                          <button
                            key={i.id}
                            type="button"
                            onClick={() => setSelectedId(i.id)}
                            className={`w-full text-left rounded-lg border p-3 text-xs space-y-1.5 ${
                              selectedIssue?.id === i.id
                                ? "border-violet-500/60 bg-violet-500/10"
                                : "bg-[var(--bg-2)]/50 hover:border-slate-500"
                            }`}
                          >
                            <div className="font-semibold line-clamp-2">{i.title}</div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className={`rounded border px-1.5 py-0.5 ${sevClass(i.severity)}`}>{i.severity}</span>
                              <span className={i.status === "RESOLVED" ? "text-emerald-400" : "text-amber-300"}>
                                {i.status}
                              </span>
                            </div>
                          </button>
                        ))}
                        {filteredIssues.length === 0 && (
                          <div className="rounded-lg border p-4 text-xs text-[var(--muted)]">No matching issues.</div>
                        )}
                      </div>

                      {selectedIssue && (
                        <div className="rounded-lg border bg-[var(--bg-2)]/40 p-4 space-y-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="font-bold text-sm sm:text-base">{selectedIssue.title}</h3>
                              <p className="text-[11px] text-[var(--muted)] mt-0.5">
                                {selectedIssue.browser} • {selectedIssue.viewport}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    `## ${selectedIssue.title}\n\n${selectedIssue.description}\n\n**Severity:** ${selectedIssue.severity}\n**Status:** ${selectedIssue.status}`,
                                    "md",
                                  )
                                }
                                className="rb-btn-secondary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
                              >
                                {copiedKey === "md" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Clipboard className="h-3.5 w-3.5" />}
                                Copy MD
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleResolve(selectedIssue.id)}
                                className="rb-btn-primary px-3 py-1.5 text-xs"
                              >
                                {selectedIssue.status === "OPEN" ? "Resolve Issue" : "Reopen Issue"}
                              </button>
                            </div>
                          </div>

                          <div className="flex gap-1 overflow-x-auto border-b text-xs">
                            {(["overview", "console", "network", "timeline", "replay", "privacy"] as DetailTab[]).map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setDetailTab(t)}
                                className={`px-3 py-2 capitalize border-b-2 whitespace-nowrap ${
                                  detailTab === t
                                    ? "border-violet-500 text-violet-300 font-semibold"
                                    : "border-transparent text-[var(--muted)]"
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>

                          {detailTab === "overview" && (
                            <div className="space-y-3 text-xs">
                              <p>{selectedIssue.description}</p>
                              <div>
                                <div className="font-semibold text-[var(--muted)] mb-1">Expected Behavior</div>
                                <p>{selectedIssue.expectedBehavior}</p>
                              </div>
                              <div>
                                <div className="font-semibold text-[var(--muted)] mb-1">Steps to Reproduce</div>
                                <ol className="list-decimal list-inside space-y-1">
                                  {selectedIssue.stepsToReproduce.map((step) => (
                                    <li key={step}>{step}</li>
                                  ))}
                                </ol>
                              </div>
                            </div>
                          )}

                          {detailTab === "console" && (
                            <div className="space-y-2 text-xs">
                              {selectedIssue.consoleLogs.length === 0 ? (
                                <p className="text-[var(--muted)]">No console logs attached.</p>
                              ) : (
                                selectedIssue.consoleLogs.map((c) => (
                                  <div key={c.id} className="rounded border p-3 bg-[var(--card)] space-y-1">
                                    <div className="flex justify-between font-mono text-red-400">
                                      <span>{c.name}: {c.message}</span>
                                      <span className="text-[var(--muted)]">{c.timestamp}</span>
                                    </div>
                                    <pre className="overflow-x-auto font-mono text-[11px] text-[var(--muted)] whitespace-pre-wrap">
                                      {c.stack}
                                    </pre>
                                  </div>
                                ))
                              )}
                            </div>
                          )}

                          {detailTab === "network" && (
                            <div className="space-y-2 text-xs">
                              {selectedIssue.networkLogs.length === 0 ? (
                                <p className="text-[var(--muted)]">No failed/slow network events attached.</p>
                              ) : (
                                selectedIssue.networkLogs.map((n) => (
                                  <div key={n.id} className="rounded border p-3 bg-[var(--card)] space-y-1 font-mono">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-amber-300 font-bold">{n.method}</span>
                                      <span className="break-all flex-1">{n.url}</span>
                                      <span className="text-red-400">HTTP {n.status}</span>
                                      <span className="text-[var(--muted)]">{n.durationMs}ms</span>
                                    </div>
                                    <div className="font-sans text-[11px] text-[var(--muted)]">{n.note}</div>
                                  </div>
                                ))
                              )}
                            </div>
                          )}

                          {detailTab === "timeline" && (
                            <ul className="space-y-2 text-xs font-mono">
                              {selectedIssue.timeline.map((ev) => (
                                <li key={ev.id} className="flex items-center gap-2 rounded border px-3 py-2 bg-[var(--card)]">
                                  <Clock className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                                  <span className="flex-1">{ev.label}</span>
                                  <span className="text-[var(--muted)]">+{ev.offsetSec}s</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {detailTab === "replay" && (
                            <ReplayView isSample={selectedIssue.isSyntheticSample} />
                          )}

                          {detailTab === "privacy" && (
                            <div className="text-xs space-y-2">
                              <p className="text-emerald-400 font-semibold">
                                Privacy sanitization applied client-side before local storage.
                              </p>
                              <p className="text-[var(--muted)]">
                                Tokens, passwords, Authorization headers, cookies, and blocked DOM elements are redacted by <code className="font-mono">@reprobug/privacy</code>.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {dashTab === "sessions" && <ReplayView isSample={true} />}

                {dashTab === "console" && (
                  <div className="space-y-2 text-xs">
                    {allConsoleLogs.map((c) => (
                      <div key={c.id} className="rounded-lg border bg-[var(--bg-2)] p-3 font-mono">
                        <div className="text-red-400 font-semibold">{c.name}: {c.message}</div>
                        <div className="text-[11px] text-[var(--muted)] mt-1">{c.issueTitle} • {c.timestamp}</div>
                      </div>
                    ))}
                  </div>
                )}

                {dashTab === "network" && (
                  <div className="space-y-2 text-xs font-mono">
                    {allNetworkLogs.map((n) => (
                      <div key={n.id} className="rounded-lg border bg-[var(--bg-2)] p-3 flex flex-wrap gap-2 items-center">
                        <span className="text-amber-300 font-bold">{n.method}</span>
                        <span className="break-all flex-1">{n.url}</span>
                        <span className="text-red-400">HTTP {n.status}</span>
                        <span className="text-[var(--muted)]">{n.durationMs}ms</span>
                      </div>
                    ))}
                  </div>
                )}

                {dashTab === "privacy" && <PrivacyLab />}
              </div>
            </div>
          </div>
        </section>

        {/* Features & Quick Start */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-10">
          <div id="quickstart" className="grid gap-6 lg:grid-cols-2">
            <div className="rb-card overflow-hidden">
              <div className="flex items-center justify-between border-b bg-[var(--bg-2)] px-4 py-3 text-xs font-semibold">
                <span>Quick Start (Self-Hosted)</span>
                <button
                  type="button"
                  onClick={() => copyText(`${CLONE_CMD}\n${DOCKER_CMD}`, "cli")}
                  className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {copiedKey === "cli" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "cli" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs text-[var(--muted)] leading-relaxed">
{`${CLONE_CMD}
${DOCKER_CMD}`}
              </pre>
            </div>

            <div className="rb-card overflow-hidden">
              <div className="flex items-center justify-between border-b bg-[var(--bg-2)] px-4 py-3 text-xs font-semibold">
                <span>JavaScript SDK (9.46 KB gzipped)</span>
                <button
                  type="button"
                  onClick={() => copyText(SDK_CODE, "sdk")}
                  className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {copiedKey === "sdk" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "sdk" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs text-[var(--muted)] leading-relaxed">
                {SDK_CODE}
              </pre>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://github.com/rjrahul91/reprobug/releases/tag/v0.1.0-alpha.0"
              target="_blank"
              rel="noreferrer"
              className="rb-btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-2 min-h-[44px]"
            >
              <Download className="h-4 w-4" /> Download Alpha Release
            </a>
            <a
              href="https://github.com/rjrahul91/reprobug/blob/main/CONTRIBUTING.md"
              target="_blank"
              rel="noreferrer"
              className="rb-btn-secondary px-5 py-2.5 text-sm inline-flex items-center gap-2 min-h-[44px]"
            >
              Contribute on GitHub
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-4 text-xs text-[var(--muted)]">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ReproBugLogo size={22} />
            <span>Every bug has a story. • Capture. Replay. Reproduce. Resolve.</span>
          </div>
          <span>MIT License © 2026 RJ Rahul</span>
        </div>
      </footer>

      <ReportModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultTitle={suggestedTitle}
        diagnosticSummary={`${liveConsole.length} errors, ${liveNetwork.length} network, ${liveTimeline.length} timeline`}
        onSubmit={handleReportSubmit}
      />
    </div>
  );
}
