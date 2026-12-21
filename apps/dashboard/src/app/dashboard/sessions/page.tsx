"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ReplayPlayer } from "@/components/ReplayPlayer";

interface SessionItem {
  id: string;
  eventCount: number;
  durationMs: number;
  viewportWidth: number | null;
  viewportHeight: number | null;
  pageUrl: string | null;
  createdAt: string;
  project: { id: string; name: string; isDemo: boolean };
  bugReport: { id: string; title: string } | null;
}

interface SessionDetail extends SessionItem {
  events: unknown[];
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selected, setSelected] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await apiFetch<SessionItem[]>("/api/v1/sessions");
    if (res.ok && res.data) setSessions(res.data);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const openSession = async (id: string) => {
    const res = await apiFetch<SessionDetail>(`/api/v1/sessions/${id}`);
    if (res.ok && res.data) setSelected(res.data);
  };

  const deleteSession = async (id: string) => {
    if (!window.confirm("Delete this replay session permanently?")) return;
    await apiFetch(`/api/v1/sessions/${id}`, { method: "DELETE" });
    if (selected?.id === id) setSelected(null);
    await load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Session Replays</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Consent-based DOM mutation recordings rendered inside a script-disabled iframe sandbox.
        </p>
      </div>

      {selected && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--br-muted)]">
            <span>
              Playing session <code className="font-mono">{selected.id.slice(0, 8)}</code> —{" "}
              {selected.project.name}
            </span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-violet-400 hover:underline"
            >
              Close Player
            </button>
          </div>
          <ReplayPlayer
            events={selected.events}
            durationMs={selected.durationMs}
            viewportWidth={selected.viewportWidth}
            viewportHeight={selected.viewportHeight}
          />
        </div>
      )}

      <div className="br-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--br-muted)]">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--br-muted)]">
            No consented replay sessions stored yet. Enable replay in project settings and grant visitor consent to record.
          </div>
        ) : (
          <div className="divide-y">
            {sessions.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div>
                  <div className="font-medium">
                    {s.bugReport ? (
                      <Link href={`/dashboard/issues/${s.bugReport.id}`} className="hover:text-violet-400">
                        {s.bugReport.title}
                      </Link>
                    ) : (
                      `Session ${s.id.slice(0, 8)}`
                    )}
                  </div>
                  <div className="text-xs text-[var(--br-muted)]">
                    {s.project.name} • {s.eventCount} events • {Math.round(s.durationMs / 1000)}s •{" "}
                    {s.viewportWidth ?? "?"}×{s.viewportHeight ?? "?"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void openSession(s.id)}
                    className="br-btn-primary py-1.5 px-3 text-xs inline-flex items-center gap-1"
                  >
                    <Play className="h-3.5 w-3.5" /> Play Replay
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteSession(s.id)}
                    className="br-btn-secondary py-1.5 px-2.5 text-xs text-red-400"
                    aria-label="Delete replay"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
