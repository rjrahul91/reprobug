"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { SEVERITY_COLORS, STATUS_COLORS } from "@reprobug/ui";
import type { IssueSeverity, IssueStatus } from "@reprobug/shared";
import { apiFetch } from "@/lib/api";

interface IssueRow {
  id: string;
  title: string;
  status: IssueStatus;
  severity: IssueSeverity;
  browser: string | null;
  device: string;
  occurrenceCount: number;
  createdAt: string;
  project: { id: string; name: string; isDemo: boolean };
  _count: { errors: number; networkEvents: number; comments: number };
}

export default function IssuesPage() {
  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (severity) params.set("severity", severity);

    setLoading(true);
    void apiFetch<IssueRow[]>(`/api/v1/issues?${params.toString()}`).then((res) => {
      if (res.ok && res.data) {
        setIssues(res.data);
        setTotalPages(res.meta?.totalPages ?? 1);
      }
      setLoading(false);
    });
  }, [page, search, status, severity]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Issues</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Filter, triage, inspect diagnostics, and resolve submitted bug reports.
        </p>
      </div>

      <div className="br-card p-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--br-muted)]" />
          <input
            className="br-input pl-9"
            placeholder="Search title, description, or URL..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />
        </div>
        <select
          className="br-input sm:w-40"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="NEEDS_INFO">Needs Info</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
          <option value="IGNORED">Ignored</option>
        </select>
        <select
          className="br-input sm:w-36"
          value={severity}
          onChange={(e) => {
            setPage(1);
            setSeverity(e.target.value);
          }}
        >
          <option value="">All Severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      <div className="br-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--br-muted)]">Loading issues...</div>
        ) : issues.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--br-muted)]">
            No matching bug reports found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-[var(--br-bg-secondary)] text-xs text-[var(--br-muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Issue</th>
                  <th className="px-4 py-3 font-medium">Severity</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Env</th>
                  <th className="px-4 py-3 font-medium">Signals</th>
                  <th className="px-4 py-3 font-medium text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {issues.map((issue) => {
                  const sev = SEVERITY_COLORS[issue.severity];
                  const st = STATUS_COLORS[issue.status];
                  return (
                    <tr key={issue.id} className="hover:bg-[var(--br-bg-secondary)]/60">
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/issues/${issue.id}`} className="font-medium hover:text-violet-400">
                          {issue.title}
                        </Link>
                        <div className="text-xs text-[var(--br-muted)] flex items-center gap-2">
                          <span>{issue.project.name}</span>
                          {issue.project.isDemo && (
                            <span className="rounded bg-amber-500/15 px-1 text-[10px] text-amber-300">DEMO</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className={`rounded border px-2 py-0.5 font-semibold ${sev.bg} ${sev.text} ${sev.border}`}>
                          {sev.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className={`rounded border px-2 py-0.5 font-semibold ${st.bg} ${st.text} ${st.border}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--br-muted)]">
                        {issue.browser || "—"} / {issue.device}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-[var(--br-muted)]">
                        {issue._count.errors} err · {issue._count.networkEvents} net
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-[var(--br-muted)]">
                        {new Date(issue.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="br-btn-secondary py-1.5 px-3"
          >
            Previous
          </button>
          <span className="text-[var(--br-muted)]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="br-btn-secondary py-1.5 px-3"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
