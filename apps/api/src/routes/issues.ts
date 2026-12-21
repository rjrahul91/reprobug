import type { FastifyInstance } from "fastify";
import {
  buildPaginationMeta,
  CreateCommentSchema,
  MergeIssueSchema,
  UpdateIssueSchema,
} from "@reprobug/shared";
import { sanitizeText } from "@reprobug/privacy";
import { prisma } from "../prisma.js";
import { recordAuditLog, requireAuth, requireProjectAccess } from "../auth-plugin.js";
import { storage } from "../storage.js";

async function accessibleProjectIds(userId: string, role: string): Promise<string[] | undefined> {
  if (role === "INSTANCE_ADMIN") return undefined;
  const rows = await prisma.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  return rows.map((r) => r.projectId);
}

export async function issueRoutes(app: FastifyInstance): Promise<void> {
  const listHandler = async (request: import("fastify").FastifyRequest, reply: import("fastify").FastifyReply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const q = request.query as Record<string, string | undefined>;
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const projectIds = await accessibleProjectIds(user.id, user.role);

    const where: Record<string, unknown> = {};
    if (q.projectId) {
      if (projectIds && !projectIds.includes(q.projectId)) {
        return reply.status(403).send({
          ok: false,
          error: { code: "FORBIDDEN", message: "Access denied to project." },
        });
      }
      where.projectId = q.projectId;
    } else if (projectIds) {
      where.projectId = { in: projectIds };
    }

    if (q.status) where.status = q.status;
    if (q.severity) where.severity = q.severity;
    if (q.browser) where.browser = { contains: q.browser, mode: "insensitive" };
    if (q.device) where.device = q.device;
    if (q.search) {
      where.OR = [
        { title: { contains: q.search, mode: "insensitive" } },
        { description: { contains: q.search, mode: "insensitive" } },
        { pageUrl: { contains: q.search, mode: "insensitive" } },
      ];
    }

    const sortField = q.sortBy === "severity" ? "severity" : q.sortBy === "occurrences" ? "occurrenceCount" : "createdAt";
    const sortDir = q.sortDir === "asc" ? "asc" : "desc";

    const [items, total] = await Promise.all([
      prisma.bugReport.findMany({
        where: where as never,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortField]: sortDir },
        include: {
          project: { select: { id: true, name: true, slug: true, isDemo: true } },
          tags: { select: { name: true } },
          assignments: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          _count: {
            select: { errors: true, networkEvents: true, actionEvents: true, comments: true, attachments: true },
          },
        },
      }),
      prisma.bugReport.count({ where: where as never }),
    ]);

    return {
      ok: true,
      data: items,
      meta: buildPaginationMeta(page, limit, total),
    };
  };

  app.get("/api/v1/issues", listHandler);
  app.get("/api/v1/reports", listHandler);

  app.get<{ Params: { id: string } }>("/api/v1/issues/:id", async (request, reply) => {
    const report = await prisma.bugReport.findUnique({
      where: { id: request.params.id },
      include: {
        project: { select: { id: true, name: true, slug: true, isDemo: true } },
        errors: { orderBy: { occurredAt: "desc" } },
        networkEvents: { orderBy: { occurredAt: "asc" } },
        actionEvents: { orderBy: { occurredAt: "asc" } },
        attachments: true,
        replaySession: {
          select: {
            id: true,
            sessionKey: true,
            eventCount: true,
            durationMs: true,
            viewportWidth: true,
            viewportHeight: true,
            consentGranted: true,
            createdAt: true,
          },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          include: { author: { select: { id: true, name: true, email: true, role: true } } },
        },
        tags: { select: { name: true } },
        assignments: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        consentRecords: { orderBy: { recordedAt: "desc" }, take: 1 },
      },
    });

    if (!report) {
      return reply.status(404).send({
        ok: false,
        error: { code: "NOT_FOUND", message: "Issue not found." },
      });
    }

    const user = await requireProjectAccess(request, reply, report.projectId, "VIEWER");
    if (!user) return;

    return { ok: true, data: report };
  });

  app.patch<{ Params: { id: string } }>("/api/v1/issues/:id", async (request, reply) => {
    const existing = await prisma.bugReport.findUnique({
      where: { id: request.params.id },
      select: { id: true, projectId: true, status: true, title: true },
    });
    if (!existing) {
      return reply.status(404).send({
        ok: false,
        error: { code: "NOT_FOUND", message: "Issue not found." },
      });
    }

    const user = await requireProjectAccess(request, reply, existing.projectId, "DEVELOPER");
    if (!user) return;

    const parsed = UpdateIssueSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid issue update payload." },
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.tags) {
        await tx.issueTag.deleteMany({ where: { bugReportId: existing.id } });
        if (parsed.data.tags.length > 0) {
          await tx.issueTag.createMany({
            data: parsed.data.tags.map((name) => ({
              bugReportId: existing.id,
              name: name.toLowerCase().trim(),
            })),
            skipDuplicates: true,
          });
        }
      }

      if (parsed.data.assigneeId !== undefined) {
        await tx.assignment.deleteMany({ where: { bugReportId: existing.id } });
        if (parsed.data.assigneeId) {
          await tx.assignment.create({
            data: { bugReportId: existing.id, userId: parsed.data.assigneeId },
          });
          await tx.notification.create({
            data: {
              userId: parsed.data.assigneeId,
              projectId: existing.projectId,
              type: "assigned",
              title: "Issue assigned to you",
              message: existing.title,
              metadata: { bugReportId: existing.id },
            },
          });
        }
      }

      return tx.bugReport.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.status,
          severity: parsed.data.severity,
          title: parsed.data.title,
        },
        include: {
          tags: { select: { name: true } },
          assignments: { include: { user: { select: { id: true, name: true, email: true } } } },
        },
      });
    });

    await recordAuditLog({
      userId: user.id,
      projectId: existing.projectId,
      action: "issue.update",
      target: existing.id,
      metadata: parsed.data as Record<string, unknown>,
      ipAddress: request.ip,
    });

    return { ok: true, data: updated };
  });

  app.post<{ Params: { id: string } }>("/api/v1/issues/:id/comments", async (request, reply) => {
    const existing = await prisma.bugReport.findUnique({
      where: { id: request.params.id },
      select: { id: true, projectId: true },
    });
    if (!existing) {
      return reply.status(404).send({
        ok: false,
        error: { code: "NOT_FOUND", message: "Issue not found." },
      });
    }

    const user = await requireProjectAccess(request, reply, existing.projectId, "DEVELOPER");
    if (!user) return;

    const parsed = CreateCommentSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Comment body is required." },
      });
    }

    const comment = await prisma.issueComment.create({
      data: {
        bugReportId: existing.id,
        authorId: user.id,
        body: sanitizeText(parsed.data.body.trim()),
      },
      include: { author: { select: { id: true, name: true, email: true, role: true } } },
    });

    return reply.status(201).send({ ok: true, data: comment });
  });

  app.post<{ Params: { id: string } }>("/api/v1/issues/:id/merge", async (request, reply) => {
    const target = await prisma.bugReport.findUnique({ where: { id: request.params.id } });
    if (!target) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Target issue not found." } });
    }
    const user = await requireProjectAccess(request, reply, target.projectId, "MAINTAINER");
    if (!user) return;

    const parsed = MergeIssueSchema.safeParse(request.body);
    if (!parsed.success || parsed.data.sourceReportId === target.id) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Valid distinct sourceReportId is required." },
      });
    }

    const source = await prisma.bugReport.findFirst({
      where: { id: parsed.data.sourceReportId, projectId: target.projectId },
    });
    if (!source) {
      return reply.status(404).send({
        ok: false,
        error: { code: "NOT_FOUND", message: "Source issue not found in this project." },
      });
    }

    await prisma.$transaction([
      prisma.errorOccurrence.updateMany({
        where: { bugReportId: source.id },
        data: { bugReportId: target.id },
      }),
      prisma.bugReport.update({
        where: { id: target.id },
        data: { occurrenceCount: { increment: source.occurrenceCount } },
      }),
      prisma.bugReport.delete({ where: { id: source.id } }),
    ]);

    return { ok: true, data: { mergedInto: target.id } };
  });

  app.get<{ Params: { id: string } }>("/api/v1/issues/:id/export", async (request, reply) => {
    const report = await prisma.bugReport.findUnique({
      where: { id: request.params.id },
      include: { errors: true, networkEvents: true, actionEvents: true, tags: true },
    });
    if (!report) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Issue not found." } });
    }
    const user = await requireProjectAccess(request, reply, report.projectId, "VIEWER");
    if (!user) return;

    const mdLines = [
      `## ${report.title}`,
      ``,
      `**Severity:** ${report.severity} | **Status:** ${report.status}`,
      report.pageUrl ? `**Page:** ${report.pageUrl}` : "",
      report.browser ? `**Environment:** ${report.browser} ${report.browserVersion ?? ""} / ${report.os ?? ""} (${report.device})` : "",
      ``,
      `### Description`,
      report.description,
      report.expectedBehavior ? `\n### Expected Behavior\n${report.expectedBehavior}` : "",
      report.stepsToReproduce ? `\n### Steps to Reproduce\n${report.stepsToReproduce}` : "",
      report.errors.length
        ? `\n### Captured Errors\n\`\`\`\n${report.errors.map((e) => `${e.name}: ${e.message}\n${e.stack ?? ""}`).join("\n---\n")}\n\`\`\``
        : "",
    ].filter(Boolean);

    return {
      ok: true,
      data: {
        markdown: mdLines.join("\n"),
        json: {
          id: report.id,
          title: report.title,
          severity: report.severity,
          status: report.status,
          description: report.description,
          expectedBehavior: report.expectedBehavior,
          stepsToReproduce: report.stepsToReproduce,
          pageUrl: report.pageUrl,
          browser: report.browser,
          os: report.os,
          device: report.device,
          errors: report.errors,
          networkEvents: report.networkEvents,
          actionEvents: report.actionEvents,
          tags: report.tags.map((t) => t.name),
        },
      },
    };
  });

  app.delete<{ Params: { id: string } }>("/api/v1/issues/:id", async (request, reply) => {
    const existing = await prisma.bugReport.findUnique({
      where: { id: request.params.id },
      include: { attachments: true, replaySession: true },
    });
    if (!existing) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Issue not found." } });
    }
    const user = await requireProjectAccess(request, reply, existing.projectId, "MAINTAINER");
    if (!user) return;

    for (const att of existing.attachments) {
      await storage.delete(att.storageKey).catch(() => undefined);
    }
    if (existing.replaySession) {
      await storage.delete(existing.replaySession.storageKey).catch(() => undefined);
    }

    await prisma.bugReport.delete({ where: { id: existing.id } });
    await recordAuditLog({
      userId: user.id,
      projectId: existing.projectId,
      action: "issue.delete",
      target: existing.id,
      ipAddress: request.ip,
    });
    return { ok: true, data: { deleted: true } };
  });
}
