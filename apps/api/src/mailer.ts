import nodemailer from "nodemailer";

export interface SmtpConfig {
  host?: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
}

export function readSmtpConfig(): SmtpConfig {
  return {
    host: process.env.SMTP_HOST || undefined,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER || undefined,
    pass: process.env.SMTP_PASS || undefined,
    from: process.env.SMTP_FROM || "noreply@example.com",
  };
}

export function isSmtpConfigured(): boolean {
  return Boolean(readSmtpConfig().host);
}

/**
 * Sends a notification email when SMTP is configured.
 * Returns { sent: false, reason: "smtp_not_configured" } when unconfigured — never fakes delivery.
 */
export async function sendNotificationEmail(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const cfg = readSmtpConfig();
  if (!cfg.host) {
    return { sent: false, reason: "smtp_not_configured" };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user && cfg.pass ? { user: cfg.user, pass: cfg.pass } : undefined,
  });

  await transporter.sendMail({
    from: cfg.from,
    to: params.to,
    subject: params.subject,
    text: params.text,
  });

  return { sent: true };
}
