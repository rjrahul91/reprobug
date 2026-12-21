"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, Plus, Trash2 } from "lucide-react";
import { apiFetch, API_BASE } from "@/lib/api";

interface ProjectDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  archived: boolean;
  allowedOrigins: Array<{ id: string; origin: string }>;
  ingestionKeys: Array<{ id: string; label: string; keyPrefix: string; active: boolean; lastUsed: string | null }>;
  settings: {
    widgetTheme: string;
    widgetPosition: string;
    widgetAccentColor: string;
    widgetButtonLabel: string;
    captureErrors: boolean;
    captureNetwork: boolean;
    captureActions: boolean;
    enableReplay: boolean;
    enableScreenshot: boolean;
    maskSensitiveData: boolean;
  } | null;
  retentionSettings: { reportDays: number; replayDays: number } | null;
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [newOrigin, setNewOrigin] = useState("");
  const [rotatedKey, setRotatedKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    const res = await apiFetch<ProjectDetail>(`/api/v1/projects/${id}`);
    if (res.ok && res.data) setProject(res.data);
  };

  useEffect(() => {
    if (id) void load();
  }, [id]);

  const handleToggleSetting = async (key: string, value: boolean | string | number) => {
    const res = await apiFetch(`/api/v1/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ settings: { [key]: value } }),
    });
    if (res.ok) {
      setMessage("Settings saved.");
      await load();
      setTimeout(() => setMessage(null), 2000);
    }
  };

  const handleAddOrigin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch(`/api/v1/projects/${id}/origins`, {
      method: "POST",
      body: JSON.stringify({ origin: newOrigin }),
    });
    if (res.ok) {
      setNewOrigin("");
      await load();
    }
  };

  const handleRemoveOrigin = async (originId: string) => {
    await apiFetch(`/api/v1/projects/${id}/origins/${originId}`, { method: "DELETE" });
    await load();
  };

  const handleRotateKey = async () => {
    if (!window.confirm("Rotate public ingestion key? Existing keys will stop working immediately.")) return;
    const res = await apiFetch<{ publicKey: string }>(`/api/v1/projects/${id}/keys/rotate`, {
      method: "POST",
    });
    if (res.ok && res.data) {
      setRotatedKey(res.data.publicKey);
      await load();
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm("Permanently delete this project and all stored reports?")) return;
    const res = await apiFetch(`/api/v1/projects/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/dashboard/projects");
  };

  if (!project) return <p className="text-sm text-[var(--br-muted)]">Loading project...</p>;

  const sdkSnippet = `import { ReproBug } from "@reprobug/sdk";

ReproBug.init({
  projectId: "${project.id}",
  publicKey: "${rotatedKey || "YOUR_PUBLIC_INGESTION_KEY"}",
  endpoint: "${API_BASE}",
  captureConsole: ${project.settings?.captureErrors ?? true},
  captureNetwork: ${project.settings?.captureNetwork ?? true},
  captureActions: ${project.settings?.captureActions ?? true},
  sessionReplay: ${project.settings?.enableReplay ?? false},
  maskSensitiveData: ${project.settings?.maskSensitiveData ?? true}
});`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard/projects" className="inline-flex items-center gap-1 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to projects
          </Link>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="text-xs font-mono text-[var(--br-muted)]">Project ID: {project.id}</p>
        </div>
        <button type="button" onClick={handleDeleteProject} className="br-btn-secondary text-red-400 inline-flex items-center gap-1.5">
          <Trash2 className="h-4 w-4" /> Delete Project
        </button>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          {message}
        </div>
      )}

      {/* SDK Snippet */}
      <div className="br-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">SDK Setup Snippet</h2>
          <button type="button" onClick={handleRotateKey} className="br-btn-secondary inline-flex items-center gap-1.5 text-xs">
            <KeyRound className="h-3.5 w-3.5" /> Rotate Key
          </button>
        </div>
        {rotatedKey && (
          <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs font-mono text-emerald-300">
            New key (shown once): {rotatedKey}
          </div>
        )}
        <pre className="overflow-x-auto rounded-lg border bg-[var(--br-bg-secondary)] p-4 font-mono text-xs text-[var(--br-muted)]">
          {sdkSnippet}
        </pre>
      </div>

      {/* Privacy & Capture Settings */}
      <div className="br-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">Capture &amp; Privacy Controls</h2>
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          {[
            { key: "captureErrors", label: "Capture JavaScript errors", val: project.settings?.captureErrors ?? true },
            { key: "captureNetwork", label: "Capture failed/slow network requests", val: project.settings?.captureNetwork ?? true },
            { key: "captureActions", label: "Capture privacy-safe action timeline", val: project.settings?.captureActions ?? true },
            { key: "enableReplay", label: "Allow consent-based session replay", val: project.settings?.enableReplay ?? false },
            { key: "enableScreenshot", label: "Allow optional screenshot upload", val: project.settings?.enableScreenshot ?? true },
            { key: "maskSensitiveData", label: "Mask sensitive data by default", val: project.settings?.maskSensitiveData ?? true },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs">{item.label}</span>
              <input
                type="checkbox"
                checked={item.val}
                onChange={(e) => void handleToggleSetting(item.key, e.target.checked)}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Allowed Origins */}
      <div className="br-card p-5 space-y-3">
        <h2 className="text-sm font-semibold">Allowed Origins</h2>
        <form onSubmit={handleAddOrigin} className="flex gap-2">
          <input
            className="br-input flex-1"
            type="url"
            required
            value={newOrigin}
            onChange={(e) => setNewOrigin(e.target.value)}
            placeholder="https://app.yourdomain.com"
          />
          <button type="submit" className="br-btn-primary inline-flex items-center gap-1">
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>
        <ul className="divide-y text-xs">
          {project.allowedOrigins.map((o) => (
            <li key={o.id} className="flex items-center justify-between py-2">
              <span className="font-mono">{o.origin}</span>
              <button
                type="button"
                onClick={() => void handleRemoveOrigin(o.id)}
                className="text-red-400 hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
          {project.allowedOrigins.length === 0 && (
            <li className="py-2 text-[var(--br-muted)]">No origin restrictions configured.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
