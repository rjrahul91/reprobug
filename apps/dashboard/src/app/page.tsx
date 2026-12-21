"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bug,
  Check,
  ChevronDown,
  Code2,
  Copy,
  GitBranch,
  Github,
  Layers,
  Lock,
  Menu,
  Moon,
  Play,
  Server,
  ShieldCheck,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { ReproBugLogo } from "@/components/Logo";
import { useTheme } from "@/components/ThemeProvider";

const SDK_SNIPPET = `import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "PROJECT_ID",
  publicKey: "PUBLIC_INGESTION_KEY",
  endpoint: "https://reprobug.yourdomain.com",
  captureConsole: true,
  captureNetwork: true,
  captureActions: true,
  sessionReplay: false, // Explicit opt-in only
  maskSensitiveData: true
});`;

const DOCKER_SNIPPET = `git clone https://github.com/your-org/reprobug.git
cd reprobug
cp .env.example .env
# Edit .env to set strong SESSION_SECRET and ENCRYPTION_KEY
docker compose up -d --build`;

const FEATURES = [
  {
    icon: Bug,
    title: "Shadow DOM Bug Widget",
    desc: "Drop-in accessible reporting dialog isolated from your host site CSS with dark/light themes and diagnostic previews.",
  },
  {
    icon: Activity,
    title: "Error Fingerprinting",
    desc: "Automatic grouping of JS runtime errors and unhandled rejections with sanitized stack traces and occurrence counts.",
  },
  {
    icon: Layers,
    title: "Network Diagnostics",
    desc: "Captures failed and slow fetch/XHR requests while stripping Authorization headers, cookies, and response bodies.",
  },
  {
    icon: Play,
    title: "Consent-Based Replay",
    desc: "Optional rrweb DOM replay disabled by default. Never records retroactively and sandboxes playback without scripts.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy-First Pipeline",
    desc: "Client-side and server-side redaction for tokens, JWTs, passwords, and sensitive query parameters plus block attributes.",
  },
  {
    icon: GitBranch,
    title: "GitHub Issue Sync",
    desc: "Create sanitized GitHub issues from reports or copy Markdown templates when credentials are not configured.",
  },
];

const FAQS = [
  {
    q: "Is ReproBug completely free and self-hosted?",
    a: "Yes. ReproBug is MIT-licensed with no mandatory cloud account, paid API, or subscription tier. You run it on your own infrastructure.",
  },
  {
    q: "Is session replay enabled automatically?",
    a: "No. Session replay is disabled by default and requires explicit user consent before recording begins. There is no retroactive capture.",
  },
  {
    q: "Can ReproBug guarantee 100% GDPR compliance or secret removal?",
    a: "No tool can guarantee legal compliance or catch every possible secret. ReproBug provides defense-in-depth sanitization, masking attributes, consent controls, and retention settings; operators remain responsible for deployment compliance.",
  },
  {
    q: "What are the limitations of DOM session replay?",
    a: "DOM replay reconstructs HTML/CSS mutations rather than recording video. Cross-origin iframes, WebGL/canvas content, and blocked sensitive elements are not captured.",
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoTab, setDemoTab] = useState<"widget" | "error" | "network">("widget");

  const copyText = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b backdrop-blur bg-[var(--br-bg)]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md">
            <ReproBugLogo />
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-[var(--br-muted)] md:flex" aria-label="Main navigation">
            <a href="#features" className="hover:text-[var(--br-text)] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[var(--br-text)] transition-colors">How It Works</a>
            <Link href="/docs" className="hover:text-[var(--br-text)] transition-colors">Documentation</Link>
            <a href="#self-host" className="hover:text-[var(--br-text)] transition-colors">Self-Host</a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--br-text)] transition-colors"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg border p-2 text-[var(--br-muted)] hover:text-[var(--br-text)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/login" className="br-btn-secondary">Sign In</Link>
            <Link href="/setup" className="br-btn-primary">Get Started</Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border p-2 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t px-4 py-4 md:hidden space-y-3 bg-[var(--br-bg)]">
            <a href="#features" className="block text-sm" onClick={() => setMobileOpen(false)}>Features</a>
            <a href="#how-it-works" className="block text-sm" onClick={() => setMobileOpen(false)}>How It Works</a>
            <Link href="/docs" className="block text-sm" onClick={() => setMobileOpen(false)}>Documentation</Link>
            <div className="flex gap-2 pt-2">
              <Link href="/login" className="br-btn-secondary flex-1 text-center">Sign In</Link>
              <Link href="/setup" className="br-btn-primary flex-1 text-center">Get Started</Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-20 sm:px-6 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-300 mb-6">
          <span>MIT Open Source</span>
          <span aria-hidden="true">•</span>
          <span>Self-Hosted</span>
          <span aria-hidden="true">•</span>
          <span>v0.1.0-alpha</span>
        </div>

        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
          Reproduce bugs without the guesswork.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-[var(--br-muted)]">
          Capture actionable bug reports, inspect JavaScript errors, understand failed network requests and replay user interactions — entirely on your own infrastructure.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/setup" className="br-btn-primary px-6 py-3 text-base">
            Get Started
          </Link>
          <a
            href="#self-host"
            className="br-btn-secondary px-6 py-3 text-base inline-flex items-center gap-2"
          >
            <Github className="h-4 w-4" />
            View Setup Guide
          </a>
        </div>

        {/* Interactive Preview */}
        <div className="mx-auto mt-14 max-w-4xl br-card overflow-hidden text-left shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 bg-[var(--br-bg-secondary)]">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
            </div>
            <div className="flex gap-1 text-xs">
              {(["widget", "error", "network"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDemoTab(t)}
                  className={`rounded-md px-3 py-1 font-medium capitalize transition-colors ${
                    demoTab === t
                      ? "bg-violet-500/20 text-violet-300"
                      : "text-[var(--br-muted)] hover:text-[var(--br-text)]"
                  }`}
                >
                  {t} Preview
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-[var(--br-muted)]">Synthetic Example</span>
          </div>

          <div className="p-6 font-mono text-xs sm:text-sm">
            {demoTab === "widget" && (
              <div className="grid gap-4 md:grid-cols-2 font-sans">
                <div className="rounded-lg border p-4 bg-[var(--br-bg-secondary)]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-violet-400 mb-2">
                    Visitor Report
                  </div>
                  <p className="font-semibold text-sm">Checkout crashes when promo code is empty</p>
                  <p className="mt-1.5 text-xs text-[var(--br-muted)]">
                    Clicking &quot;Apply Promo&quot; on Safari throws a runtime error and leaves the payment button disabled.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded border border-red-500/30 bg-red-500/15 px-2 py-0.5 text-red-400">CRITICAL</span>
                    <span className="rounded border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 text-violet-300">Safari 17 / macOS</span>
                  </div>
                </div>
                <div className="rounded-lg border p-4 bg-[var(--br-bg-secondary)]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
                    Sanitized Diagnostics Attached
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--br-muted)]">
                    <li>1 JS error fingerprinted (TypeError in checkout.js:142)</li>
                    <li>1 failed network request (POST /api/promo/validate — 500)</li>
                    <li>3 privacy-safe action events captured</li>
                    <li>Tokens, cookies, and passwords redacted client-side</li>
                  </ul>
                </div>
              </div>
            )}
            {demoTab === "error" && (
              <pre className="overflow-x-auto text-red-300 leading-relaxed">
{`TypeError: Cannot read properties of undefined (reading 'price')
    at applyPromo (https://demo.local/assets/checkout.js:142:18)
    at HTMLButtonElement.onClick (https://demo.local/assets/checkout.js:211:9)

Fingerprint: 8f2d4a91c0b3e712
URL:         https://demo.local/checkout?token=[REDACTED]
Release:     1.2.0`}
              </pre>
            )}
            {demoTab === "network" && (
              <pre className="overflow-x-auto text-amber-300 leading-relaxed">
{`POST https://demo.local/api/promo/validate?api_key=[REDACTED]
Status:   500 Internal Server Error
Duration: 412 ms
Category: http_error
Headers:  Authorization, Cookie excluded by default
Body:     Not captured by default`}
              </pre>
            )}
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="border-y bg-[var(--br-bg-secondary)]/50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-8 md:grid-cols-2">
          <div className="br-card p-6">
            <h2 className="text-lg font-bold text-red-400 mb-3">The Problem</h2>
            <p className="text-sm text-[var(--br-muted)] mb-4">
              Teams lose hours chasing vague bug reports that lack context.
            </p>
            <ul className="space-y-2 text-sm text-[var(--br-muted)]">
              <li>• &quot;The button doesn&apos;t work.&quot;</li>
              <li>• &quot;Checkout failed on my phone.&quot;</li>
              <li>• &quot;Works in Chrome, broken in Safari.&quot;</li>
              <li>• No stack trace, no failed request, no steps to reproduce.</li>
            </ul>
          </div>
          <div className="br-card p-6">
            <h2 className="text-lg font-bold text-emerald-400 mb-3">The ReproBug Solution</h2>
            <p className="text-sm text-[var(--br-muted)] mb-4">
              Every report arrives with structured, privacy-sanitized context inside your own database.
            </p>
            <ul className="space-y-2 text-sm text-[var(--br-muted)]">
              <li>• Report descriptions paired with fingerprinted errors.</li>
              <li>• Failed and slow fetch/XHR events without leaking credentials.</li>
              <li>• Privacy-safe user action timeline and optional masked replay.</li>
              <li>• Zero vendor lock-in. Export to GitHub issues in one click.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight">Built for serious debugging</h2>
          <p className="mt-3 text-[var(--br-muted)]">
            Capture. Replay. Reproduce. Resolve.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="br-card p-6">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-[var(--br-muted)] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y bg-[var(--br-bg-secondary)]/50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight mb-12">How ReproBug works</h2>
          <div className="grid gap-6 md:grid-cols-4">
            {[
              { step: "01", title: "Self-host", desc: "Start API, dashboard, and PostgreSQL with Docker Compose." },
              { step: "02", title: "Install SDK", desc: "Add @reprobug/sdk with your project ID and public ingestion key." },
              { step: "03", title: "Collect Reports", desc: "Visitors submit reports with explicit consent and sanitized diagnostics." },
              { step: "04", title: "Reproduce & Resolve", desc: "Inspect errors, network failures, timelines, and close the loop." },
            ].map((item) => (
              <div key={item.step} className="br-card p-5">
                <div className="font-mono text-xs font-bold text-violet-400 mb-2">{item.step}</div>
                <h3 className="font-semibold mb-1.5">{item.title}</h3>
                <p className="text-sm text-[var(--br-muted)]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SDK + Self-Host */}
      <section id="self-host" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 grid gap-8 lg:grid-cols-2">
        <div className="br-card overflow-hidden">
          <div className="flex items-center justify-between border-b px-4 py-3 bg-[var(--br-bg-secondary)]">
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <Code2 className="h-4 w-4 text-violet-400" />
              Initialize the JavaScript SDK
            </span>
            <button
              type="button"
              onClick={() => copyText(SDK_SNIPPET, "sdk")}
              className="inline-flex items-center gap-1 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)]"
            >
              {copiedKey === "sdk" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "sdk" ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--br-muted)]">
            {SDK_SNIPPET}
          </pre>
        </div>

        <div className="br-card overflow-hidden">
          <div className="flex items-center justify-between border-b px-4 py-3 bg-[var(--br-bg-secondary)]">
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <Terminal className="h-4 w-4 text-violet-400" />
              Self-host with Docker Compose
            </span>
            <button
              type="button"
              onClick={() => copyText(DOCKER_SNIPPET, "docker")}
              className="inline-flex items-center gap-1 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)]"
            >
              {copiedKey === "docker" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "docker" ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--br-muted)]">
            {DOCKER_SNIPPET}
          </pre>
          <div className="border-t px-4 py-3 text-xs text-[var(--br-muted)] flex flex-wrap gap-4">
            <span className="inline-flex items-center gap-1.5"><Server className="h-3.5 w-3.5" /> Works with Vanilla JS, React, Next.js</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Argon2id &amp; HttpOnly sessions</span>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <h2 className="text-center text-2xl font-bold mb-8">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="br-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left font-medium text-sm"
                aria-expanded={openFaq === idx}
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[var(--br-muted)] transition-transform ${
                    openFaq === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="border-t px-5 py-3.5 text-sm text-[var(--br-muted)] leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--br-muted)] sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <ReproBugLogo size={22} />
            <span>Every bug has a story.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/docs" className="hover:text-[var(--br-text)]">Documentation</Link>
            <Link href="/dashboard" className="hover:text-[var(--br-text)]">Dashboard</Link>
            <span>MIT License</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
