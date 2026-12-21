"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { ReproBugLogo } from "@/components/Logo";
import { apiFetch } from "@/lib/api";

export default function SetupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void apiFetch<{ needsSetup: boolean }>("/api/v1/auth/setup-status").then((res) => {
      if (res.ok && res.data && !res.data.needsSetup) {
        setNeedsSetup(false);
      }
      setChecking(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await apiFetch("/api/v1/auth/setup", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error?.message || "Failed to create administrator account.");
      return;
    }
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md br-card p-8">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <ReproBugLogo size={32} />
          </Link>
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold">First-Run Administrator Setup</h1>
          <p className="mt-1.5 text-sm text-[var(--br-muted)]">
            Create the initial administrator account for this ReproBug instance. No default password is shipped.
          </p>
        </div>

        {checking ? (
          <p className="text-center text-sm text-[var(--br-muted)]">Checking instance status...</p>
        ) : !needsSetup ? (
          <div className="space-y-4 text-center">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
              This instance has already been initialized.
            </div>
            <Link href="/login" className="br-btn-primary inline-block w-full text-center">
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="setup-name">
                Full name
              </label>
              <input
                id="setup-name"
                className="br-input"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Developer"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="setup-email">
                Email address
              </label>
              <input
                id="setup-email"
                type="email"
                className="br-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="setup-password">
                Password (min 12 characters)
              </label>
              <input
                id="setup-password"
                type="password"
                className="br-input"
                required
                minLength={12}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Use a strong unique passphrase"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400" role="alert">
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} className="br-btn-primary w-full inline-flex items-center justify-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              {submitting ? "Creating account..." : "Create Administrator"}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-[var(--br-muted)]">
          Already initialized? <Link href="/login" className="text-violet-400 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
