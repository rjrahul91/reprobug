import type { FastifyInstance } from "fastify";
import {
  AddOriginSchema,
  CreateProjectSchema,
  slugify,
  UpdateProjectSchema,
} from "@reprobug/shared";
import { prisma } from "../prisma.js";
import { recordAuditLog, requireAuth, requireProjectAccess } from "../auth-plugin.js";
import { generateOpaqueToken, sha256Hex } from "../security.js";

export async function projectRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/projects", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const projects = await prisma.project.findMany({
      where:
        user.role === "INSTANCE_ADMIN"
          ? undefined
          : { members: { some: { userId: user.id } } },
      include: {
        settings: true,
        retentionSettings: true,
        allowedOrigins: { select: { id: true, origin: true } },
        ingestionKeys: {
          where: { active: true },
          select: { id: true, label: true, keyPrefix: true, active: true, lastUsed: true, createdAt: true },
        },
        _count: { select: { bugReports: true, replaySessions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return { ok: true, data: projects };
  });

  app.post("/api/v1/projects", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    if (user.role === "VIEWER") {
      return reply.status(403).send({
        ok: false,
        error: { code: "FORBIDDEN", message: "Viewers cannot create projects." },
      });
    }

    const parsed = CreateProjectSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid project payload.",
          details: parsed.error.flatten(),
        },
      });
    }

    const baseSlug = parsed.data.slug ?? (slugify(parsed.data.name) || "project");
    const existingSlug = await prisma.project.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}` : baseSlug;

    const publicKey = generateOpaqueToken("rb_pub_", 24);
    const keyPrefix = publicKey.slice(0, 14);

    const project = await prisma.project.create({
      data: {
        name: parsed.data.name.trim(),
        slug,
        description: parsed.data.description?.trim(),
        members: {
          create: { userId: user.id, role: "PROJECT_OWNER" },
        },
        settings: { create: {} },
        retentionSettings: { create: {} },
        allowedOrigins: parsed.data.allowedOrigins?.length
          ? { create: parsed.data.allowedOrigins.map((origin) => ({ origin })) }
          : undefined,
        ingestionKeys: {
          create: {
            label: "Default Public Key",
            keyPrefix,
            keyHash: sha256Hex(publicKey),
          },
        },
      },
      include: {
        settings: true,
        retentionSettings: true,
        allowedOrigins: true,
        ingestionKeys: {
          select: { id: true, label: true, keyPrefix: true, active: true, createdAt: true },
        },
      },
    });

    await recordAuditLog({
      userId: user.id,
      projectId: project.id,
      action: "project.create",
      target: project.id,
      ipAddress: request.ip,
    });

    return reply.status(201).send({
      ok: true,
      data: {
        project,
        publicKey,
        note: "Store this public ingestion key now; it will not be shown in full again.",
      },
    });
  });

  app.get<{ Params: { id: string } }>("/api/v1/projects/:id", async (request, reply) => {
    const user = await requireProjectAccess(request, reply, request.params.id, "VIEWER");
    if (!user) return;

    const project = await prisma.project.findUnique({
      where: { id: request.params.id },
      include: {
        settings: true,
        retentionSettings: true,
        allowedOrigins: true,
        ingestionKeys: {
          select: { id: true, label: true, keyPrefix: true, active: true, lastUsed: true, createdAt: true, revokedAt: true },
          orderBy: { createdAt: "desc" },
        },
        members: {
          include: { user: { select: { id: true, email: true, name: true, role: true } } },
        },
        _count: { select: { bugReports: true, replaySessions: true } },
      },
    });

    if (!project) {
      return reply.status(404).send({
        ok: false,
        error: { code: "NOT_FOUND", message: "Project not found." },
      });
    }

    return { ok: true, data: project };
  });

  app.patch<{ Params: { id: string } }>("/api/v1/projects/:id", async (request, reply) => {
    const user = await requireProjectAccess(request, reply, request.params.id, "MAINTAINER");
    if (!user) return;

    const parsed = UpdateProjectSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid update payload." },
      });
    }

    const { settings, ...projectData } = parsed.data;
    const project = await prisma.project.update({
      where: { id: request.params.id },
      data: {
        ...projectData,
        settings: settings
          ? {
              upsert: {
                create: {
                  widgetTheme: settings.widgetTheme,
                  widgetPosition: settings.widgetPosition,
                  widgetAccentColor: settings.widgetAccentColor,
                  widgetButtonLabel: settings.widgetButtonLabel,
                  captureErrors: settings.captureErrors,
                  captureNetwork: settings.captureNetwork,
                  captureActions: settings.captureActions,
                  enableReplay: settings.enableReplay,
                  enableScreenshot: settings.enableScreenshot,
                  maskSensitiveData: settings.maskSensitiveData,
                  slowRequestThresholdMs: settings.slowRequestThresholdMs,
                },
                update: {
                  widgetTheme: settings.widgetTheme,
                  widgetPosition: settings.widgetPosition,
                  widgetAccentColor: settings.widgetAccentColor,
                  widgetButtonLabel: settings.widgetButtonLabel,
                  captureErrors: settings.captureErrors,
                  captureNetwork: settings.captureNetwork,
                  captureActions: settings.captureActions,
                  enableReplay: settings.enableReplay,
                  enableScreenshot: settings.enableScreenshot,
                  maskSensitiveData: settings.maskSensitiveData,
                  slowRequestThresholdMs: settings.slowRequestThresholdMs,
                },
              },
            }
          : undefined,
        retentionSettings: settings?.retentionDays
          ? {
              upsert: {
                create: {
                  reportDays: settings.retentionDays,
                  attachmentDays: settings.retentionDays,
                },
                update: {
                  reportDays: settings.retentionDays,
                  attachmentDays: settings.retentionDays,
                },
              },
            }
          : undefined,
      },
      include: { settings: true, retentionSettings: true },
    });

    await recordAuditLog({
      userId: user.id,
      projectId: project.id,
      action: "project.update",
      target: project.id,
      ipAddress: request.ip,
    });

    return { ok: true, data: project };
  });

  app.delete<{ Params: { id: string } }>("/api/v1/projects/:id", async (request, reply) => {
    const user = await requireProjectAccess(request, reply, request.params.id, "PROJECT_OWNER");
    if (!user) return;
    await prisma.project.delete({ where: { id: request.params.id } });
    await recordAuditLog({
      userId: user.id,
      action: "project.delete",
      target: request.params.id,
      ipAddress: request.ip,
    });
    return { ok: true, data: { deleted: true } };
  });

  app.post<{ Params: { id: string } }>("/api/v1/projects/:id/origins", async (request, reply) => {
    const user = await requireProjectAccess(request, reply, request.params.id, "MAINTAINER");
    if (!user) return;
    const parsed = AddOriginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Valid origin URL is required." },
      });
    }
    const normalized = new URL(parsed.data.origin).origin;
    const origin = await prisma.allowedOrigin.upsert({
      where: { projectId_origin: { projectId: request.params.id, origin: normalized } },
      create: { projectId: request.params.id, origin: normalized },
      update: {},
    });
    return reply.status(201).send({ ok: true, data: origin });
  });

  app.delete<{ Params: { id: string; originId: string } }>(
    "/api/v1/projects/:id/origins/:originId",
    async (request, reply) => {
      const user = await requireProjectAccess(request, reply, request.params.id, "MAINTAINER");
      if (!user) return;
      await prisma.allowedOrigin.deleteMany({
        where: { id: request.params.originId, projectId: request.params.id },
      });
      return { ok: true, data: { deleted: true } };
    },
  );

  app.post<{ Params: { id: string } }>("/api/v1/projects/:id/keys/rotate", async (request, reply) => {
    const user = await requireProjectAccess(request, reply, request.params.id, "MAINTAINER");
    if (!user) return;

    const publicKey = generateOpaqueToken("rb_pub_", 24);
    const keyPrefix = publicKey.slice(0, 14);

    const created = await prisma.$transaction(async (tx) => {
      await tx.ingestionKey.updateMany({
        where: { projectId: request.params.id, active: true },
        data: { active: false, revokedAt: new Date() },
      });
      return tx.ingestionKey.create({
        data: {
          projectId: request.params.id,
          label: "Rotated Public Key",
          keyPrefix,
          keyHash: sha256Hex(publicKey),
        },
        select: { id: true, label: true, keyPrefix: true, active: true, createdAt: true },
      });
    });

    await recordAuditLog({
      userId: user.id,
      projectId: request.params.id,
      action: "project.key_rotate",
      target: created.id,
      ipAddress: request.ip,
    });

    return reply.status(201).send({ ok: true, data: { key: created, publicKey } });
  });
}
