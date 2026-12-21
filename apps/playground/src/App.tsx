import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bug,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Clock,
  Copy,
  Github,
  Minus,
  Moon,
  Network,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Terminal,
  Trash2,
  Zap,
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

type DockTab = "console" | "network" | "timeline" | "replay";
type MobilePane = "scenarios" | "preview" | "diagnostics";
type DashView = "issues" | "replay" | "privacy";

const CLONE_SNIPPET = `git clone https://github.com/rjrahul91/reprobug.git
cd reprobug && cp .env.example .env
docker compose up -d --build`;

const SDK_SNIPPET = `import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "PROJECT_ID",
  publicKey: "PUBLIC_INGESTION_KEY",
  endpoint: "https://your-instance.example.com",
  sessionReplay: false,
  maskSensitiveData: true
});`;

const SCENARIOS = [
  { id: "checkout", label: "Broken Checkout", desc: "HTTP 500 + TypeError", badge: "ERR", color: "text-rose-400" },
  { id: "typeerror", label: "JS TypeError", desc: "Runtime exception", badge: "ERR", color: "text-rose-400" },
  { id: "network", label: "API Error (503)", desc: "Token param redacted", badge: "NET", color: "text-amber-400" },
  { id: "slow", label: "Slow API (3.2s)", desc: "Latency threshold", badge: "LAT", color: "text-amber-400" },
  { id: "clipboard", label: "Clipboard Error", desc: "Permission denied", badge: "WRN", color: "text-amber-400" },
  { id: "privacy", label: "Privacy Lab", desc: "Mask & block demo", badge: "SEC", color: "text-emerald-400" },
] as const;

function sevBadge(s: DemoSeverity): string {
  if (s === "CRITICAL") return "text-rose-400 bg-rose-500/10 border-rose-500/25";
  if (s === "HIGH") return "text-amber-300 bg-amber-500/10 border-amber-500/25";
  if (s === "MEDIUM") return "text-violet-300 bg-violet-500/10 border-violet-500/25";
  return "text-zinc-400 bg-zinc-500/10 border-zinc-500/25";
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [issues, setIssues] = useState<DemoIssue[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as DemoIssue[];
    } catch {
      // ignore
    }
    return INITIAL_DEMO_ISSUES;
  });

  // Storefront state
  const [qty, setQty] = useState(1);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  // Live Playground state
  const [liveConsole, setLiveConsole] = useState<DemoConsoleEntry[]>([]);
  const [liveNetwork, setLiveNetwork] = useState<DemoNetworkEntry[]>([]);
  const [liveTimeline, setLiveTimeline] = useState<DemoTimelineEntry[]>([]);
  const [expandedStackId, setExpandedStackId] = useState<string | null>(null);
  const [diagFilter, setDiagFilter] = useState<"all" | "errors" | "network">("all");
  const [dockTab, setDockTab] = useState<DockTab>("console");
  const [mobilePane, setMobilePane] = useState<MobilePane>("preview");
  const [suggestedTitle, setSuggestedTitle] = useState("Checkout failed on empty promo code");
  const [modalOpen, setModalOpen] = useState(false);

  // Dashboard state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [dashView, setDashView] = useState<DashView>("issues");
  const [selectedId, setSelectedId] = useState<string>(INITIAL_DEMO_ISSUES[0].id);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | DemoStatus>("ALL");
  const [sevFilter, setSevFilter] = useState<"ALL" | DemoSeverity>("ALL");

  // Toast & Copy
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(issues));
    } catch {
      // ignore
    }
  }, [issues]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2200);
  };

  const copyText = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedKey(key);
    showToast("Copied to clipboard");
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const triggerScenario = (kind: (typeof SCENARIOS)[number]["id"]) => {
    const ts = new Date().toTimeString().slice(0, 8);
    const offset = liveTimeline.length * 2;

    if (kind === "checkout") {
      setCheckoutBusy(true);
      window.setTimeout(() => {
        setCheckoutBusy(false);
        const errId = `c-${Date.now()}`;
        setInlineError("Checkout failed: POST /api/promo/validate returned HTTP 500.");
        setLiveTimeline((p) => [
          { id: `t-${Date.now()}-3`, type: "error", label: "TypeError: Cannot read 'price'", offsetSec: offset + 1 },
          { id: `t-${Date.now()}-2`, type: "network", label: "POST /api/promo/validate → 500 (412ms)", offsetSec: offset + 1 },
          { id: `t-${Date.now()}-1`, type: "click", label: `Checkout clicked (qty ${qty})`, offsetSec: offset },
          ...p,
        ]);
        setLiveNetwork((p) => [
          {
            id: `n-${Date.now()}`,
            method: "POST",
            url: sanitizeUrl("https://demo.reprobug.dev/api/promo/validate?api_key=demo_secret"),
            status: 500,
            durationMs: 412,
            category: "http_error",
            note: "Synthetic demo failure. Auth headers & body excluded.",
          },
          ...p,
        ]);
        setLiveConsole((p) => [
          {
            id: errId,
            level: "error",
            name: "TypeError",
            message: sanitizeText("Cannot read properties of undefined (reading 'price') token=demo_secret_123"),
            stack:
              "TypeError: Cannot read properties of undefined (reading 'price')\n    at applyPromo (storefront.tsx:142:18)\n    at handleCheckout (storefront.tsx:211:9)",
            timestamp: ts,
          },
          ...p,
        ]);
        setExpandedStackId(errId);
        setSuggestedTitle("Broken checkout: HTTP 500 & TypeError");
        setDockTab("console");
        setMobilePane("diagnostics");
        showToast("Checkout error captured — ready to report");
      }, 220);
    } else if (kind === "typeerror") {
      const errId = `c-${Date.now()}`;
      setLiveConsole((p) => [
        {
          id: errId,
          level: "error",
          name: "TypeError",
          message: "Cannot invoke method 'toFixed' on undefined",
          stack: "TypeError: Cannot invoke method 'toFixed' on undefined\n    at formatTotal (cart.ts:27:14)",
          timestamp: ts,
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        { id: `t-${Date.now()}`, type: "error", label: "TypeError in formatTotal()", offsetSec: offset },
        ...p,
      ]);
      setExpandedStackId(errId);
      setSuggestedTitle("Cart total calculation threw TypeError");
      setDockTab("console");
      showToast("Runtime TypeError captured");
    } else if (kind === "network") {
      setLiveNetwork((p) => [
        {
          id: `n-${Date.now()}`,
          method: "GET",
          url: sanitizeUrl("https://demo.reprobug.dev/api/orders?token=demo_token_xyz"),
          status: 503,
          durationMs: 620,
          category: "http_error",
          note: "Synthetic 503. Query token redacted automatically.",
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        { id: `t-${Date.now()}`, type: "network", label: "GET /api/orders → 503 (620ms)", offsetSec: offset },
        ...p,
      ]);
      setSuggestedTitle("Orders API returned HTTP 503");
      setDockTab("network");
      showToast("Failed API request captured (token redacted)");
    } else if (kind === "slow") {
      setLiveNetwork((p) => [
        {
          id: `n-${Date.now()}`,
          method: "GET",
          url: "https://demo.reprobug.dev/api/search?q=hoodie",
          status: 200,
          durationMs: 3250,
          category: "slow_request",
          note: "Exceeded slowRequestThresholdMs policy (demo).",
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        { id: `t-${Date.now()}`, type: "network", label: "GET /api/search → 200 (3250ms)", offsetSec: offset },
        ...p,
      ]);
      setSuggestedTitle("Slow search API response (3.25s)");
      setDockTab("network");
      showToast("Slow request flagged (3.25s)");
    } else if (kind === "clipboard") {
      const errId = `c-${Date.now()}`;
      setLiveConsole((p) => [
        {
          id: errId,
          level: "warn",
          name: "NotAllowedError",
          message: "Clipboard API unavailable in restricted context.",
          stack: "NotAllowedError: Write permission denied\n    at copySnippet (widget.ts:88:12)",
          timestamp: ts,
        },
        ...p,
      ]);
      setLiveTimeline((p) => [
        { id: `t-${Date.now()}`, type: "error", label: "Clipboard write denied", offsetSec: offset },
        ...p,
      ]);
      setSuggestedTitle("Clipboard copy failed in restricted context");
      setDockTab("console");
      showToast("Clipboard warning captured");
    } else if (kind === "privacy") {
      setDashView("privacy");
      document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const resetPlayground = () => {
    setInlineError(null);
    setLiveConsole([]);
    setLiveNetwork([]);
    setLiveTimeline([]);
    setExpandedStackId(null);
    showToast("Playground reset");
  };

  const handleReportSubmit = (input: {
    title: string;
    description: string;
    expectedBehavior: string;
    severity: DemoSeverity;
    shareDiagnostics: boolean;
    consentReplay: boolean;
  }) => {
    const id = `local-${Date.now().toString(36)}`;
    const nextIssue: DemoIssue = {
      id,
      title: sanitizeText(input.title),
      description: sanitizeText(input.description),
      expectedBehavior: sanitizeText(input.expectedBehavior),
      stepsToReproduce: [
        "Opened ReproBug Playground.",
        "Triggered a synthetic scenario.",
        "Submitted report via local demo modal.",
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
      timeline: input.shareDiagnostics ? liveTimeline : [],
    };
    setIssues((prev) => [nextIssue, ...prev]);
    setSelectedId(id);
    setDashView("issues");
    setModalOpen(false);
    showToast("Report saved to local workspace");
    document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth" });
  };

  const filteredIssues = useMemo(
    () =>
      issues.filter((i) => {
        if (statusFilter !== "ALL" && i.status !== statusFilter) return false;
        if (sevFilter !== "ALL" && i.severity !== sevFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q);
        }
        return true;
      }),
    [issues, search, statusFilter, sevFilter],
  );

  const selectedIssue = issues.find((i) => i.id === selectedId) ?? filteredIssues[0] ?? null;

  const stats = useMemo(
    () => ({
      total: issues.length,
      open: issues.filter((i) => i.status === "OPEN").length,
      resolved: issues.filter((i) => i.status === "RESOLVED").length,
      errors: issues.reduce((acc, i) => acc + i.consoleLogs.length, 0),
    }),
    [issues],
  );

  const toggleResolve = (id: string) => {
    setIssues((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next: DemoStatus = i.status === "OPEN" ? "RESOLVED" : "OPEN";
        showToast(next === "RESOLVED" ? "Issue resolved" : "Issue reopened");
        return { ...i, status: next };
      }),
    );
  };

  const subtotal = (qty * 49).toFixed(2);
  const totalEvents = liveConsole.length + liveNetwork.length;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <a href="#playground" className="skip-link">
        Skip to interactive playground
      </a>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-lg border bg-[var(--elevated)] px-3.5 py-2 text-xs font-medium shadow-xl flex items-center gap-2 animate-event-in"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* 64px Compact Navbar */}
      <header className="sticky top-0 z-40 h-16 border-b bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6">
          <a href="#top" className="inline-flex items-center gap-2 rounded-md">
            <ReproBugLogo size={24} />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[var(--text-2)]" aria-label="Main">
            <a href="#playground" className="hover:text-[var(--text)] transition-colors">Playground</a>
            <a href="#docs" className="hover:text-[var(--text)] transition-colors">Documentation</a>
            <a
              href="https://github.com/rjrahul91/reprobug"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--text)] transition-colors inline-flex items-center gap-1.5"
            >
              <Github className="h-3.5 w-3.5" /> GitHub
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="h-8 w-8 rounded-md border bg-[var(--surface)] text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center justify-center transition-colors"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <a
              href="#playground"
              className="h-8 px-3 rounded-md bg-[var(--text)] text-[var(--bg)] text-xs font-semibold inline-flex items-center hover:opacity-90 transition-opacity"
            >
              Get Started
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Compact ~230px Hero with subtle radial glow */}
        <section className="hero-glow border-b">
          <div className="mx-auto max-w-3xl px-4 py-12 sm:py-14 text-center">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
              Reproduce bugs. Not guesses.
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-2)] leading-relaxed">
              Capture errors, inspect diagnostics and replay user sessions with a privacy-first debugging toolkit.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href="#playground"
                className="h-9 px-4 rounded-md bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Zap className="h-3.5 w-3.5" /> Try Playground
              </a>
              <a
                href="https://github.com/rjrahul91/reprobug"
                target="_blank"
                rel="noreferrer"
                className="h-9 px-4 rounded-md border bg-[var(--surface)] hover:bg-[var(--elevated)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Github className="h-3.5 w-3.5" /> View GitHub
              </a>
            </div>
          </div>
        </section>

        {/* MAIN 3-PANE IDE INTERACTIVE PLAYGROUND */}
        <section id="playground" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
          <div className="rounded-xl border bg-[var(--surface)] overflow-hidden shadow-2xl shadow-black/20">
            {/* Workspace Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[var(--sidebar)] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-semibold">ReproBug Playground</span>
                <span className="rounded border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  Demo Mode
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-2)]">
                  9.46 KB gzipped SDK
                </span>
              </div>
              <button
                type="button"
                onClick={resetPlayground}
                className="h-7 px-2.5 rounded-md border bg-[var(--bg)] text-[11px] text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            {/* Mobile Tab Switcher */}
            <div className="flex lg:hidden border-b bg-[var(--sidebar)] text-xs" role="tablist" aria-label="Playground panels">
              {(["scenarios", "preview", "diagnostics"] as MobilePane[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={mobilePane === p}
                  onClick={() => setMobilePane(p)}
                  className={`flex-1 py-2.5 capitalize font-medium border-b-2 transition-colors ${
                    mobilePane === p ? "border-violet-400 text-[var(--text)]" : "border-transparent text-[var(--text-2)]"
                  }`}
                >
                  {p === "diagnostics" ? `Diagnostics (${totalEvents})` : p}
                </button>
              ))}
            </div>

            {/* 3-Pane Desktop Grid */}
            <div className="grid lg:grid-cols-[220px_1fr_360px] divide-y lg:divide-y-0 lg:divide-x min-h-[420px]">
              {/* Pane 1: Scenarios */}
              <div className={`${mobilePane === "scenarios" ? "block" : "hidden"} lg:block bg-[var(--sidebar)] p-2.5 space-y-1`}>
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                  Scenarios
                </div>
                {SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => triggerScenario(sc.id)}
                    className="w-full rounded-md px-2.5 py-2 text-left hover:bg-[var(--elevated)] active:scale-[0.99] transition-all flex items-start justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--text)] group-hover:text-violet-300 transition-colors">
                        {sc.label}
                      </div>
                      <div className="text-[11px] text-[var(--text-2)] truncate">{sc.desc}</div>
                    </div>
                    <span className={`font-mono text-[9px] font-semibold pt-0.5 shrink-0 ${sc.color}`}>
                      {sc.badge}
                    </span>
                  </button>
                ))}
              </div>

              {/* Pane 2: Realistic Demo Storefront */}
              <div className={`${mobilePane === "preview" ? "flex" : "hidden"} lg:flex flex-col justify-between p-4 sm:p-5 bg-[var(--bg)]/60`}>
                <div className="space-y-4">
                  {/* Mini Store Nav */}
                  <div className="flex items-center justify-between text-xs border-b pb-2.5">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <ShoppingBag className="h-3.5 w-3.5 text-violet-400" />
                      DevGoods Store
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-2)]">Cart ({qty})</span>
                  </div>

                  {/* Product Card with Original Vector Art */}
                  <div className="grid sm:grid-cols-[120px_1fr] gap-4 items-center rounded-lg border bg-[var(--surface)] p-4">
                    <div className="aspect-square w-full max-w-[120px] rounded-md border bg-[var(--elevated)] flex items-center justify-center">
                      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none" aria-label="Minimal hoodie product illustration">
                        <path
                          d="M24 22L32 16H48L56 22L66 36L58 42L52 33V64H28V33L22 42L14 36L24 22Z"
                          fill="#1A1A20"
                          stroke="#A78BFA"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                        <path d="M35 16V27M45 16V27" stroke="#71717A" strokeWidth="1.5" strokeLinecap="round" />
                        <rect x="33" y="42" width="14" height="10" rx="2" stroke="#52525B" strokeWidth="1.5" />
                      </svg>
                    </div>
                    <div className="space-y-2.5">
                      <div>
                        <h2 className="text-sm font-semibold">Heavyweight Developer Hoodie</h2>
                        <p className="text-xs text-[var(--text-2)]">Brushed cotton · Charcoal · Synthetic demo item</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-md border bg-[var(--bg)]">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            aria-label="Decrease quantity"
                            className="h-7 w-7 inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs tabular-nums">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.min(9, q + 1))}
                            aria-label="Increase quantity"
                            className="h-7 w-7 inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="font-mono text-sm font-semibold tabular-nums">${subtotal}</div>
                      </div>
                    </div>
                  </div>

                  {inlineError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 flex items-center gap-2 animate-event-in"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{inlineError}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={checkoutBusy}
                    onClick={() => triggerScenario("checkout")}
                    className="h-9 px-4 rounded-md bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    {checkoutBusy ? "Processing..." : `Checkout · $${subtotal}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className={`h-9 px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                      inlineError
                        ? "bg-violet-500 hover:bg-violet-400 text-zinc-950 ring-2 ring-violet-400/40"
                        : "border bg-[var(--elevated)] hover:bg-[var(--surface)] text-[var(--text)]"
                    }`}
                  >
                    <Bug className="h-3.5 w-3.5" /> Report Bug
                  </button>
                </div>
              </div>

              {/* Pane 3: Live Diagnostics */}
              <div className={`${mobilePane === "diagnostics" ? "flex" : "hidden"} lg:flex flex-col bg-[var(--sidebar)]`}>
                <div className="flex items-center justify-between border-b px-3 py-2 text-[11px]">
                  <span className="font-semibold">Live Diagnostics</span>
                  <div className="flex gap-1">
                    {(["all", "errors", "network"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setDiagFilter(f)}
                        className={`px-1.5 py-0.5 rounded capitalize text-[10px] ${
                          diagFilter === f ? "bg-[var(--elevated)] text-[var(--text)]" : "text-[var(--text-2)]"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2.5 space-y-2 max-h-[340px]">
                  {liveConsole.length === 0 && liveNetwork.length === 0 ? (
                    <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center p-4 text-xs text-[var(--text-2)]">
                      <Terminal className="h-6 w-6 opacity-40 mb-2" />
                      <p className="font-medium text-[var(--text)]">No events captured</p>
                      <p className="mt-1 text-[11px]">Click a scenario or Checkout to stream diagnostics.</p>
                    </div>
                  ) : (
                    <>
                      {diagFilter !== "network" &&
                        liveConsole.map((ev) => (
                          <div key={ev.id} className="rounded-md border bg-[var(--surface)] p-2.5 text-[11px] animate-event-in">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setExpandedStackId(expandedStackId === ev.id ? null : ev.id)}
                                className="flex items-start gap-1.5 text-left min-w-0 flex-1"
                              >
                                {expandedStackId === ev.id ? (
                                  <ChevronDown className="h-3 w-3 mt-0.5 shrink-0 text-[var(--text-2)]" />
                                ) : (
                                  <ChevronRight className="h-3 w-3 mt-0.5 shrink-0 text-[var(--text-2)]" />
                                )}
                                <span className={`font-mono font-medium break-words ${ev.level === "error" ? "text-rose-400" : "text-amber-300"}`}>
                                  {ev.name}: {ev.message}
                                </span>
                              </button>
                              <button
                                type="button"
                                title="Copy error"
                                aria-label="Copy error"
                                onClick={() => copyText(`${ev.name}: ${ev.message}\n${ev.stack}`, ev.id)}
                                className="text-[var(--text-2)] hover:text-[var(--text)] shrink-0"
                              >
                                {copiedKey === ev.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                              </button>
                            </div>
                            {expandedStackId === ev.id && (
                              <pre className="mt-2 pt-2 border-t overflow-x-auto font-mono text-[10px] text-[var(--text-2)] whitespace-pre-wrap">
                                {ev.stack}
                              </pre>
                            )}
                          </div>
                        ))}
                      {diagFilter !== "errors" &&
                        liveNetwork.map((n) => (
                          <div key={n.id} className="rounded-md border bg-[var(--surface)] p-2.5 text-[11px] font-mono animate-event-in space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-amber-300 font-semibold">{n.method}</span>
                              <span className={n.status >= 400 ? "text-rose-400" : "text-amber-300"}>
                                HTTP {n.status} · {n.durationMs}ms
                              </span>
                            </div>
                            <div className="text-[10px] text-[var(--text-2)] break-all">{n.url}</div>
                          </div>
                        ))}
                    </>
                  )}
                </div>

                <div className="border-t p-2.5">
                  <a
                    href="#dashboard"
                    className="h-8 w-full rounded-md border bg-[var(--surface)] hover:bg-[var(--elevated)] text-xs font-medium inline-flex items-center justify-center transition-colors"
                  >
                    Inspect Report in Dashboard
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom DevTools Dock */}
            <div className="border-t bg-[var(--sidebar)]">
              <div className="flex items-center gap-1 border-b px-3 text-xs overflow-x-auto">
                {(["console", "network", "timeline", "replay"] as DockTab[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDockTab(t)}
                    className={`px-3 py-2 capitalize border-b-2 transition-colors whitespace-nowrap ${
                      dockTab === t
                        ? "border-violet-400 text-[var(--text)] font-medium"
                        : "border-transparent text-[var(--text-2)] hover:text-[var(--text)]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="p-3.5 text-xs">
                {dockTab === "console" && (
                  liveConsole.length === 0 ? (
                    <span className="text-[var(--text-2)] font-mono">Console is clear.</span>
                  ) : (
                    <div className="font-mono text-[11px] text-rose-300">{liveConsole[0].name}: {liveConsole[0].message}</div>
                  )
                )}
                {dockTab === "network" && (
                  liveNetwork.length === 0 ? (
                    <span className="text-[var(--text-2)] font-mono">No failed or slow requests recorded yet.</span>
                  ) : (
                    <div className="font-mono text-[11px] flex flex-wrap gap-3">
                      <span className="text-amber-300">{liveNetwork[0].method}</span>
                      <span className="text-[var(--text-2)] break-all">{liveNetwork[0].url}</span>
                      <span className="text-rose-400">HTTP {liveNetwork[0].status}</span>
                    </div>
                  )
                )}
                {dockTab === "timeline" && (
                  liveTimeline.length === 0 ? (
                    <span className="text-[var(--text-2)] font-mono">Timeline empty.</span>
                  ) : (
                    <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                      {liveTimeline.slice(0, 6).map((ev) => (
                        <span key={ev.id} className="inline-flex items-center gap-1 rounded border bg-[var(--surface)] px-2 py-1">
                          <Clock className="h-3 w-3 text-violet-400" />
                          {ev.label}
                        </span>
                      ))}
                    </div>
                  )
                )}
                {dockTab === "replay" && <ReplayView isSample={true} />}
              </div>
            </div>
          </div>
        </section>

        {/* COMPACT ISSUE MANAGEMENT DASHBOARD */}
        <section id="dashboard" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
          <div className="rounded-xl border bg-[var(--surface)] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-[var(--sidebar)] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-4">
                <span className="font-semibold">Issue Workspace</span>
                <div className="hidden sm:flex items-center gap-3 font-mono text-[11px] text-[var(--text-2)]">
                  <span>{stats.total} total</span>
                  <span className="text-amber-300">{stats.open} open</span>
                  <span className="text-emerald-400">{stats.resolved} resolved</span>
                  <span className="text-rose-400">{stats.errors} errors</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIssues(INITIAL_DEMO_ISSUES);
                    setSelectedId(INITIAL_DEMO_ISSUES[0].id);
                    showToast("Synthetic data restored");
                  }}
                  className="h-7 px-2.5 rounded border bg-[var(--bg)] text-[11px] text-[var(--text-2)] hover:text-[var(--text)]"
                >
                  Reset Data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Clear all local demo reports?")) {
                      setIssues([]);
                      showToast("Demo reports cleared");
                    }
                  }}
                  className="h-7 px-2.5 rounded border bg-[var(--bg)] text-[11px] text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
            </div>

            <div className={`grid ${sidebarCollapsed ? "md:grid-cols-[52px_1fr]" : "md:grid-cols-[180px_1fr]"} min-h-[420px]`}>
              {/* Thin Collapsible Sidebar */}
              <aside className="hidden md:flex flex-col justify-between border-r bg-[var(--sidebar)] p-2">
                <div className="space-y-1">
                  {([
                    { id: "issues", label: "Issues", icon: Bug },
                    { id: "replay", label: "Session Replay", icon: Play },
                    { id: "privacy", label: "Privacy Lab", icon: ShieldCheck },
                  ] as const).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => setDashView(item.id)}
                        className={`w-full flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                          dashView === item.id
                            ? "bg-[var(--elevated)] text-[var(--text)]"
                            : "text-[var(--text-2)] hover:text-[var(--text)]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                  className="h-7 w-full rounded-md text-[var(--text-2)] hover:bg-[var(--elevated)] inline-flex items-center justify-center"
                >
                  {sidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
                </button>
              </aside>

              {/* Main Dashboard Area */}
              <div className="p-4 space-y-4">
                <div className="flex md:hidden gap-1 border-b pb-2 text-xs">
                  {(["issues", "replay", "privacy"] as DashView[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDashView(v)}
                      className={`px-3 py-1.5 rounded-md capitalize ${
                        dashView === v ? "bg-[var(--elevated)] text-[var(--text)] font-medium" : "text-[var(--text-2)]"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                {dashView === "issues" && (
                  <div className="grid lg:grid-cols-[1fr_380px] gap-4">
                    <div className="space-y-3">
                      <div className="grid sm:grid-cols-[1fr_auto_auto] gap-2">
                        <div className="relative">
                          <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-[var(--text-2)]" />
                          <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search issues..."
                            aria-label="Search issues"
                            className="h-8 w-full rounded-md border bg-[var(--bg)] pl-8 pr-3 text-xs"
                          />
                        </div>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value as "ALL" | DemoStatus)}
                          aria-label="Filter status"
                          className="h-8 rounded-md border bg-[var(--bg)] px-2 text-xs"
                        >
                          <option value="ALL">All Status</option>
                          <option value="OPEN">Open</option>
                          <option value="RESOLVED">Resolved</option>
                        </select>
                        <select
                          value={sevFilter}
                          onChange={(e) => setSevFilter(e.target.value as "ALL" | DemoSeverity)}
                          aria-label="Filter severity"
                          className="h-8 rounded-md border bg-[var(--bg)] px-2 text-xs"
                        >
                          <option value="ALL">All Severity</option>
                          <option value="CRITICAL">Critical</option>
                          <option value="HIGH">High</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="LOW">Low</option>
                        </select>
                      </div>

                      <div className="rounded-lg border overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b bg-[var(--sidebar)] text-[11px] text-[var(--text-2)]">
                            <tr>
                              <th className="px-3 py-2 font-medium">Issue</th>
                              <th className="px-3 py-2 font-medium">Severity</th>
                              <th className="px-3 py-2 font-medium">Status</th>
                              <th className="px-3 py-2 font-medium hidden sm:table-cell">Env</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {filteredIssues.map((i) => (
                              <tr
                                key={i.id}
                                onClick={() => setSelectedId(i.id)}
                                className={`cursor-pointer transition-colors ${
                                  selectedIssue?.id === i.id ? "bg-[var(--elevated)]" : "hover:bg-[var(--elevated)]/50"
                                }`}
                              >
                                <td className="px-3 py-2.5 font-medium">{i.title}</td>
                                <td className="px-3 py-2.5">
                                  <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sevBadge(i.severity)}`}>
                                    {i.severity}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5">
                                  <span className={i.status === "RESOLVED" ? "text-emerald-400" : "text-amber-300"}>
                                    {i.status}
                                  </span>
                                </td>
                                <td className="px-3 py-2.5 text-[var(--text-2)] hidden sm:table-cell">
                                  {i.browser}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Side Detail Panel */}
                    <div className="rounded-lg border bg-[var(--bg)]/70 p-4 space-y-3">
                      {!selectedIssue ? (
                        <p className="text-xs text-[var(--text-2)]">Select an issue to inspect diagnostics.</p>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold">{selectedIssue.title}</h3>
                              <p className="text-[11px] font-mono text-[var(--text-2)] mt-0.5">
                                {selectedIssue.viewport} · {selectedIssue.consoleLogs.length} err · {selectedIssue.networkLogs.length} net
                              </p>
                            </div>
                          </div>
                          <p className="text-xs text-[var(--text-2)] leading-relaxed">{selectedIssue.description}</p>

                          {selectedIssue.consoleLogs[0] && (
                            <pre className="overflow-x-auto rounded-md border bg-[var(--surface)] p-2.5 font-mono text-[10px] text-rose-300 whitespace-pre-wrap">
                              {selectedIssue.consoleLogs[0].stack}
                            </pre>
                          )}

                          {selectedIssue.networkLogs[0] && (
                            <div className="rounded-md border bg-[var(--surface)] p-2.5 font-mono text-[10px] text-[var(--text-2)] break-all">
                              <span className="text-amber-300 font-semibold">{selectedIssue.networkLogs[0].method}</span>{" "}
                              {selectedIssue.networkLogs[0].url} ·{" "}
                              <span className="text-rose-400">HTTP {selectedIssue.networkLogs[0].status}</span>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 pt-2 border-t">
                            <button
                              type="button"
                              onClick={() => toggleResolve(selectedIssue.id)}
                              className="h-8 px-3 rounded-md bg-violet-500 hover:bg-violet-400 text-zinc-950 text-xs font-semibold transition-colors"
                            >
                              {selectedIssue.status === "OPEN" ? "Resolve Issue" : "Reopen Issue"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  `## ${selectedIssue.title}\n\n${selectedIssue.description}\n\nSeverity: ${selectedIssue.severity} | Status: ${selectedIssue.status}`,
                                  "panel-md",
                                )
                              }
                              className="h-8 px-3 rounded-md border bg-[var(--surface)] text-xs font-medium inline-flex items-center gap-1"
                            >
                              {copiedKey === "panel-md" ? <Check className="h-3 w-3 text-emerald-400" /> : <Clipboard className="h-3 w-3" />}
                              Copy MD
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {dashView === "replay" && <ReplayView isSample={true} />}
                {dashView === "privacy" && <PrivacyLab />}
              </div>
            </div>
          </div>
        </section>

        {/* Compact Developer Quick Start */}
        <section id="docs" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border bg-[var(--surface)] overflow-hidden">
            <div className="flex items-center justify-between border-b bg-[var(--sidebar)] px-3.5 py-2 text-xs font-medium">
              <span>Self-Host with Docker</span>
              <button
                type="button"
                onClick={() => copyText(CLONE_SNIPPET, "clone")}
                className="text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center gap-1 text-[11px]"
              >
                {copiedKey === "clone" ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                Copy
              </button>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-xs text-[var(--text-2)] leading-relaxed">
              {CLONE_SNIPPET}
            </pre>
          </div>
          <div className="rounded-xl border bg-[var(--surface)] overflow-hidden">
            <div className="flex items-center justify-between border-b bg-[var(--sidebar)] px-3.5 py-2 text-xs font-medium">
              <span>SDK Initialization (9.46 KB gzipped)</span>
              <button
                type="button"
                onClick={() => copyText(SDK_SNIPPET, "sdk")}
                className="text-[var(--text-2)] hover:text-[var(--text)] inline-flex items-center gap-1 text-[11px]"
              >
                {copiedKey === "sdk" ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                Copy
              </button>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-xs text-[var(--text-2)] leading-relaxed">
              {SDK_SNIPPET}
            </pre>
          </div>
        </section>
      </main>

      <footer className="mt-6 border-t py-6 px-4 text-xs text-[var(--text-2)]">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ReproBugLogo size={20} />
            <span>Every bug has a story. · Browser-local synthetic demo</span>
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
