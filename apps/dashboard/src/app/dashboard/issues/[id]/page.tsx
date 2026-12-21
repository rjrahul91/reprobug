"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Trash2 } from "lucide-react";
import type { IssueSeverity, IssueStatus } from "@reprobug/shared";
import { apiFetch, API_BASE } from "@/lib/api";
import { ReplayPlayer } from "@/components/ReplayPlayer";

interface IssueDetail {
  id: string;
  projectId: string;
  title: string;
  description: string;
  expectedBehavior: string | null;
  stepsToReproduce: string | null;
  contactEmail: string | null;
  status: IssueStatus;
  severity: IssueSeverity;
  pageUrl: string | null;
  browser: string | null;
  browserVersion: string | null;
  os: string | null;
  device: string;
  release: string | null;
  occurrenceCount: number;
  createdAt: string;
  project: { id: string; name: string; isDemo: boolean };
  errors: Array<{ id: string; fingerprint: string; name: string; message: string; stack: string | null; sourceFile: string | null; line: number | null; occurredAt: string }>;
  networkEvents: Array<{ id: string; method: string; url: string; status: number | null; durationMs: number; failureCategory: string; occurredAt: string }>;
  actionEvents: Array<{ id: string; type: string; label: string; target: string | null; occurredAt: string }>;
  attachments: Array<{ id: string; kind: string; mimeType: string; sizeBytes: number }>;
  replaySession: {
    id: string;
    eventCount: number;
    durationMs: number;
    viewportWidth: number | null;
    viewportHeight: number | null;
    consentGranted: boolean;
    createdAt?: string;
  } | null;
  comments: Array<{ id: string; body: string; createdAt: string; author: { name: string } }>;
}

const TABS = ["overview", "errors", "timeline", "network", "screenshot", "replay", "comments"] as const;

export default function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [replayEvents, setReplayEvents] = useState<unknown[] | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("overview");
  const [commentBody, setCommentBody] = useState("");
  const [copiedMd, setCopiedMd] = useState(false);

  const load = async () => {
    const res = await apiFetch<IssueDetail>(`/api/v1/issues/${id}`);
    if (res.ok && res.data) {
      setIssue(res.data);
      if (res.data.replaySession) {
        void apiFetch<{ events: unknown[] }>(`/api/v1/sessions/${res.data.replaySession.id}`).then((sr) => {
          if (sr.ok && sr.data) setReplayEvents(sr.data.events);
        });
      }
    }
  };

  useEffect(() => {
    if (id) void load();
  }, [id]);

  const updateField = async (patch: { status?: IssueStatus; severity?: IssueSeverity }) => {
    const res = await apiFetch(`/api/v1/issues/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    if (res.ok) await load();
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    const res = await apiFetch(`/api/v1/issues/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: commentBody }),
    });
    if (res.ok) {
      setCommentBody("");
      await load();
    }
  };

  const handleExportMarkdown = async () => {
    const res = await apiFetch<{ markdown: string }>(`/api/v1/issues/${id}/export`);
    if (res.ok && res.data?.markdown) {
      await navigator.clipboard?.writeText(res.data.markdown);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this bug report and its attached files permanently?")) return;
    const res = await apiFetch(`/api/v1/issues/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/dashboard/issues");
  };

  if (!issue) return <p className="text-sm text-[var(--br-muted)]">Loading issue...</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/dashboard/issues" className="inline-flex items-center gap-1 text-xs text-[var(--br-muted)] hover:text-[var(--br-text)] mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to issues
          </Link>
          <h1 className="text-2xl font-bold">{issue.title}</h1>
          <p className="text-xs text-[var(--br-muted)] mt-1">
            {issue.project.name} • {issue.browser || "Unknown"} {issue.browserVersion ?? ""} / {issue.os || "Unknown"} ({issue.device}) • Seen {issue.occurrenceCount}x
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="br-input w-36 py-1.5 text-xs"
            value={issue.status}
            onChange={(e) => void updateField({ status: e.target.value as IssueStatus })}
            aria-label="Issue status"
          >
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="NEEDS_INFO">Needs Info</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="IGNORED">Ignored</option>
          </select>
          <select
            className="br-input w-28 py-1.5 text-xs"
            value={issue.severity}
            onChange={(e) => void updateField({ severity: e.target.value as IssueSeverity })}
            aria-label="Issue severity"
          >
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <button type="button" onClick={handleExportMarkdown} className="br-btn-secondary py-1.5 px-3 text-xs inline-flex items-center gap-1">
            {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedMd ? "Copied MD" : "Copy Issue MD"}
          </button>
          <button type="button" onClick={handleDelete} className="br-btn-secondary py-1.5 px-3 text-xs text-red-400" aria-label="Delete issue">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b text-xs font-medium">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-2.5 capitalize border-b-2 transition-colors whitespace-nowrap ${
              tab === t
                ? "border-violet-500 text-violet-300"
                : "border-transparent text-[var(--br-muted)] hover:text-[var(--br-text)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="br-card p-6">
        {tab === "overview" && (
          <div className="space-y-4 text-sm">
            <div>
              <h2 className="text-xs font-semibold uppercase text-[var(--br-muted)] mb-1">Description</h2>
              <p className="whitespace-pre-wrap">{issue.description}</p>
            </div>
            {issue.expectedBehavior && (
              <div>
                <h2 className="text-xs font-semibold uppercase text-[var(--br-muted)] mb-1">Expected Behavior</h2>
                <p className="whitespace-pre-wrap">{issue.expectedBehavior}</p>
              </div>
            )}
            {issue.stepsToReproduce && (
              <div>
                <h2 className="text-xs font-semibold uppercase text-[var(--br-muted)] mb-1">Steps to Reproduce</h2>
                <p className="whitespace-pre-wrap">{issue.stepsToReproduce}</p>
              </div>
            )}
            {issue.pageUrl && (
              <div>
                <h2 className="text-xs font-semibold uppercase text-[var(--br-muted)] mb-1">Page URL (Sanitized)</h2>
                <code className="font-mono text-xs text-violet-300 break-all">{issue.pageUrl}</code>
              </div>
            )}
          </div>
        )}

        {tab === "errors" && (
          <div className="space-y-4">
            {issue.errors.length === 0 ? (
              <p className="text-sm text-[var(--br-muted)]">No JavaScript errors attached.</p>
            ) : (
              issue.errors.map((err) => (
                <div key={err.id} className="rounded-lg border p-4 bg-[var(--br-bg-secondary)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-red-400 text-sm">{err.name}: {err.message}</span>
                    <span className="font-mono text-[11px] text-[var(--br-muted)]">fp:{err.fingerprint}</span>
                  </div>
                  {err.stack && (
                    <pre className="mt-3 overflow-x-auto font-mono text-xs text-[var(--br-muted)] whitespace-pre-wrap">
                      {err.stack}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "timeline" && (
          <div className="space-y-2.5 text-xs">
            {issue.actionEvents.length === 0 ? (
              <p className="text-sm text-[var(--br-muted)]">No action timeline events attached.</p>
            ) : (
              issue.actionEvents.map((ev) => (
                <div key={ev.id} className="flex items-center gap-3 rounded-lg border px-3 py-2 bg-[var(--br-bg-secondary)]">
                  <span className="rounded bg-violet-500/15 px-2 py-0.5 font-mono text-violet-300 uppercase text-[10px]">
                    {ev.type}
                  </span>
                  <span className="flex-1 truncate">{ev.label}</span>
                  <span className="font-mono text-[var(--br-muted)]">
                    {new Date(ev.occurredAt).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "network" && (
          <div className="space-y-2.5 text-xs">
            {issue.networkEvents.length === 0 ? (
              <p className="text-sm text-[var(--br-muted)]">No failed or slow network events recorded.</p>
            ) : (
              issue.networkEvents.map((n) => (
                <div key={n.id} className="rounded-lg border p-3 bg-[var(--br-bg-secondary)] flex flex-wrap items-center gap-3">
                  <span className="font-mono font-bold text-amber-300">{n.method}</span>
                  <span className="font-mono flex-1 truncate">{n.url}</span>
                  <span className="rounded bg-red-500/15 px-2 py-0.5 font-mono text-red-300">
                    {n.status ?? n.failureCategory}
                  </span>
                  <span className="font-mono text-[var(--br-muted)]">{Math.round(n.durationMs)}ms</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "screenshot" && (
          <div>
            {issue.attachments.length === 0 ? (
              <p className="text-sm text-[var(--br-muted)]">No screenshot attached.</p>
            ) : (
              <div className="space-y-3">
                {issue.attachments.map((att) => (
                  <img
                    key={att.id}
                    src={`${API_BASE}/api/v1/attachments/${att.id}`}
                    alt="User submitted bug screenshot"
                    className="max-h-[520px] rounded-lg border"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "replay" && (
          <div>
            {issue.replaySession ? (
              replayEvents ? (
                <ReplayPlayer
                  events={replayEvents}
                  durationMs={issue.replaySession.durationMs}
                  viewportWidth={issue.replaySession.viewportWidth}
                  viewportHeight={issue.replaySession.viewportHeight}
                  markers={[
                    ...issue.errors.map((e, idx) => ({
                      id: `err-${e.id}`,
                      offsetMs: Math.min(issue.replaySession!.durationMs, (idx + 1) * 1000),
                      kind: "error" as const,
                      label: `${e.name}: ${e.message}`,
                    })),
                    ...issue.networkEvents.map((n, idx) => ({
                      id: `net-${n.id}`,
                      offsetMs: Math.min(issue.replaySession!.durationMs, (idx + 1) * 800),
                      kind: "network" as const,
                      label: `${n.method} ${n.status ?? n.failureCategory}`,
                    })),
                  ]}
                />
              ) : (
                <p className="text-sm text-[var(--br-muted)]">Loading session replay events...</p>
              )
            ) : (
              <p className="text-sm text-[var(--br-muted)]">
                No session replay attached to this report. Replay is opt-in and requires explicit visitor consent.
              </p>
            )}
          </div>
        )}

        {tab === "comments" && (
          <div className="space-y-4">
            <div className="space-y-3">
              {issue.comments.map((c) => (
                <div key={c.id} className="rounded-lg border p-3 bg-[var(--br-bg-secondary)] text-sm">
                  <div className="flex items-center justify-between text-xs text-[var(--br-muted)] mb-1">
                    <span className="font-semibold text-[var(--br-text)]">{c.author.name}</span>
                    <span>{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{c.body}</p>
                </div>
              ))}
              {issue.comments.length === 0 && (
                <p className="text-xs text-[var(--br-muted)]">No internal comments yet.</p>
              )}
            </div>
            <form onSubmit={handleComment} className="space-y-2">
              <textarea
                className="br-input min-h-[80px]"
                placeholder="Add an internal debugging note..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
              />
              <button type="submit" className="br-btn-primary text-xs">
                Post Comment
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
