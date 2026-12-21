import { prisma } from "./prisma.js";
import { storage } from "./storage.js";

export interface RetentionCleanupResult {
  deletedReports: number;
  deletedReplays: number;
  deletedAttachments: number;
  storageErrors: number;
}

/**
 * Purges expired bug reports, replay sessions, and attachments per project retention settings.
 * Runs safely with bounded error handling so one missing storage object never aborts cleanup.
 */
export async function runRetentionCleanup(now: Date = new Date()): Promise<RetentionCleanupResult> {
  const result: RetentionCleanupResult = {
    deletedReports: 0,
    deletedReplays: 0,
    deletedAttachments: 0,
    storageErrors: 0,
  };

  const projects = await prisma.project.findMany({
    select: {
      id: true,
      retentionSettings: {
        select: { reportDays: true, replayDays: true, attachmentDays: true },
      },
    },
  });

  for (const project of projects) {
    const reportDays = project.retentionSettings?.reportDays ?? 30;
    const replayDays = project.retentionSettings?.replayDays ?? 14;
    const attachmentDays = project.retentionSettings?.attachmentDays ?? 30;

    const replayCutoff = new Date(now.getTime() - replayDays * 86_400_000);
    const attachmentCutoff = new Date(now.getTime() - attachmentDays * 86_400_000);
    const reportCutoff = new Date(now.getTime() - reportDays * 86_400_000);

    // 1. Expired replay sessions
    const expiredReplays = await prisma.replaySession.findMany({
      where: { projectId: project.id, createdAt: { lt: replayCutoff } },
      select: { id: true, storageKey: true },
    });
    for (const r of expiredReplays) {
      try {
        await storage.delete(r.storageKey);
      } catch {
        result.storageErrors += 1;
      }
      await prisma.replaySession.delete({ where: { id: r.id } });
      result.deletedReplays += 1;
    }

    // 2. Expired standalone attachments
    const expiredAttachments = await prisma.attachment.findMany({
      where: { bugReport: { projectId: project.id }, createdAt: { lt: attachmentCutoff } },
      select: { id: true, storageKey: true },
    });
    for (const a of expiredAttachments) {
      try {
        await storage.delete(a.storageKey);
      } catch {
        result.storageErrors += 1;
      }
      await prisma.attachment.delete({ where: { id: a.id } });
      result.deletedAttachments += 1;
    }

    // 3. Expired bug reports (and cascading DB rows)
    const deleted = await prisma.bugReport.deleteMany({
      where: { projectId: project.id, createdAt: { lt: reportCutoff } },
    });
    result.deletedReports += deleted.count;
  }

  return result;
}

let retentionTimer: ReturnType<typeof setInterval> | null = null;

export function startRetentionScheduler(intervalMs = 6 * 60 * 60 * 1000): void {
  if (retentionTimer) return;
  retentionTimer = setInterval(() => {
    void runRetentionCleanup()
      .then((res) => {
        if (res.deletedReports + res.deletedReplays + res.deletedAttachments > 0) {
          console.log("[ReproBug retention]", res);
        }
      })
      .catch((err) => {
        console.error("[ReproBug retention] cleanup failed:", err);
      });
  }, intervalMs);
  retentionTimer.unref?.();
}

export function stopRetentionScheduler(): void {
  if (retentionTimer) {
    clearInterval(retentionTimer);
    retentionTimer = null;
  }
}
