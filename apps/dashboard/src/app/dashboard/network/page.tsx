"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

interface NetworkRow {
  id: string;
  method: string;
  url: string;
  status: number | null;
  durationMs: number;
  failureCategory: string;
  occurredAt: string;
  bugReport: { id: string; title: string };
}

export default function NetworkLogsPage() {
  const [events, setEvents] = useState<NetworkRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<NetworkRow[]>("/api/v1/logs/network").then((res) => {
      if (res.ok && res.data) setEvents(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Network Logs</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Failed and slow HTTP requests. Authorization headers, cookies, and bodies are excluded by default.
        </p>
      </div>
      <div className="br-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--br-muted)]">Loading network logs...</div>
        ) : events.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--br-muted)]">No failed or slow requests recorded yet.</div>
        ) : (
          <div className="divide-y">
            {events.map((n) => (
              <div key={n.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-xs">
                <span className="font-mono font-bold text-amber-300">{n.method}</span>
                <Link href={`/dashboard/issues/${n.bugReport.id}`} className="font-mono flex-1 truncate hover:text-violet-400">
                  {n.url}
                </Link>
                <span className="rounded bg-red-500/15 px-2 py-0.5 font-mono text-red-300">
                  {n.status ?? n.failureCategory}
                </span>
                <span className="font-mono text-[var(--br-muted)]">{Math.round(n.durationMs)}ms</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
