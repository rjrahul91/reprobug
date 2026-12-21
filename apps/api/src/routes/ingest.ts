import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  computeErrorFingerprint,
  IngestEventsSchema,
  IngestReplaySchema,
  IngestReportSchema,
} from "@reprobug/shared";
import {
  sanitizeActionEvent,
  sanitizeError,
  sanitizeNetworkEvent,
  sanitizeReportPayload,
  sanitizeUrl,
} from "@reprobug/privacy";
import { env } from "../env.js";
import { prisma } from "../prisma.js";
import { sha256Hex, validateScreenshotDataUrl } from "../security.js";
import { storage } from "../storage.js";

async function authenticateIngestionRequest(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<{ projectId: string; settings: { enableReplay: boolean; enableScreenshot: boolean } } | null> {
  const projectId = String(request.headers["x-reprobug-project"] ?? "").trim();
  const publicKey = String(request.headers["x-reprobug-key"] ?? "").trim();

  if (!projectId || !publicKey) {
    await reply.status(401).send({
      ok: false,
      error: {
        code: "MISSING_INGESTION_KEY",
        message: "X-ReproBug-Project and X-ReproBug-Key headers are required.",
      },
    });
    return null;
  }

  const keyRecord = await prisma.ingestionKey.findFirst({
    where: {
      projectId,
      keyHash: sha256Hex(publicKey),
      active: true,
    },
    include: {
      project: {
        include: {
          allowedOrigins: true,
          settings: true,
        },
      },
    },
  });

  if (!keyRecord || keyRecord.project.archived) {
    await reply.status(403).send({
      ok: false,
      error: { code: "INVALID_INGESTION_KEY", message: "Invalid or revoked ingestion key." },
    });
    return null;
  }

  const originHeader = request.headers.origin;
  if (originHeader && keyRecord.project.allowedOrigins.length > 0) {
    const allowed = keyRecord.project.allowedOrigins.some((o) => o.origin === originHeader);
    if (!allowed) {
      await reply.status(403).send({
        ok: false,
        error: { code: "ORIGIN_NOT_ALLOWED", message: "Origin is not registered for this project." },
      });
      return null;
    }
  }

  // Update lastUsed opportunistically
  void prisma.ingestionKey
    .update({ where: { id: keyRecord.id }, data: { lastUsed: new Date() } })
    .catch(() => undefined);

  return {
    projectId: keyRecord.projectId,
    settings: {
      enableReplay: keyRecord.project.settings?.enableReplay ?? false,
      enableScreenshot: keyRecord.project.settings?.enableScreenshot ?? true,
    },
  };
}

export async function ingestRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    "/api/v1/ingest/config",
    {
      config: {
        rateLimit: { max: env.RATE_LIMIT_INGEST_MAX, timeWindow: env.RATE_LIMIT_WINDOW_MS },
      },
    },
    async (request, reply) => {
      const ctx = await authenticateIngestionRequest(request, reply);
      if (!ctx) return;

      const settings = await prisma.projectSetting.findUnique({
        where: { projectId: ctx.projectId },
      });

      return {
        ok: true,
        data: {
          projectId: ctx.projectId,
          widgetTheme: settings?.widgetTheme ?? "dark",
          widgetPosition: settings?.widgetPosition ?? "bottom-right",
          widgetAccentColor: settings?.widgetAccentColor ?? "#8B5CF6",
          widgetButtonLabel: settings?.widgetButtonLabel ?? "Report Bug",
          captureErrors: settings?.captureErrors ?? true,
          captureNetwork: settings?.captureNetwork ?? true,
          captureActions: settings?.captureActions ?? true,
          enableReplay: settings?.enableReplay ?? false,
          enableScreenshot: settings?.enableScreenshot ?? true,
          maskSensitiveData: settings?.maskSensitiveData ?? true,
          slowRequestThresholdMs: settings?.slowRequestThresholdMs ?? 3000,
        },
      };
    },
  );

  app.post(
    "/api/v1/ingest/reports",
    {
      bodyLimit: env.MAX_REPORT_BYTES + env.MAX_ATTACHMENT_BYTES,
      config: {
        rateLimit: { max: env.RATE_LIMIT_INGEST_MAX, timeWindow: env.RATE_LIMIT_WINDOW_MS },
      },
    },
    async (request, reply) => {
      const ctx = await authenticateIngestionRequest(request, reply);
      if (!ctx) return;

      const parsed = IngestReportSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid bug report payload.",
            details: parsed.error.flatten(),
          },
        });
      }

      // Idempotency check for retried SDK requests
      if (parsed.data.idempotencyKey) {
        const existing = await prisma.bugReport.findUnique({
          where: {
            projectId_idempotencyKey: {
              projectId: ctx.projectId,
              idempotencyKey: parsed.data.idempotencyKey,
            },
          },
          select: { id: true, status: true, createdAt: true },
        });
        if (existing) {
          return reply.status(200).send({ ok: true, data: { ...existing, deduplicated: true } });
        }
      }

      // Defense-in-depth server-side sanitization
      const clean = sanitizeReportPayload(parsed.data);
      const primaryError = clean.errors?.[0];
      const fingerprint = primaryError
        ? computeErrorFingerprint({
            name: primaryError.name,
            message: primaryError.message,
            sourceFile: primaryError.sourceFile,
            line: primaryError.line,
          })
        : null;

      let screenshotInfo: { storageKey: string; mimeType: string; sizeBytes: number } | null = null;
      if (clean.screenshotDataUrl && ctx.settings.enableScreenshot) {
        const validated = validateScreenshotDataUrl(clean.screenshotDataUrl, env.MAX_ATTACHMENT_BYTES);
        if (!validated) {
          return reply.status(400).send({
            ok: false,
            error: {
              code: "INVALID_ATTACHMENT",
              message: "Invalid or oversized screenshot image.",
            },
          });
        }
        const ext = validated.mimeType === "image/png" ? "png" : validated.mimeType === "image/webp" ? "webp" : "jpg";
        const storageKey = `screenshots/${ctx.projectId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
        await storage.put(storageKey, validated.buffer, validated.mimeType);
        screenshotInfo = {
          storageKey,
          mimeType: validated.mimeType,
          sizeBytes: validated.buffer.byteLength,
        };
      }

      const report = await prisma.$transaction(async (tx) => {
        const created = await tx.bugReport.create({
          data: {
            projectId: ctx.projectId,
            idempotencyKey: clean.idempotencyKey,
            fingerprint,
            title: clean.title,
            description: clean.description,
            expectedBehavior: clean.expectedBehavior,
            stepsToReproduce: clean.stepsToReproduce,
            contactEmail: clean.contactEmail || null,
            severity: clean.severity,
            pageUrl: clean.pageUrl,
            release: clean.release,
            browser: clean.browser?.browser,
            browserVersion: clean.browser?.browserVersion,
            os: clean.browser?.os,
            device: clean.browser?.device ?? "unknown",
            viewportWidth: clean.browser?.viewportWidth,
            viewportHeight: clean.browser?.viewportHeight,
            errors: clean.errors?.length
              ? {
                  create: clean.errors.map((e) => {
                    const se = sanitizeError(e);
                    return {
                      fingerprint: computeErrorFingerprint({
                        name: se.name,
                        message: se.message,
                        sourceFile: se.sourceFile,
                        line: se.line,
                      }),
                      name: se.name,
                      message: se.message,
                      stack: se.stack,
                      sourceFile: se.sourceFile,
                      line: se.line,
                      column: se.column,
                      url: se.url,
                      release: se.release,
                      occurredAt: se.timestamp ? new Date(se.timestamp) : new Date(),
                    };
                  }),
                }
              : undefined,
            networkEvents: clean.networkEvents?.length
              ? {
                  create: clean.networkEvents.map((n) => {
                    const sn = sanitizeNetworkEvent(n);
                    return {
                      method: sn.method,
                      url: sn.url,
                      status: sn.status,
                      durationMs: sn.durationMs,
                      failureCategory: sn.failureCategory,
                      errorMessage: sn.errorMessage,
                      occurredAt: sn.timestamp ? new Date(sn.timestamp) : new Date(),
                    };
                  }),
                }
              : undefined,
            actionEvents: clean.actionEvents?.length
              ? {
                  create: clean.actionEvents.map((a) => {
                    const sa = sanitizeActionEvent(a);
                    return {
                      type: sa.type,
                      label: sa.label,
                      target: sa.target,
                      url: sa.url,
                      metadata: sa.metadata as never,
                      occurredAt: sa.timestamp ? new Date(sa.timestamp) : new Date(),
                    };
                  }),
                }
              : undefined,
            tags: clean.tags?.length
              ? { create: clean.tags.map((name) => ({ name: name.toLowerCase() })) }
              : undefined,
            attachments: screenshotInfo
              ? {
                  create: {
                    kind: "screenshot",
                    storageKey: screenshotInfo.storageKey,
                    mimeType: screenshotInfo.mimeType,
                    sizeBytes: screenshotInfo.sizeBytes,
                  },
                }
              : undefined,
            consentRecords: clean.consent
              ? {
                  create: {
                    diagnostics: clean.consent.diagnostics,
                    errorCapture: clean.consent.errorCapture,
                    networkCapture: clean.consent.networkCapture,
                    actionTimeline: clean.consent.actionTimeline,
                    sessionReplay: clean.consent.sessionReplay,
                    screenshot: Boolean(screenshotInfo) || clean.consent.screenshot,
                  },
                }
              : undefined,
          },
        });

        if (clean.replaySessionId) {
          await tx.replaySession.updateMany({
            where: { sessionKey: clean.replaySessionId, projectId: ctx.projectId },
            data: { bugReportId: created.id },
          });
        }

        if (created.severity === "CRITICAL") {
          await tx.notification.create({
            data: {
              projectId: ctx.projectId,
              type: "critical_issue",
              title: "Critical bug report received",
              message: created.title,
              metadata: { bugReportId: created.id },
            },
          });
        }

        return created;
      });

      return reply.status(201).send({
        ok: true,
        data: { id: report.id, status: report.status, createdAt: report.createdAt },
      });
    },
  );

  app.post(
    "/api/v1/ingest/events",
    {
      bodyLimit: env.MAX_REPORT_BYTES,
      config: {
        rateLimit: { max: env.RATE_LIMIT_INGEST_MAX, timeWindow: env.RATE_LIMIT_WINDOW_MS },
      },
    },
    async (request, reply) => {
      const ctx = await authenticateIngestionRequest(request, reply);
      if (!ctx) return;

      const parsed = IngestEventsSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid event batch payload." },
        });
      }

      const firstErr = parsed.data.errors?.[0] ? sanitizeError(parsed.data.errors[0]) : null;
      if (!firstErr) {
        return reply.status(202).send({ ok: true, data: { accepted: true, grouped: false } });
      }

      const fp = computeErrorFingerprint({
        name: firstErr.name,
        message: firstErr.message,
        sourceFile: firstErr.sourceFile,
        line: firstErr.line,
      });

      const existing = await prisma.bugReport.findFirst({
        where: { projectId: ctx.projectId, fingerprint: fp, status: { notIn: ["CLOSED", "IGNORED"] } },
      });

      if (existing) {
        await prisma.$transaction([
          prisma.bugReport.update({
            where: { id: existing.id },
            data: { occurrenceCount: { increment: 1 }, lastSeenAt: new Date() },
          }),
          prisma.errorOccurrence.create({
            data: {
              bugReportId: existing.id,
              fingerprint: fp,
              name: firstErr.name,
              message: firstErr.message,
              stack: firstErr.stack,
              sourceFile: firstErr.sourceFile,
              line: firstErr.line,
              column: firstErr.column,
              url: firstErr.url,
              release: firstErr.release ?? parsed.data.release,
            },
          }),
        ]);
        return reply.status(200).send({ ok: true, data: { reportId: existing.id, grouped: true } });
      }

      const created = await prisma.bugReport.create({
        data: {
          projectId: ctx.projectId,
          fingerprint: fp,
          title: `${firstErr.name}: ${firstErr.message}`.slice(0, 200),
          description: firstErr.message,
          severity: "HIGH",
          pageUrl: parsed.data.pageUrl ? sanitizeUrl(parsed.data.pageUrl) : undefined,
          release: parsed.data.release,
          browser: parsed.data.browser?.browser,
          browserVersion: parsed.data.browser?.browserVersion,
          os: parsed.data.browser?.os,
          device: parsed.data.browser?.device ?? "unknown",
          errors: {
            create: {
              fingerprint: fp,
              name: firstErr.name,
              message: firstErr.message,
              stack: firstErr.stack,
              sourceFile: firstErr.sourceFile,
              line: firstErr.line,
              column: firstErr.column,
              url: firstErr.url,
              release: firstErr.release ?? parsed.data.release,
            },
          },
        },
      });

      return reply.status(201).send({ ok: true, data: { reportId: created.id, grouped: false } });
    },
  );

  app.post(
    "/api/v1/ingest/replays",
    {
      bodyLimit: env.MAX_REPLAY_BYTES,
      config: {
        rateLimit: { max: 30, timeWindow: env.RATE_LIMIT_WINDOW_MS },
      },
    },
    async (request, reply) => {
      const ctx = await authenticateIngestionRequest(request, reply);
      if (!ctx) return;
      if (!ctx.settings.enableReplay) {
        return reply.status(403).send({
          ok: false,
          error: { code: "REPLAY_DISABLED", message: "Session replay is disabled for this project." },
        });
      }

      const parsed = IngestReplaySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid replay payload or missing consent." },
        });
      }

      const payloadBuffer = Buffer.from(JSON.stringify(parsed.data.events), "utf8");
      if (payloadBuffer.byteLength > env.MAX_REPLAY_BYTES) {
        return reply.status(413).send({
          ok: false,
          error: { code: "PAYLOAD_TOO_LARGE", message: "Replay payload exceeds maximum size." },
        });
      }

      const storageKey = `replays/${ctx.projectId}/${parsed.data.sessionKey}.json`;
      await storage.put(storageKey, payloadBuffer, "application/json");

      const replay = await prisma.replaySession.upsert({
        where: { sessionKey: parsed.data.sessionKey },
        create: {
          projectId: ctx.projectId,
          sessionKey: parsed.data.sessionKey,
          storageKey,
          eventCount: parsed.data.events.length,
          durationMs: parsed.data.durationMs,
          viewportWidth: parsed.data.viewportWidth,
          viewportHeight: parsed.data.viewportHeight,
          pageUrl: parsed.data.pageUrl ? sanitizeUrl(parsed.data.pageUrl) : undefined,
          consentGranted: true,
        },
        update: {
          eventCount: parsed.data.events.length,
          durationMs: parsed.data.durationMs,
        },
      });

      return reply.status(201).send({ ok: true, data: { id: replay.id, sessionKey: replay.sessionKey } });
    },
  );
}
