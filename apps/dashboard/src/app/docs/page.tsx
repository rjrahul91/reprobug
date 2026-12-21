import React from "react";
import Link from "next/link";
import { ReproBugLogo } from "@/components/Logo";

const SECTIONS = [
  {
    id: "quick-start",
    title: "Quick Start",
    body: `Clone the repository, copy .env.example to .env, set SESSION_SECRET and ENCRYPTION_KEY, then run docker compose up -d --build. Open http://localhost:3000/setup to create your administrator account.`,
  },
  {
    id: "sdk",
    title: "JavaScript SDK Installation",
    body: `Install @reprobug/sdk (or include dist/reprobug.global.js) and call ReproBug.init({ projectId, publicKey, endpoint }). The SDK is SSR-safe, protects against duplicate initialization, and never throws into your host application.`,
  },
  {
    id: "privacy",
    title: "Privacy and Masking",
    body: `Add data-reprobug-block to exclude sensitive subtrees from capture and data-reprobug-mask to redact text. Password, email, hidden, and payment-like inputs are masked automatically. Session replay is disabled unless explicitly enabled and consented to.`,
  },
  {
    id: "api",
    title: "REST API & OpenAPI",
    body: `All versioned endpoints live under /api/v1/. Interactive OpenAPI documentation is served by the Fastify backend at /docs.`,
  },
  {
    id: "replay",
    title: "Session Replay Limitations",
    body: `Replay uses rrweb DOM mutation recording, not video encoding. Cross-origin iframes, WebGL/canvas buffers, and blocked sensitive elements are excluded. Playback is sandboxed without allow-scripts.`,
  },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b bg-[var(--br-bg-secondary)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/">
            <ReproBugLogo />
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/dashboard" className="text-[var(--br-muted)] hover:text-[var(--br-text)]">Dashboard</Link>
            <Link href="/setup" className="br-btn-primary">Get Started</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight mb-3">ReproBug Documentation</h1>
        <p className="text-[var(--br-muted)] mb-10">
          Full markdown guides are available in the repository under <code className="font-mono text-xs">docs/</code>.
        </p>

        <div className="space-y-6">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="br-card p-6">
              <h2 className="text-lg font-semibold mb-2">{s.title}</h2>
              <p className="text-sm text-[var(--br-muted)] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
