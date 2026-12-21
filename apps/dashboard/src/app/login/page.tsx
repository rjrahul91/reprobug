"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { ReproBugLogo } from "@/components/Logo";
import { apiFetch } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await apiFetch("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error?.message || "Invalid email or password.");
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
          <h1 className="text-xl font-bold">Sign in to ReproBug</h1>
          <p className="mt-1.5 text-sm text-[var(--br-muted)]">
            Access your projects, bug reports, and diagnostics.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="br-input"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--br-muted)]" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="br-input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} className="br-btn-primary w-full inline-flex items-center justify-center gap-2">
            <LogIn className="h-4 w-4" />
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[var(--br-muted)]">
          First time setting up? <Link href="/setup" className="text-violet-400 hover:underline">Run initial setup</Link>
        </p>
      </div>
    </div>
  );
}
