"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

interface ErrorRow {
  id: string;
  fingerprint: string;
  name: string;
  message: string;
  sourceFile: string | null;
  line: number | null;
  occurredAt: string;
  bugReport: { id: string; title: string };
}

export default function ErrorLogsPage() {
  const [errors, setErrors] = useState<ErrorRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiFetch<ErrorRow[]>("/api/v1/logs/errors").then((res) => {
      if (res.ok && res.data) setErrors(res.data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Error Logs</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Sanitized JavaScript errors and unhandled rejections captured across projects.
        </p>
      </div>
      <div className="br-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--br-muted)]">Loading error logs...</div>
        ) : errors.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--br-muted)]">No error occurrences recorded yet.</div>
        ) : (
          <div className="divide-y">
            {errors.map((e) => (
              <div key={e.id} className="px-5 py-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/dashboard/issues/${e.bugReport.id}`} className="font-mono font-semibold text-red-400 hover:underline">
                    {e.name}: {e.message}
                  </Link>
                  <span className="font-mono text-[var(--br-muted)]">fp:{e.fingerprint}</span>
                </div>
                <div className="mt-1 text-[var(--br-muted)]">
                  {e.sourceFile ? `${e.sourceFile}:${e.line ?? 0} • ` : ""}
                  {new Date(e.occurredAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
