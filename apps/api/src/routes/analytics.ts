import type { FastifyInstance } from "fastify";
import { prisma } from "../prisma.js";
import { requireAuth, requireProjectAccess } from "../auth-plugin.js";

export async function analyticsRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/analytics/overview", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const q = request.query as { projectId?: string };
    const where: Record<string, unknown> = {};
    if (q.projectId) {
      const allowed = await requireProjectAccess(request, reply, q.projectId, "VIEWER");
      if (!allowed) return;
      where.projectId = q.projectId;
    } else if (user.role !== "INSTANCE_ADMIN") {
      const memberships = await prisma.projectMember.findMany({
        where: { userId: user.id },
        select: { projectId: true },
      });
      where.projectId = { in: memberships.map((m) => m.projectId) };
    }

    const [
      totalReports,
      openIssues,
      resolvedIssues,
      criticalIssues,
      reports,
      topErrors,
      recentReports,
    ] = await Promise.all([
      prisma.bugReport.count({ where: where as never }),
      prisma.bugReport.count({
        where: { ...(where as object), status: { in: ["OPEN", "IN_PROGRESS", "NEEDS_INFO"] } } as never,
      }),
      prisma.bugReport.count({
        where: { ...(where as object), status: { in: ["RESOLVED", "CLOSED"] } } as never,
      }),
      prisma.bugReport.count({
        where: {
          ...(where as object),
          severity: "CRITICAL",
          status: { notIn: ["RESOLVED", "CLOSED", "IGNORED"] },
        } as never,
      }),
      prisma.bugReport.findMany({
        where: where as never,
        select: { pageUrl: true, browser: true, device: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 1000,
      }),
      prisma.errorOccurrence.groupBy({
        by: ["fingerprint", "name", "message"],
        where: { bugReport: where as never },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 6,
      }),
      prisma.bugReport.findMany({
        where: where as never,
        orderBy: { createdAt: "desc" },
        take: 8,
        include: {
          project: { select: { id: true, name: true, isDemo: true } },
        },
      }),
    ]);

    const browserMap = new Map<string, number>();
    const deviceMap = new Map<string, number>();
    const pageMap = new Map<string, number>();
    const trendMap = new Map<string, number>();

    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
      trendMap.set(d, 0);
    }

    for (const r of reports) {
      const b = r.browser || "Unknown";
      browserMap.set(b, (browserMap.get(b) ?? 0) + 1);

      const dev = r.device || "unknown";
      deviceMap.set(dev, (deviceMap.get(dev) ?? 0) + 1);

      if (r.pageUrl) {
        let p = r.pageUrl;
        try {
          p = new URL(r.pageUrl).pathname;
        } catch {
          // keep as-is
        }
        pageMap.set(p, (pageMap.get(p) ?? 0) + 1);
      }

      const day = r.createdAt.toISOString().slice(0, 10);
      if (trendMap.has(day)) {
        trendMap.set(day, (trendMap.get(day) ?? 0) + 1);
      }
    }

    return {
      ok: true,
      data: {
        totals: {
          totalReports,
          openIssues,
          resolvedIssues,
          criticalIssues,
        },
        trend: Array.from(trendMap.entries()).map(([date, count]) => ({ date, count })),
        browsers: Array.from(browserMap.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count),
        devices: Array.from(deviceMap.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count),
        topPages: Array.from(pageMap.entries())
          .map(([path, count]) => ({ path, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 6),
        topErrors: topErrors.map((e) => ({
          fingerprint: e.fingerprint,
          name: e.name,
          message: e.message,
          count: e._count.id,
        })),
        recentReports,
      },
    };
  });

  app.get("/api/v1/logs/errors", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const q = request.query as { projectId?: string };
    const reportWhere: Record<string, unknown> = {};
    if (q.projectId) {
      const allowed = await requireProjectAccess(request, reply, q.projectId, "VIEWER");
      if (!allowed) return;
      reportWhere.projectId = q.projectId;
    } else if (user.role !== "INSTANCE_ADMIN") {
      const memberships = await prisma.projectMember.findMany({
        where: { userId: user.id },
        select: { projectId: true },
      });
      reportWhere.projectId = { in: memberships.map((m) => m.projectId) };
    }

    const errors = await prisma.errorOccurrence.findMany({
      where: { bugReport: reportWhere as never },
      include: { bugReport: { select: { id: true, title: true, severity: true, status: true, projectId: true } } },
      orderBy: { occurredAt: "desc" },
      take: 100,
    });
    return { ok: true, data: errors };
  });

  app.get("/api/v1/logs/network", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const q = request.query as { projectId?: string };
    const reportWhere: Record<string, unknown> = {};
    if (q.projectId) {
      const allowed = await requireProjectAccess(request, reply, q.projectId, "VIEWER");
      if (!allowed) return;
      reportWhere.projectId = q.projectId;
    } else if (user.role !== "INSTANCE_ADMIN") {
      const memberships = await prisma.projectMember.findMany({
        where: { userId: user.id },
        select: { projectId: true },
      });
      reportWhere.projectId = { in: memberships.map((m) => m.projectId) };
    }

    const events = await prisma.networkEvent.findMany({
      where: { bugReport: reportWhere as never },
      include: { bugReport: { select: { id: true, title: true, severity: true, status: true, projectId: true } } },
      orderBy: { occurredAt: "desc" },
      take: 100,
    });
    return { ok: true, data: events };
  });
}
