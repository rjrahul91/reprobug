"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bug,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  Play,
  Settings,
  Sun,
  Users,
  X,
} from "lucide-react";
import { ReproBugLogo } from "@/components/Logo";
import { useTheme } from "@/components/ThemeProvider";
import { apiFetch } from "@/lib/api";

interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard/issues", label: "Issues", icon: Bug },
  { href: "/dashboard/sessions", label: "Sessions", icon: Play },
  { href: "/dashboard/errors", label: "Error Logs", icon: Activity },
  { href: "/dashboard/network", label: "Network Logs", icon: Network },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/integrations", label: "Integrations", icon: GitBranch },
  { href: "/dashboard/team", label: "Team", icon: Users },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/docs", label: "Documentation", icon: BookOpen },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    void apiFetch<{ user: CurrentUser }>("/api/v1/auth/me").then((res) => {
      if (res.ok && res.data?.user) {
        setUser(res.data.user);
        void apiFetch<Array<{ read: boolean }>>("/api/v1/notifications").then((nr) => {
          if (nr.ok && nr.data) {
            setUnreadCount(nr.data.filter((n) => !n.read).length);
          }
        });
      } else {
        router.replace("/login");
      }
      setAuthChecked(true);
    });
  }, [router]);

  const handleLogout = async () => {
    await apiFetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
  };

  if (!authChecked || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--br-muted)]">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--br-bg)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r bg-[var(--br-bg-secondary)] transition-all duration-150 ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b px-3">
          <Link href="/dashboard" className="overflow-hidden">
            <ReproBugLogo showText={!collapsed} size={26} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1 text-[var(--br-muted)] hover:text-[var(--br-text)]"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-violet-500/15 text-violet-300"
                    : "text-[var(--br-muted)] hover:bg-[var(--br-card)] hover:text-[var(--br-text)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t p-2">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-[var(--br-muted)] hover:bg-[var(--br-card)] hover:text-red-400"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-[var(--br-bg-secondary)] border-r">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <ReproBugLogo size={24} />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                      active ? "bg-violet-500/15 text-violet-300" : "text-[var(--br-muted)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b bg-[var(--br-bg-secondary)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[var(--br-muted)] hidden sm:inline">
              Self-Hosted Workspace
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border p-2 text-[var(--br-muted)] hover:text-[var(--br-text)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/dashboard/issues"
              aria-label="Notifications"
              className="relative rounded-lg border p-2 text-[var(--br-muted)] hover:text-[var(--br-text)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs">
              <span className="font-semibold">{user.name}</span>
              <span className="hidden rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] text-violet-300 sm:inline">
                {user.role.replace("_", " ")}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
