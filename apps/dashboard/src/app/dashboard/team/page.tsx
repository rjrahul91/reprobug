"use client";

import React, { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface UserItem {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
}

export default function TeamPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("DEVELOPER");
  const [inviteResult, setInviteResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await apiFetch<UserItem[]>("/api/v1/users");
    if (res.ok && res.data) setUsers(res.data);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInviteResult(null);
    const res = await apiFetch<{ temporaryPassword: string; user: { email: string } }>("/api/v1/users/invite", {
      method: "POST",
      body: JSON.stringify({ email, name: name || undefined, role }),
    });
    if (!res.ok || !res.data) {
      setError(res.error?.message || "Failed to invite user.");
      return;
    }
    setInviteResult(`Invited ${res.data.user.email}. One-time temporary password: ${res.data.temporaryPassword}`);
    setEmail("");
    setName("");
    await load();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Team &amp; Roles</h1>
        <p className="text-sm text-[var(--br-muted)]">
          Manage instance users and role-based access control.
        </p>
      </div>

      <form onSubmit={handleInvite} className="br-card p-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] items-end">
        <div>
          <label className="mb-1 block text-xs text-[var(--br-muted)]">Email</label>
          <input className="br-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--br-muted)]">Name</label>
          <input className="br-input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--br-muted)]">Role</label>
          <select className="br-input" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="VIEWER">Viewer</option>
            <option value="DEVELOPER">Developer</option>
            <option value="MAINTAINER">Maintainer</option>
            <option value="PROJECT_OWNER">Project Owner</option>
          </select>
        </div>
        <button type="submit" className="br-btn-primary inline-flex items-center gap-1.5">
          <UserPlus className="h-4 w-4" /> Invite
        </button>
      </form>

      {error && <div className="rounded border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">{error}</div>}
      {inviteResult && (
        <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-mono text-emerald-300">
          {inviteResult}
        </div>
      )}

      <div className="br-card overflow-hidden">
        <div className="divide-y">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
              <div>
                <div className="font-medium">{u.name}</div>
                <div className="text-xs text-[var(--br-muted)]">{u.email}</div>
              </div>
              <span className="rounded bg-violet-500/15 px-2 py-0.5 text-xs text-violet-300">
                {u.role.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
