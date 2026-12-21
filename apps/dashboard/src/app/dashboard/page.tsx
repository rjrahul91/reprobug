"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bug, CheckCircle2, FolderPlus, Inbox } from "lucide-react";
import { SEVERITY_COLORS, STATUS_COLORS } from "@reprobug/ui";
import type { IssueSeverity, IssueStatus } from "@reprobug/shared";
import { apiFetch } from "@/lib/api";

interface OverviewData {
  totals: {
    totalReports: number;
    openIssues: number;
    resolvedIssues: number;
    criticalIssues: number;
  };
  trend: Array<{ date: string; count: number }>;
  browsers: Array<{ name: string; count: number }>;
  devices: Array<{ name: string; count: number }>;
  topPages: Array<{ path: string; count: number }>;
  topErrors: Array<{ fingerprint: string; name: string; message: string; count: number }>;
  recentReports: Array<{
    id: string;
    title: string;
    severity: IssueSeverity;
    status: IssueStatus;
    browser: string | null;
    createdAt: string;
    project: { id: string; name: string; isDemo: boolean };
  }>;
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<OverviewData>("/api/v1/analytics/overview").then((res) => {
      if (res.ok && res.data) setData(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <p className="text-sm text-[var(--br-muted)]">Loading analytics...</p>;
  }

  const totals = data?.totals ?? {
    totalReports: 0,
    openIssues: 0,
    resolvedIssues: 0,
    criticalIssues: 0,
  };
  const maxTrend = Math.max(1, ...(data?.trend.map((t) => t.count) ?? [1]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
          <p className="text-sm text-[var(--br-muted)]">
            Live metrics computed strictly from stored bug reports.
          </p>
        </div>
        <Link href="/dashboard/projects" className="br-btn-primary inline-flex items-center gap-2">
          <FolderPlus className="h-4 w-4" />
          Manage Projects
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Reports", value: totals.totalReports, icon: Inbox, color: "text-violet-400" },
          { label: "Open Issues", value: totals.openIssues, icon: Bug, color: "text-amber-400" },
          { label: "Resolved Issues", value: totals.resolvedIssues, icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Critical Open", value: totals.criticalIssues, icon: AlertTriangle, color: "text-red-400" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="br-card p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--br-muted)]">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <div className="mt-2 text-3xl font-bold tabular-nums">{card.value}</div>
            </div>
          );
        })}
      </div>

      {totals.totalReports === 0 ? (
        <div className="br-card p-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-[var(--br-muted)] mb-3" />
          <h2 className="text-lg font-semibold">No bug reports yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--br-muted)]">
            Create a project, install the JavaScript SDK, and submit your first report to populate real analytics here.
          </p>
          <div className="mt-5">
            <Link href="/dashboard/projects" className="br-btn-primary inline-block">
              Create Your First Project
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Trend Chart */}
          <div className="br-card p-5">
            <h2 className="text-sm font-semibold mb-4">Reports Trend (Last 14 Days)</h2>
            <div className="flex h-36 items-end gap-1.5">
              {data?.trend.map((pt) => {
                const heightPct = Math.round((pt.count / maxTrend) * 100);
                return (
                  <div key={pt.date} className="flex flex-1 flex-col items-center gap-1" title={`${pt.date}: ${pt.count}`}>
                    <div
                      className="w-full rounded-t bg-violet-500/80 transition-all"
                      style={{ height: `${Math.max(4, heightPct)}%` }}
                    />
                    <span className="text-[10px] text-[var(--br-muted)] hidden sm:block">
                      {pt.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Browsers & Devices */}
            <div className="br-card p-5">
              <h2 className="text-sm font-semibold mb-3">Browser &amp; Device Distribution</h2>
              <div className="space-y-2.5 text-xs">
                {data?.browsers.map((b) => (
                  <div key={b.name} className="flex items-center justify-between">
                    <span>{b.name}</span>
                    <span className="font-mono text-[var(--br-muted)]">{b.count}</span>
                  </div>
                ))}
                <div className="border-t pt-2.5 mt-2.5 space-y-2">
                  {data?.devices.map((d) => (
                    <div key={d.name} className="flex items-center justify-between capitalize">
                      <span className="text-[var(--br-muted)]">{d.name}</span>
                      <span className="font-mono">{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Most Frequent Errors */}
            <div className="br-card p-5">
              <h2 className="text-sm font-semibold mb-3">Most Frequent Errors</h2>
              {data?.topErrors.length ? (
                <ul className="space-y-2.5 text-xs">
                  {data.topErrors.map((err) => (
                    <li key={err.fingerprint} className="flex items-start justify-between gap-3 border-b pb-2 last:border-b-0">
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-red-400 truncate">{err.name}</div>
                        <div className="text-[var(--br-muted)] truncate">{err.message}</div>
                      </div>
                      <span className="shrink-0 rounded bg-red-500/15 px-2 py-0.5 font-mono text-red-300">
                        {err.count}x
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[var(--br-muted)]">No JavaScript errors recorded yet.</p>
              )}
            </div>
          </div>

          {/* Recent Reports */}
          <div className="br-card overflow-hidden">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <h2 className="text-sm font-semibold">Recent Reports</h2>
              <Link href="/dashboard/issues" className="text-xs text-violet-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="divide-y">
              {data?.recentReports.map((r) => {
                const sev = SEVERITY_COLORS[r.severity];
                const st = STATUS_COLORS[r.status];
                return (
                  <Link
                    key={r.id}
                    href={`/dashboard/issues/${r.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--br-bg-secondary)] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{r.title}</span>
                        {r.project.isDemo && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            DEMO
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--br-muted)]">
                        {r.project.name} • {r.browser || "Unknown browser"} •{" "}
                        {new Date(r.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className={`rounded border px-2 py-0.5 ${sev.bg} ${sev.text} ${sev.border}`}>
                        {sev.label}
                      </span>
                      <span className={`rounded border px-2 py-0.5 ${st.bg} ${st.text} ${st.border}`}>
                        {st.label}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
