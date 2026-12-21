import type { FastifyInstance } from "fastify";
import { prisma } from "../prisma.js";
import { requireAuth, requireProjectAccess } from "../auth-plugin.js";
import { storage } from "../storage.js";

export async function sessionAndAttachmentRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/sessions", async (request, reply) => {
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

    const sessions = await prisma.replaySession.findMany({
      where: where as never,
      include: {
        project: { select: { id: true, name: true, isDemo: true } },
        bugReport: { select: { id: true, title: true, severity: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return { ok: true, data: sessions };
  });

  app.get<{ Params: { id: string } }>("/api/v1/sessions/:id", async (request, reply) => {
    const session = await prisma.replaySession.findUnique({
      where: { id: request.params.id },
      include: {
        project: { select: { id: true, name: true } },
        bugReport: { select: { id: true, title: true, severity: true, status: true } },
      },
    });
    if (!session) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Replay session not found." } });
    }
    const user = await requireProjectAccess(request, reply, session.projectId, "VIEWER");
    if (!user) return;

    const raw = await storage.get(session.storageKey);
    const events = raw ? JSON.parse(raw.toString("utf8")) : [];
    return {
      ok: true,
      data: {
        ...session,
        events,
      },
    };
  });

  app.delete<{ Params: { id: string } }>("/api/v1/sessions/:id", async (request, reply) => {
    const session = await prisma.replaySession.findUnique({ where: { id: request.params.id } });
    if (!session) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Replay session not found." } });
    }
    const user = await requireProjectAccess(request, reply, session.projectId, "MAINTAINER");
    if (!user) return;
    await storage.delete(session.storageKey).catch(() => undefined);
    await prisma.replaySession.delete({ where: { id: session.id } });
    return { ok: true, data: { deleted: true } };
  });

  app.get<{ Params: { id: string } }>("/api/v1/attachments/:id", async (request, reply) => {
    const attachment = await prisma.attachment.findUnique({
      where: { id: request.params.id },
      include: { bugReport: { select: { projectId: true } } },
    });
    if (!attachment) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Attachment not found." } });
    }
    const user = await requireProjectAccess(request, reply, attachment.bugReport.projectId, "VIEWER");
    if (!user) return;

    const file = await storage.get(attachment.storageKey);
    if (!file) {
      return reply.status(404).send({ ok: false, error: { code: "FILE_MISSING", message: "Attachment file missing from storage." } });
    }

    reply.header("Content-Type", attachment.mimeType);
    reply.header("Cache-Control", "private, max-age=300");
    reply.header("X-Content-Type-Options", "nosniff");
    return reply.send(file);
  });

  app.delete<{ Params: { id: string } }>("/api/v1/attachments/:id", async (request, reply) => {
    const attachment = await prisma.attachment.findUnique({
      where: { id: request.params.id },
      include: { bugReport: { select: { projectId: true } } },
    });
    if (!attachment) {
      return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Attachment not found." } });
    }
    const user = await requireProjectAccess(request, reply, attachment.bugReport.projectId, "MAINTAINER");
    if (!user) return;
    await storage.delete(attachment.storageKey).catch(() => undefined);
    await prisma.attachment.delete({ where: { id: attachment.id } });
    return { ok: true, data: { deleted: true } };
  });
}
