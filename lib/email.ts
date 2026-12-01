// Email is optional. If SMTP is not configured (or the mailer cannot load),
// emails are logged to the server console instead of being sent, so the
// platform still works with no email setup.
import type { Transporter } from "nodemailer";

let transporter: Transporter | null | undefined;

async function getTransporter(): Promise<Transporter | null> {
  if (transporter !== undefined) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    transporter = null;
    return null;
  }

  try {
    const nodemailer = await import("nodemailer");
    transporter = nodemailer.default.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    return transporter;
  } catch {
    transporter = null;
    return null;
  }
}

interface SendOptions {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail({ to, subject, text, html }: SendOptions) {
  const t = await getTransporter();
  const from = process.env.SMTP_FROM || "Select Group <no-reply@selectgroup.co.za>";

  if (!t) {
    console.log(`[email:skipped] to=${to} subject="${subject}"`);
    console.log(`[email:body] ${text || html?.replace(/<[^>]+>/g, " ") || ""}`);
    return { sent: false, simulated: true };
  }

  await t.sendMail({ from, to, subject, text, html });
  return { sent: true, simulated: false };
}

export async function sendLeadNotification(
  to: string,
  lead: {
    name: string;
    company?: string | null;
    service?: string | null;
    message?: string | null;
    email?: string | null;
    phone?: string | null;
  }
) {
  const text = `New website enquiry from ${lead.name}${
    lead.company ? ` (${lead.company})` : ""
  }.\n\nService: ${lead.service || "Not specified"}\nEmail: ${
    lead.email || "-"
  }\nPhone: ${lead.phone || "-"}\n\nMessage:\n${lead.message || "-"}`;
  return sendEmail({
    to,
    subject: `New lead: ${lead.name} - ${lead.service || "Enquiry"}`,
    text,
  });
}

export function whatsappLink(phone: string, message: string): string {
  const clean = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}