import { existsSync } from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// Load root .env.local / .env cleanly when running inside apps/api
for (const candidate of [
  path.resolve(process.cwd(), ".env.local"),
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "../../.env.local"),
  path.resolve(process.cwd(), "../../.env"),
]) {
  if (existsSync(candidate)) {
    dotenv.config({ path: candidate, override: false });
  }
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  API_HOST: z.string().default("0.0.0.0"),
  LOG_LEVEL: z.string().default("info"),
  API_PUBLIC_URL: z.string().default("http://localhost:4000"),
  DASHBOARD_PUBLIC_URL: z.string().default("http://localhost:3000"),
  DATABASE_URL: z
    .string()
    .default("postgresql://reprobug:change_me_in_production@localhost:5432/reprobug?schema=public"),
  SESSION_SECRET: z.string().min(16).default("dev-only-session-secret-change-me-in-production"),
  ENCRYPTION_KEY: z
    .string()
    .default("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"),
  CSRF_ENABLED: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  ALLOW_PUBLIC_REGISTRATION: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(60 * 60 * 24 * 7),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default("./storage"),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("us-east-1"),
  S3_BUCKET: z.string().default("reprobug"),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().int().positive().default(15),
  RATE_LIMIT_INGEST_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_GENERAL_MAX: z.coerce.number().int().positive().default(300),
  MAX_REPORT_BYTES: z.coerce.number().int().positive().default(1_048_576),
  MAX_REPLAY_BYTES: z.coerce.number().int().positive().default(5_242_880),
  MAX_ATTACHMENT_BYTES: z.coerce.number().int().positive().default(5_242_880),
  GITHUB_WEBHOOK_SECRET: z.string().optional(),
  GITHUB_TOKEN: z.string().optional(),
  DEFAULT_RETENTION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
});

export type AppEnv = z.infer<typeof EnvSchema>;
export const env: AppEnv = EnvSchema.parse(process.env);
