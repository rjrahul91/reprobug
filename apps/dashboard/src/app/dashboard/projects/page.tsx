"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Plus } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isDemo: boolean;
  archived: boolean;
  _count: { bugReports: number; replaySessions: number };
  ingestionKeys: Array<{ keyPrefix: string }>;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("http://localhost:3001");
  const [creating, setCreating] = useState(false);
  const [newKeyModal, setNewKeyModal] = useState<{ projectId: string; publicKey: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await apiFetch<ProjectItem[]>("/api/v1/projects");
    if (res.ok && res.data) setProjects(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    const res = await apiFetch<{ project: { id: string }; publicKey: string }>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify({
        name,
        allowedOrigins: origin.trim() ? [origin.trim()] : undefined,
      }),
    });
    setCreating(false);
    if (!res.ok || !res.data) {
      setError(res.error?.message || "Failed to create project.");
      return;
    }
    setName("");
    setNewKeyModal({ projectId: res.data.project.id, publicKey: res.data.publicKey });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Each project has isolated data, allowed origins, and a public ingestion key.
        </p>
      </div>

      <form onSubmit={handleCreate} className="br-card p-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="proj-name">
            Project Name
          </label>
          <input
            id="proj-name"
            className="br-input"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Web App"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="proj-origin">
            Allowed Origin (optional)
          </label>
          <input
            id="proj-origin"
            className="br-input"
            type="url"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="https://app.example.com"
          />
        </div>
        <button type="submit" disabled={creating} className="br-btn-primary inline-flex items-center gap-1.5">
          <Plus className="h-4 w-4" />
          {creating ? "Creating..." : "Create Project"}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
          {error}
        </div>
      )}

      {newKeyModal && (
        <div className="br-card border-emerald-500/40 bg-emerald-500/10 p-5 space-y-2">
          <div className="text-sm font-semibold text-emerald-300">
            Project created — copy your public ingestion key now
          </div>
          <p className="text-xs text-[var(--br-muted)]">
            For security, the full key is shown only once. Public keys only permit report submission.
          </p>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs bg-[var(--br-bg)] p-3 rounded-lg border">
            <span className="truncate flex-1">
              projectId={newKeyModal.projectId} &nbsp;|&nbsp; publicKey={newKeyModal.publicKey}
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(newKeyModal.publicKey);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="br-btn-secondary inline-flex items-center gap-1 py-1 px-2.5 text-xs"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy Key"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--br-muted)]">Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="br-card p-10 text-center text-sm text-[var(--br-muted)]">
          No projects yet. Create one above to generate your SDK credentials.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/dashboard/projects/${p.id}`}
              className="br-card p-5 hover:border-violet-500/50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{p.name}</h2>
                {p.isDemo && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    DEMO
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-mono text-[var(--br-muted)]">/{p.slug}</p>
              <div className="mt-4 flex items-center justify-between text-xs text-[var(--br-muted)]">
                <span>{p._count.bugReports} reports</span>
                <span>{p._count.replaySessions} replays</span>
              </div>
              {p.ingestionKeys[0] && (
                <div className="mt-3 text-[11px] font-mono text-[var(--br-muted)]">
                  Key: {p.ingestionKeys[0].keyPrefix}...
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
