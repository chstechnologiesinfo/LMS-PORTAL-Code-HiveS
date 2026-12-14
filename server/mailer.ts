import nodemailer from 'nodemailer';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = path.resolve(__dirname, '..', '.env');

function readLatestEnv(): Record<string, string> {
  const result: Record<string, string> = {};
  if (!existsSync(ENV_FILE)) return result;

  const lines = readFileSync(ENV_FILE, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    result[key] = val;
  }
  return result;
}

export interface ApplicationEmailData {
  id: string;
  name: string;
  email: string;
  phone: string;
  graduationYear: string;
  course: string;
  submittedAt: string;
}

export interface EmailDispatchResult {
  sent: boolean;
  studentEmailSent: boolean;
  adminEmailSent: boolean;
  reason?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendApplicationEmails(
  app: ApplicationEmailData
): Promise<EmailDispatchResult> {
  const fileEnv = readLatestEnv();
  const webhookUrl = (fileEnv.GMAIL_WEBHOOK_URL ?? process.env.GMAIL_WEBHOOK_URL)?.trim();
  const webhookSecret = (
    fileEnv.GMAIL_WEBHOOK_SECRET ?? process.env.GMAIL_WEBHOOK_SECRET
  )?.trim();
  const gmailUser = (fileEnv.GMAIL_USER ?? process.env.GMAIL_USER)?.trim();
  const gmailPass = (fileEnv.GMAIL_APP_PASSWORD ?? process.env.GMAIL_APP_PASSWORD)
    ?.replace(/\s+/g, '')
    .trim();
  const adminEmail =
    (fileEnv.ADMIN_EMAIL ?? process.env.ADMIN_EMAIL)?.trim() || gmailUser;

  const safeName = escapeHtml(app.name);
  const safeEmail = escapeHtml(app.email);
  const safePhone = escapeHtml(app.phone);
  const safeYear = escapeHtml(app.graduationYear);
  const safeCourse = escapeHtml(app.course);
  const safeId = escapeHtml(app.id);

  const studentSubject = `Code:Hives Application Confirmation (${app.id})`;
  const studentText = [
    `Hi ${app.name},`,
    '',
    `Thank you for applying to Code:Hives.`,
    `Reference ID: ${app.id}`,
    `Certification Track: ${app.course}`,
    `Graduation Year: ${app.graduationYear}`,
    '',
    'Our admissions team will reach out to you within 24 hours with your next steps.',
    '',
    'Best regards,',
    'Code:Hives Admissions Team',
  ].join('\n');

  const studentHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b; line-height: 1.6;">
        <p>Hi ${safeName},</p>
        <p>Thank you for applying to <strong>Code:Hives</strong>. Your application has been received.</p>
        <p>
          <strong>Reference ID:</strong> ${safeId}<br />
          <strong>Track:</strong> ${safeCourse}<br />
          <strong>Graduation Year:</strong> ${safeYear}
        </p>
        <p>Our admissions team will reach out to you within 24 hours with your next steps.</p>
        <p>Best regards,<br />Code:Hives Admissions Team</p>
      </div>
    `;

  const adminSubject = `New Student Application (${app.id}): ${app.name}`;
  const adminText = [
    `New Code:Hives Application Received`,
    `Reference ID: ${app.id}`,
    `Name: ${app.name}`,
    `Email: ${app.email}`,
    `Phone: ${app.phone}`,
    `Graduation Year: ${app.graduationYear}`,
    `Track: ${app.course}`,
    `Submitted At: ${app.submittedAt}`,
  ].join('\n');
  const adminHtml = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 580px; margin: 0 auto; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;">
        <div style="background: #e31317; padding: 18px 24px; color: #ffffff;">
          <strong style="font-size: 18px;">New Student Application — ${safeId}</strong>
        </div>
        <div style="padding: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 6px 0; color: #64748b;">Full Name</td><td style="padding: 6px 0; font-weight: 600;">${safeName}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Email</td><td style="padding: 6px 0; font-weight: 600;">${safeEmail}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Phone</td><td style="padding: 6px 0; font-weight: 600;">${safePhone}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Graduation Year</td><td style="padding: 6px 0; font-weight: 600;">${safeYear}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;">Course Track</td><td style="padding: 6px 0; font-weight: 600;">${safeCourse}</td></tr>
          </table>
        </div>
      </div>
    `;

  if (webhookUrl && adminEmail) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: webhookSecret,
          studentEmail: app.email,
          studentSubject,
          studentText,
          studentHtml,
          adminEmail,
          adminSubject,
          adminText,
          adminHtml,
          replyTo: app.email,
        }),
      });
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        return {
          sent: false,
          studentEmailSent: false,
          adminEmailSent: false,
          reason: `Gmail webhook returned HTTP ${response.status}: ${text}`,
        };
      }
      return {
        sent: true,
        studentEmailSent: true,
        adminEmailSent: true,
      };
    } catch (err) {
      return {
        sent: false,
        studentEmailSent: false,
        adminEmailSent: false,
        reason: `Gmail webhook request failed: ${String(err)}`,
      };
    }
  }

  if (!gmailUser || !gmailPass || !adminEmail) {
    return {
      sent: false,
      studentEmailSent: false,
      adminEmailSent: false,
      reason: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env.',
    };
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
  });

  const studentMailPromise = transporter.sendMail({
    from: `"Code:Hives Admissions" <${gmailUser}>`,
    to: app.email,
    subject: studentSubject,
    text: studentText,
    html: studentHtml,
  });

  const adminMailPromise = transporter.sendMail({
    from: `"Code:Hives Admissions" <${gmailUser}>`,
    to: adminEmail,
    replyTo: app.email,
    subject: adminSubject,
    text: adminText,
    html: adminHtml,
  });

  const [studentResult, adminResult] = await Promise.allSettled([
    studentMailPromise,
    adminMailPromise,
  ]);

  const studentEmailSent = studentResult.status === 'fulfilled';
  const adminEmailSent = adminResult.status === 'fulfilled';
  const errors: string[] = [];

  if (studentResult.status === 'rejected') {
    errors.push(`Student email failed: ${String(studentResult.reason)}`);
  }
  if (adminResult.status === 'rejected') {
    errors.push(`Admin email failed: ${String(adminResult.reason)}`);
  }

  return {
    sent: studentEmailSent && adminEmailSent,
    studentEmailSent,
    adminEmailSent,
    reason: errors.length > 0 ? errors.join(' | ') : undefined,
  };
}
