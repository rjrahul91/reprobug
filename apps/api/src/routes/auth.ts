import type { FastifyInstance } from "fastify";
import {
  ChangePasswordSchema,
  InviteMemberSchema,
  LoginSchema,
  SetupAdminSchema,
} from "@reprobug/shared";
import { env } from "../env.js";
import { prisma } from "../prisma.js";
import {
  recordAuditLog,
  requireAuth,
  SESSION_COOKIE,
} from "../auth-plugin.js";
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "../security.js";

function setSessionCookie(reply: Parameters<FastifyInstance["setErrorHandler"]>[0] extends never ? never : import("fastify").FastifyReply, token: string): void {
  reply.setCookie(SESSION_COOKIE, token, {
    path: "/",
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: env.SESSION_TTL_SECONDS,
  });
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/auth/setup-status", async () => {
    const adminCount = await prisma.user.count({
      where: { role: "INSTANCE_ADMIN" },
    });
    return {
      ok: true,
      data: {
        needsSetup: adminCount === 0,
        allowPublicRegistration: env.ALLOW_PUBLIC_REGISTRATION,
      },
    };
  });

  app.post(
    "/api/v1/auth/setup",
    {
      config: {
        rateLimit: { max: env.RATE_LIMIT_AUTH_MAX, timeWindow: env.RATE_LIMIT_WINDOW_MS },
      },
    },
    async (request, reply) => {
      const existingAdmins = await prisma.user.count({
        where: { role: "INSTANCE_ADMIN" },
      });
      if (existingAdmins > 0) {
        return reply.status(409).send({
          ok: false,
          error: {
            code: "ALREADY_INITIALIZED",
            message: "An administrator account already exists.",
          },
        });
      }

      const parsed = SetupAdminSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid setup payload.",
            details: parsed.error.flatten(),
          },
        });
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const token = generateOpaqueToken("rbs_", 32);
      const expiresAt = new Date(Date.now() + env.SESSION_TTL_SECONDS * 1000);

      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email: parsed.data.email.toLowerCase(),
            name: parsed.data.name.trim(),
            passwordHash,
            role: "INSTANCE_ADMIN",
          },
        });
        await tx.session.create({
          data: {
            tokenHash: sha256Hex(token),
            userId: created.id,
            userAgent: request.headers["user-agent"]?.slice(0, 255),
            ipAddress: request.ip,
            expiresAt,
          },
        });
        return created;
      });

      setSessionCookie(reply, token);
      await recordAuditLog({
        userId: user.id,
        action: "auth.setup_admin",
        target: user.id,
        ipAddress: request.ip,
      });

      return reply.status(201).send({
        ok: true,
        data: {
          user: { id: user.id, email: user.email, name: user.name, role: user.role },
        },
      });
    },
  );

  app.post(
    "/api/v1/auth/login",
    {
      config: {
        rateLimit: { max: env.RATE_LIMIT_AUTH_MAX, timeWindow: env.RATE_LIMIT_WINDOW_MS },
      },
    },
    async (request, reply) => {
      const parsed = LoginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Email and password are required." },
        });
      }

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
      });

      if (!user || !user.active || !(await verifyPassword(user.passwordHash, parsed.data.password))) {
        return reply.status(401).send({
          ok: false,
          error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password." },
        });
      }

      const token = generateOpaqueToken("rbs_", 32);
      const expiresAt = new Date(Date.now() + env.SESSION_TTL_SECONDS * 1000);
      await prisma.session.create({
        data: {
          tokenHash: sha256Hex(token),
          userId: user.id,
          userAgent: request.headers["user-agent"]?.slice(0, 255),
          ipAddress: request.ip,
          expiresAt,
        },
      });

      setSessionCookie(reply, token);
      await recordAuditLog({
        userId: user.id,
        action: "auth.login",
        ipAddress: request.ip,
      });

      return {
        ok: true,
        data: {
          user: { id: user.id, email: user.email, name: user.name, role: user.role },
        },
      };
    },
  );

  app.post("/api/v1/auth/logout", async (request, reply) => {
    const token = request.cookies?.[SESSION_COOKIE];
    if (token) {
      await prisma.session.deleteMany({ where: { tokenHash: sha256Hex(token) } });
    }
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return { ok: true, data: { loggedOut: true } };
  });

  app.get("/api/v1/auth/me", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    return {
      ok: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
      },
    };
  });

  app.post("/api/v1/auth/change-password", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const parsed = ChangePasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid password change payload." },
      });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser || !(await verifyPassword(dbUser.passwordHash, parsed.data.currentPassword))) {
      return reply.status(401).send({
        ok: false,
        error: { code: "INVALID_CREDENTIALS", message: "Current password is incorrect." },
      });
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    const rotatedToken = generateOpaqueToken("rbs_", 32);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } }),
      prisma.session.deleteMany({ where: { userId: user.id } }),
      prisma.session.create({
        data: {
          tokenHash: sha256Hex(rotatedToken),
          userId: user.id,
          userAgent: request.headers["user-agent"]?.slice(0, 255),
          ipAddress: request.ip,
          expiresAt: new Date(Date.now() + env.SESSION_TTL_SECONDS * 1000),
        },
      }),
    ]);

    setSessionCookie(reply, rotatedToken);
    await recordAuditLog({ userId: user.id, action: "auth.change_password", ipAddress: request.ip });
    return { ok: true, data: { updated: true } };
  });

  app.get("/api/v1/auth/sessions", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const sessions = await prisma.session.findMany({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      select: { id: true, userAgent: true, ipAddress: true, createdAt: true, expiresAt: true },
      orderBy: { createdAt: "desc" },
    });
    return {
      ok: true,
      data: sessions.map((s) => ({ ...s, current: s.id === user.sessionId })),
    };
  });

  app.delete<{ Params: { id: string } }>("/api/v1/auth/sessions/:id", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    await prisma.session.deleteMany({
      where: { id: request.params.id, userId: user.id },
    });
    return { ok: true, data: { revoked: true } };
  });

  app.get("/api/v1/users", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    return { ok: true, data: users };
  });

  app.post("/api/v1/users/invite", async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;
    if (user.role !== "INSTANCE_ADMIN") {
      return reply.status(403).send({
        ok: false,
        error: { code: "FORBIDDEN", message: "Only instance administrators can invite users." },
      });
    }

    const parsed = InviteMemberSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid invitation payload." },
      });
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return reply.status(409).send({
        ok: false,
        error: { code: "EMAIL_EXISTS", message: "A user with this email already exists." },
      });
    }

    const temporaryPassword = generateOpaqueToken("rb_", 18);
    const passwordHash = await hashPassword(temporaryPassword);
    const created = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name?.trim() || email.split("@")[0],
        passwordHash,
        role: parsed.data.role,
      },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    if (parsed.data.projectId) {
      await prisma.projectMember.create({
        data: {
          projectId: parsed.data.projectId,
          userId: created.id,
          role: parsed.data.role,
        },
      });
    }

    await recordAuditLog({
      userId: user.id,
      projectId: parsed.data.projectId,
      action: "user.invite",
      target: created.id,
      ipAddress: request.ip,
    });

    return reply.status(201).send({
      ok: true,
      data: {
        user: created,
        temporaryPassword,
        note: "Share this one-time temporary password securely. User should change it immediately after login.",
      },
    });
  });
}
