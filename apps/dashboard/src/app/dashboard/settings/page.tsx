"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface SessionRow {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  current: boolean;
}

export default function SettingsPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = async () => {
    const res = await apiFetch<SessionRow[]>("/api/v1/auth/sessions");
    if (res.ok && res.data) setSessions(res.data);
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await apiFetch("/api/v1/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!res.ok) {
      setError(res.error?.message || "Failed to update password.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setMessage("Password updated and sessions rotated.");
    await loadSessions();
  };

  const revokeSession = async (id: string) => {
    await apiFetch(`/api/v1/auth/sessions/${id}`, { method: "DELETE" });
    await loadSessions();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Account Settings</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Manage your password and active authenticated sessions.
        </p>
      </div>

      <form onSubmit={handlePasswordChange} className="br-card p-6 space-y-4">
        <h2 className="text-sm font-semibold">Change Password</h2>
        <div>
          <label className="mb-1 block text-xs text-[var(--br-muted)]">Current Password</label>
          <input
            type="password"
            className="br-input"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--br-muted)]">New Password (min 12 chars)</label>
          <input
            type="password"
            className="br-input"
            required
            minLength={12}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
        {message && <p className="text-xs text-emerald-400">{message}</p>}
        <button type="submit" className="br-btn-primary text-xs">
          Update Password
        </button>
      </form>

      <div className="br-card p-6 space-y-3">
        <h2 className="text-sm font-semibold">Active Sessions</h2>
        <div className="divide-y text-xs">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2.5 gap-3">
              <div className="min-w-0">
                <div className="truncate font-mono">{s.userAgent || "Unknown client"}</div>
                <div className="text-[var(--br-muted)]">
                  {s.ipAddress || "—"} • {new Date(s.createdAt).toLocaleString()}
                  {s.current ? " (Current)" : ""}
                </div>
              </div>
              {!s.current && (
                <button
                  type="button"
                  onClick={() => void revokeSession(s.id)}
                  className="text-red-400 hover:underline shrink-0"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
