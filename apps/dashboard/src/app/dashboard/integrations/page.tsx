"use client";

import React, { useEffect, useState } from "react";
import { Github } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function IntegrationsPage() {
  const [status, setStatus] = useState<{ configured: boolean; webhookConfigured: boolean } | null>(null);

  useEffect(() => {
    void apiFetch<{ configured: boolean; webhookConfigured: boolean }>("/api/v1/integrations/github/status").then(
      (res) => {
        if (res.ok && res.data) setStatus(res.data);
      },
    );
  }, []);

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Integrations</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Connect GitHub or outbound webhooks with SSRF protection.
        </p>
      </div>

      <div className="br-card p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <Github className="h-5 w-5 text-violet-400" />
          <h2 className="font-semibold">GitHub Issue Sync</h2>
        </div>
        <div className="text-xs text-[var(--br-muted)] space-y-1">
          <p>
            Server token configured:{" "}
            <strong className={status?.configured ? "text-emerald-400" : "text-amber-300"}>
              {status?.configured ? "Yes" : "Not configured"}
            </strong>
          </p>
          <p>
            Webhook secret configured:{" "}
            <strong className={status?.webhookConfigured ? "text-emerald-400" : "text-amber-300"}>
              {status?.webhookConfigured ? "Yes" : "Not configured"}
            </strong>
          </p>
        </div>
        <div className="rounded-lg border bg-[var(--br-bg-secondary)] p-4 text-xs text-[var(--br-muted)] leading-relaxed">
          To enable automatic GitHub issue creation and webhook status sync, set{" "}
          <code className="font-mono text-[var(--br-text)]">GITHUB_TOKEN</code> and{" "}
          <code className="font-mono text-[var(--br-text)]">GITHUB_WEBHOOK_SECRET</code> in your{" "}
          <code className="font-mono">.env</code> file. When not configured, you can always use the
          &quot;Copy Issue MD&quot; button on any issue detail page.
        </div>
      </div>
    </div>
  );
}
