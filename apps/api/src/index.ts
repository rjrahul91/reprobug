import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { env } from "./env.js";
import { resolveSessionUser, SESSION_COOKIE } from "./auth-plugin.js";
import { runRetentionCleanup, startRetentionScheduler } from "./retention.js";
import { isSmtpConfigured } from "./mailer.js";
import { requireAuth } from "./auth-plugin.js";
import { healthRoutes } from "./routes/health.js";
import { authRoutes } from "./routes/auth.js";
import { projectRoutes } from "./routes/projects.js";
import { ingestRoutes } from "./routes/ingest.js";
import { issueRoutes } from "./routes/issues.js";
import { sessionAndAttachmentRoutes } from "./routes/sessions.js";
import { analyticsRoutes } from "./routes/analytics.js";
import { integrationRoutes } from "./routes/integrations.js";

export async function buildApp() {
  const app = Fastify({
    logger: { level: env.LOG_LEVEL },
    trustProxy: true,
    bodyLimit: env.MAX_REPORT_BYTES + env.MAX_ATTACHMENT_BYTES,
  });

  app.decorateRequest("authUser", null);

  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  });

  await app.register(cookie, {
    secret: env.SESSION_SECRET,
  });

  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      // Allow dashboard origin and SDK ingestion origins (validated per-project in ingest routes)
      cb(null, true);
    },
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-ReproBug-Project",
      "X-ReproBug-Key",
      "X-CSRF-Token",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  });

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_GENERAL_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "ReproBug API",
        description: "Self-hosted, privacy-first bug reporting and session replay API.",
        version: "0.1.0-alpha.0",
      },
      servers: [{ url: env.API_PUBLIC_URL }],
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  app.addHook("onRequest", async (request, reply) => {
    request.authUser = await resolveSessionUser(request);

    // CSRF protection for cookie-authenticated state-changing requests
    if (
      env.CSRF_ENABLED &&
      request.cookies?.[SESSION_COOKIE] &&
      ["POST", "PUT", "PATCH", "DELETE"].includes(request.method) &&
      !request.url.startsWith("/api/v1/ingest/") &&
      !request.url.startsWith("/api/v1/integrations/github/webhook")
    ) {
      const origin = request.headers.origin;
      const allowedDashboard = new URL(env.DASHBOARD_PUBLIC_URL).origin;
      if (origin && origin !== allowedDashboard && origin !== new URL(env.API_PUBLIC_URL).origin) {
        return reply.status(403).send({
          ok: false,
          error: { code: "CSRF_REJECTED", message: "Cross-origin state-changing request rejected." },
        });
      }
    }
  });

  app.setErrorHandler((err: { statusCode?: number; code?: string; message?: string }, _request, reply) => {
    const status = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    if (status >= 500) {
      app.log.error(err);
    }
    return reply.status(status).send({
      ok: false,
      error: {
        code: status >= 500 ? "INTERNAL_ERROR" : err.code || "REQUEST_ERROR",
        message: status >= 500 ? "An unexpected server error occurred." : err.message || "Request failed.",
      },
    });
  });

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(projectRoutes);
  await app.register(ingestRoutes);
  await app.register(issueRoutes);
  await app.register(sessionAndAttachmentRoutes);
  await app.register(analyticsRoutes);
  await app.register(integrationRoutes);

  app.post("/api/v1/admin/retention/run", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    if (user.role !== "INSTANCE_ADMIN") {
      return reply.status(403).send({
        ok: false,
        error: { code: "FORBIDDEN", message: "Only instance administrators can run retention cleanup." },
      });
    }
    const result = await runRetentionCleanup();
    return { ok: true, data: result };
  });

  app.get("/api/v1/admin/system-status", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    return {
      ok: true,
      data: {
        smtpConfigured: isSmtpConfigured(),
        storageDriver: env.STORAGE_DRIVER,
        csrfEnabled: env.CSRF_ENABLED,
      },
    };
  });

  return app;
}

const isMain = process.argv[1]?.endsWith("index.js") || process.argv[1]?.endsWith("index.ts");
if (isMain) {
  buildApp()
    .then((app) => {
      startRetentionScheduler();
      return app.listen({ port: env.PORT, host: env.API_HOST });
    })
    .then(() => {
      console.log(`ReproBug API listening on http://${env.API_HOST}:${env.PORT}`);
    })
    .catch((err) => {
      console.error("Failed to start ReproBug API:", err);
      process.exit(1);
    });
}
