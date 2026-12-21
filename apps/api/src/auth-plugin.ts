import type { FastifyReply, FastifyRequest } from "fastify";
import type { UserRole } from "@reprobug/shared";
import { prisma } from "./prisma.js";
import { hasMinimumRole, sha256Hex } from "./security.js";

export const SESSION_COOKIE = "rb_session";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  sessionId: string;
}

declare module "fastify" {
  interface FastifyRequest {
    authUser: AuthenticatedUser | null;
  }
}

export async function resolveSessionUser(request: FastifyRequest): Promise<AuthenticatedUser | null> {
  const token = request.cookies?.[SESSION_COOKIE];
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256Hex(token) },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date() || !session.user.active) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: session.user.role as UserRole,
    sessionId: session.id,
  };
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<AuthenticatedUser | null> {
  const user = request.authUser ?? (await resolveSessionUser(request));
  if (!user) {
    await reply.status(401).send({
      ok: false,
      error: { code: "UNAUTHORIZED", message: "Authentication required." },
    });
    return null;
  }
  request.authUser = user;
  return user;
}

export async function requireProjectAccess(
  request: FastifyRequest,
  reply: FastifyReply,
  projectId: string,
  minRole: UserRole = "VIEWER",
): Promise<AuthenticatedUser | null> {
  const user = await requireAuth(request, reply);
  if (!user) return null;

  if (user.role === "INSTANCE_ADMIN") {
    return user;
  }

  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
  });

  if (!membership || !hasMinimumRole(membership.role as UserRole, minRole)) {
    await reply.status(403).send({
      ok: false,
      error: { code: "FORBIDDEN", message: "You do not have access to this project." },
    });
    return null;
  }

  return user;
}

export async function recordAuditLog(params: {
  userId?: string;
  projectId?: string;
  action: string;
  target?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        projectId: params.projectId,
        action: params.action,
        target: params.target,
        ipAddress: params.ipAddress,
        metadata: params.metadata as never,
      },
    });
  } catch {
    // Audit logging should not break primary operation if transient DB issue occurs
  }
}
