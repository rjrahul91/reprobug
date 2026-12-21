import type { FastifyInstance } from "fastify";
import { CreateGithubIssueSchema, CreateWebhookNotificationSchema } from "@reprobug/shared";
import { env } from "../env.js";
import { prisma } from "../prisma.js";
import { requireAuth, requireProjectAccess } from "../auth-plugin.js";
import {
  assertSafeWebhookDestination,
  decryptSecret,
  encryptSecret,
  verifyGithubWebhookSignature,
} from "../security.js";

export async function integrationRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/integrations/github/status", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    return {
      ok: true,
      data: {
        configured: Boolean(env.GITHUB_TOKEN),
        webhookConfigured: Boolean(env.GITHUB_WEBHOOK_SECRET),
      },
    };
  });

  app.post<{ Params: { projectId: string } }>(
    "/api/v1/integrations/:projectId/github",
    async (request, reply) => {
      const user = await requireProjectAccess(request, reply, request.params.projectId, "MAINTAINER");
      if (!user) return;

      const body = request.body as { repository?: string; token?: string; enabled?: boolean };
      const integration = await prisma.integration.upsert({
        where: { projectId_provider: { projectId: request.params.projectId, provider: "github" } },
        create: {
          projectId: request.params.projectId,
          provider: "github",
          enabled: body.enabled ?? true,
          configJson: { repository: body.repository ?? "" },
          encryptedSecret: body.token ? encryptSecret(body.token) : null,
        },
        update: {
          enabled: body.enabled ?? true,
          configJson: { repository: body.repository ?? "" },
          ...(body.token ? { encryptedSecret: encryptSecret(body.token) } : {}),
        },
        select: { id: true, provider: true, enabled: true, configJson: true, updatedAt: true },
      });
      return { ok: true, data: integration };
    },
  );

  app.post<{ Params: { issueId: string } }>(
    "/api/v1/integrations/github/issues/:issueId",
    async (request, reply) => {
      const issue = await prisma.bugReport.findUnique({ where: { id: request.params.issueId } });
      if (!issue) {
        return reply.status(404).send({ ok: false, error: { code: "NOT_FOUND", message: "Issue not found." } });
      }
      const user = await requireProjectAccess(request, reply, issue.projectId, "DEVELOPER");
      if (!user) return;

      const parsed = CreateGithubIssueSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid GitHub issue payload." },
        });
      }

      const integration = await prisma.integration.findUnique({
        where: { projectId_provider: { projectId: issue.projectId, provider: "github" } },
      });

      const token = integration?.encryptedSecret
        ? decryptSecret(integration.encryptedSecret)
        : env.GITHUB_TOKEN;

      if (!token) {
        return reply.status(412).send({
          ok: false,
          error: {
            code: "GITHUB_NOT_CONFIGURED",
            message:
              "GitHub credentials are not configured. Use the Markdown export template or configure a GitHub token in Integrations.",
          },
        });
      }

      const [owner, repo] = parsed.data.repository.split("/");
      const ghRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "ReproBug-SelfHosted",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: parsed.data.title,
          body: parsed.data.body,
          labels: parsed.data.labels ?? ["bug"],
        }),
      });

      if (!ghRes.ok) {
        return reply.status(502).send({
          ok: false,
          error: { code: "GITHUB_API_ERROR", message: `GitHub API responded with HTTP ${ghRes.status}.` },
        });
      }

      const created = (await ghRes.json()) as { html_url: string; number: number };
      await prisma.bugReport.update({
        where: { id: issue.id },
        data: { githubIssueUrl: created.html_url, githubIssueNum: created.number },
      });

      return reply.status(201).send({ ok: true, data: { url: created.html_url, number: created.number } });
    },
  );

  app.post("/api/v1/integrations/github/webhook", async (request, reply) => {
    if (!env.GITHUB_WEBHOOK_SECRET) {
      return reply.status(503).send({
        ok: false,
        error: { code: "WEBHOOK_NOT_CONFIGURED", message: "GITHUB_WEBHOOK_SECRET is not set." },
      });
    }
    const sig = request.headers["x-hub-signature-256"] as string | undefined;
    const rawBody = JSON.stringify(request.body ?? {});
    if (!verifyGithubWebhookSignature(rawBody, sig, env.GITHUB_WEBHOOK_SECRET)) {
      return reply.status(401).send({
        ok: false,
        error: { code: "INVALID_SIGNATURE", message: "Invalid webhook signature." },
      });
    }

    const payload = request.body as {
      action?: string;
      issue?: { number?: number; html_url?: string };
    };

    if (payload.issue?.html_url && (payload.action === "closed" || payload.action === "reopened")) {
      await prisma.bugReport.updateMany({
        where: { githubIssueUrl: payload.issue.html_url },
        data: { status: payload.action === "closed" ? "RESOLVED" : "OPEN" },
      });
    }

    return { ok: true, data: { received: true } };
  });

  app.post<{ Params: { projectId: string } }>(
    "/api/v1/integrations/:projectId/webhook",
    async (request, reply) => {
      const user = await requireProjectAccess(request, reply, request.params.projectId, "MAINTAINER");
      if (!user) return;
      const parsed = CreateWebhookNotificationSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid webhook configuration." },
        });
      }
      if (!(await assertSafeWebhookDestination(parsed.data.url))) {
        return reply.status(400).send({
          ok: false,
          error: {
            code: "UNSAFE_WEBHOOK_URL",
            message: "Webhook URL must resolve to a public HTTP(S) endpoint (private/loopback/internal targets blocked).",
          },
        });
      }
      const saved = await prisma.integration.upsert({
        where: { projectId_provider: { projectId: request.params.projectId, provider: "webhook" } },
        create: {
          projectId: request.params.projectId,
          provider: "webhook",
          enabled: parsed.data.enabled,
          configJson: { url: parsed.data.url, events: parsed.data.events },
        },
        update: {
          enabled: parsed.data.enabled,
          configJson: { url: parsed.data.url, events: parsed.data.events },
        },
        select: { id: true, provider: true, enabled: true, configJson: true, updatedAt: true },
      });
      return { ok: true, data: saved };
    },
  );

  app.get("/api/v1/notifications", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const notifications = await prisma.notification.findMany({
      where: {
        OR: [{ userId: user.id }, { userId: null }],
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return { ok: true, data: notifications };
  });

  app.patch<{ Params: { id: string } }>("/api/v1/notifications/:id/read", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    await prisma.notification.updateMany({
      where: { id: request.params.id, OR: [{ userId: user.id }, { userId: null }] },
      data: { read: true },
    });
    return { ok: true, data: { read: true } };
  });
}
