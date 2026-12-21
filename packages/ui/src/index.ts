import type { IssueSeverity, IssueStatus } from "@reprobug/shared";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export const SEVERITY_COLORS: Record<IssueSeverity, { bg: string; text: string; border: string; label: string }> = {
  CRITICAL: {
    bg: "bg-red-500/15",
    text: "text-red-400",
    border: "border-red-500/30",
    label: "Critical",
  },
  HIGH: {
    bg: "bg-orange-500/15",
    text: "text-orange-400",
    border: "border-orange-500/30",
    label: "High",
  },
  MEDIUM: {
    bg: "bg-amber-500/15",
    text: "text-amber-400",
    border: "border-amber-500/30",
    label: "Medium",
  },
  LOW: {
    bg: "bg-slate-500/15",
    text: "text-slate-300",
    border: "border-slate-500/30",
    label: "Low",
  },
};

export const STATUS_COLORS: Record<IssueStatus, { bg: string; text: string; border: string; label: string }> = {
  OPEN: {
    bg: "bg-violet-500/15",
    text: "text-violet-300",
    border: "border-violet-500/30",
    label: "Open",
  },
  IN_PROGRESS: {
    bg: "bg-blue-500/15",
    text: "text-blue-300",
    border: "border-blue-500/30",
    label: "In Progress",
  },
  NEEDS_INFO: {
    bg: "bg-amber-500/15",
    text: "text-amber-300",
    border: "border-amber-500/30",
    label: "Needs Info",
  },
  RESOLVED: {
    bg: "bg-emerald-500/15",
    text: "text-emerald-300",
    border: "border-emerald-500/30",
    label: "Resolved",
  },
  CLOSED: {
    bg: "bg-slate-500/15",
    text: "text-slate-400",
    border: "border-slate-500/30",
    label: "Closed",
  },
  IGNORED: {
    bg: "bg-slate-600/15",
    text: "text-slate-500",
    border: "border-slate-600/30",
    label: "Ignored",
  },
};
