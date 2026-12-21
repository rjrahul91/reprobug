import type { FastifyInstance } from "fastify";
import { prisma } from "../prisma.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/health", async () => {
    return {
      ok: true,
      data: {
        status: "healthy",
        service: "reprobug-api",
        version: "0.1.0-alpha.0",
        timestamp: new Date().toISOString(),
      },
    };
  });

  app.get("/api/v1/ready", async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return {
        ok: true,
        data: { status: "ready", database: "connected" },
      };
    } catch {
      return reply.status(503).send({
        ok: false,
        error: { code: "NOT_READY", message: "Database connection unavailable." },
      });
    }
  });
}
