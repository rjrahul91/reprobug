import { z } from "zod";

export const UserRoleSchema = z.enum([
  "INSTANCE_ADMIN",
  "PROJECT_OWNER",
  "MAINTAINER",
  "DEVELOPER",
  "VIEWER",
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const IssueStatusSchema = z.enum([
  "OPEN",
  "IN_PROGRESS",
  "NEEDS_INFO",
  "RESOLVED",
  "CLOSED",
  "IGNORED",
]);
export type IssueStatus = z.infer<typeof IssueStatusSchema>;

export const IssueSeveritySchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
export type IssueSeverity = z.infer<typeof IssueSeveritySchema>;

export const ActionTypeSchema = z.enum([
  "click",
  "navigation",
  "scroll",
  "viewport",
  "error",
  "network",
  "custom",
]);
export type ActionType = z.infer<typeof ActionTypeSchema>;

export const NetworkFailureCategorySchema = z.enum([
  "http_error",
  "timeout",
  "network_error",
  "aborted",
  "slow_request",
]);
export type NetworkFailureCategory = z.infer<typeof NetworkFailureCategorySchema>;

export const WidgetPositionSchema = z.enum([
  "bottom-right",
  "bottom-left",
  "top-right",
  "top-left",
]);
export type WidgetPosition = z.infer<typeof WidgetPositionSchema>;

export const WidgetThemeSchema = z.enum(["dark", "light", "auto"]);
export type WidgetTheme = z.infer<typeof WidgetThemeSchema>;

export const ConsentStateSchema = z.object({
  diagnostics: z.boolean().default(false),
  errorCapture: z.boolean().default(false),
  networkCapture: z.boolean().default(false),
  actionTimeline: z.boolean().default(false),
  sessionReplay: z.boolean().default(false),
  screenshot: z.boolean().default(false),
  updatedAt: z.string().datetime().optional(),
});
export type ConsentState = z.infer<typeof ConsentStateSchema>;
