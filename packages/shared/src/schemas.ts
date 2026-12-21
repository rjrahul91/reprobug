import { z } from "zod";
import {
  ActionTypeSchema,
  ConsentStateSchema,
  IssueSeveritySchema,
  IssueStatusSchema,
  NetworkFailureCategorySchema,
  UserRoleSchema,
  WidgetPositionSchema,
  WidgetThemeSchema,
} from "./enums.js";

// --- Auth ---
export const SetupAdminSchema = z.object({
  email: z.string().email().max(255),
  name: z.string().min(2).max(120),
  password: z.string().min(12).max(200),
});
export type SetupAdminInput = z.infer<typeof SetupAdminSchema>;

export const LoginSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(200),
});

export const InviteMemberSchema = z.object({
  email: z.string().email().max(255),
  name: z.string().min(2).max(120).optional(),
  role: UserRoleSchema.exclude(["INSTANCE_ADMIN"]).default("DEVELOPER"),
  projectId: z.string().uuid().optional(),
});

// --- Projects ---
export const CreateProjectSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only")
    .optional(),
  description: z.string().max(500).optional(),
  allowedOrigins: z.array(z.string().url().max(255)).max(20).optional(),
});
export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;

export const UpdateProjectSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  archived: z.boolean().optional(),
  settings: z
    .object({
      widgetTheme: WidgetThemeSchema.optional(),
      widgetPosition: WidgetPositionSchema.optional(),
      widgetAccentColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional(),
      widgetButtonLabel: z.string().min(1).max(40).optional(),
      captureErrors: z.boolean().optional(),
      captureNetwork: z.boolean().optional(),
      captureActions: z.boolean().optional(),
      enableReplay: z.boolean().optional(),
      enableScreenshot: z.boolean().optional(),
      maskSensitiveData: z.boolean().optional(),
      retentionDays: z.number().int().min(1).max(365).optional(),
      slowRequestThresholdMs: z.number().int().min(200).max(60000).optional(),
    })
    .optional(),
});

export const AddOriginSchema = z.object({
  origin: z.string().url().max(255),
});

// --- Telemetry & Ingestion ---
export const CapturedErrorSchema = z.object({
  name: z.string().min(1).max(200),
  message: z.string().max(2000),
  stack: z.string().max(16000).optional(),
  sourceFile: z.string().max(1000).optional(),
  line: z.number().int().nonnegative().optional(),
  column: z.number().int().nonnegative().optional(),
  timestamp: z.string().datetime().optional(),
  url: z.string().max(2000).optional(),
  release: z.string().max(120).optional(),
});
export type CapturedError = z.infer<typeof CapturedErrorSchema>;

export const NetworkEventSchema = z.object({
  method: z.string().min(1).max(16),
  url: z.string().max(2000),
  status: z.number().int().min(0).max(599).optional(),
  durationMs: z.number().nonnegative().max(600000),
  timestamp: z.string().datetime().optional(),
  failureCategory: NetworkFailureCategorySchema,
  errorMessage: z.string().max(500).optional(),
});
export type NetworkEventInput = z.infer<typeof NetworkEventSchema>;

export const ActionEventSchema = z.object({
  type: ActionTypeSchema,
  label: z.string().max(200),
  target: z.string().max(300).optional(),
  url: z.string().max(2000).optional(),
  metadata: z.record(z.union([z.string().max(200), z.number(), z.boolean(), z.null()])).optional(),
  timestamp: z.string().datetime().optional(),
});
export type ActionEventInput = z.infer<typeof ActionEventSchema>;

export const BrowserInfoSchema = z.object({
  browser: z.string().max(80).optional(),
  browserVersion: z.string().max(40).optional(),
  os: z.string().max(80).optional(),
  device: z.enum(["desktop", "mobile", "tablet", "unknown"]).default("unknown"),
  viewportWidth: z.number().int().positive().max(20000).optional(),
  viewportHeight: z.number().int().positive().max(20000).optional(),
  userAgent: z.string().max(512).optional(),
  locale: z.string().max(32).optional(),
});
export type BrowserInfo = z.infer<typeof BrowserInfoSchema>;

export const IngestReportSchema = z.object({
  idempotencyKey: z.string().min(8).max(128).optional(),
  title: z.string().min(2).max(200),
  description: z.string().min(1).max(5000),
  expectedBehavior: z.string().max(2000).optional(),
  stepsToReproduce: z.string().max(4000).optional(),
  contactEmail: z.string().email().max(255).optional().or(z.literal("")),
  severity: IssueSeveritySchema.default("MEDIUM"),
  pageUrl: z.string().max(2000).optional(),
  release: z.string().max(120).optional(),
  tags: z.array(z.string().min(1).max(40)).max(15).optional(),
  browser: BrowserInfoSchema.optional(),
  consent: ConsentStateSchema.optional(),
  errors: z.array(CapturedErrorSchema).max(50).optional(),
  networkEvents: z.array(NetworkEventSchema).max(100).optional(),
  actionEvents: z.array(ActionEventSchema).max(200).optional(),
  screenshotDataUrl: z.string().max(7_000_000).optional(),
  replaySessionId: z.string().max(128).optional(),
});
export type IngestReportInput = z.infer<typeof IngestReportSchema>;

export const IngestEventsSchema = z.object({
  idempotencyKey: z.string().min(8).max(128).optional(),
  pageUrl: z.string().max(2000).optional(),
  release: z.string().max(120).optional(),
  browser: BrowserInfoSchema.optional(),
  errors: z.array(CapturedErrorSchema).max(50).optional(),
  networkEvents: z.array(NetworkEventSchema).max(100).optional(),
  actionEvents: z.array(ActionEventSchema).max(200).optional(),
});

export const IngestReplaySchema = z.object({
  sessionKey: z.string().min(8).max(128),
  consentGranted: z.literal(true),
  pageUrl: z.string().max(2000).optional(),
  durationMs: z.number().int().nonnegative().max(3_600_000).default(0),
  viewportWidth: z.number().int().positive().max(20000).optional(),
  viewportHeight: z.number().int().positive().max(20000).optional(),
  events: z.array(z.unknown()).min(1).max(5000),
});

// --- Issue Management ---
export const UpdateIssueSchema = z.object({
  status: IssueStatusSchema.optional(),
  severity: IssueSeveritySchema.optional(),
  title: z.string().min(2).max(200).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().min(1).max(40)).max(20).optional(),
});

export const CreateCommentSchema = z.object({
  body: z.string().min(1).max(4000),
});

export const MergeIssueSchema = z.object({
  sourceReportId: z.string().uuid(),
});

export const CreateGithubIssueSchema = z.object({
  repository: z.string().regex(/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/),
  title: z.string().min(2).max(200),
  body: z.string().min(1).max(32000),
  labels: z.array(z.string().min(1).max(50)).max(10).optional(),
});

export const CreateWebhookNotificationSchema = z.object({
  url: z.string().url().max(500),
  events: z.array(z.enum(["critical_issue", "new_issue", "assigned", "status_change"])).min(1),
  enabled: z.boolean().default(true),
});

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
