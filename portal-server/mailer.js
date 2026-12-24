import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadEnvFile(envPath) {
  try {
    if (!fs.existsSync(envPath)) return;
    const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.error('[Mailer] Error loading .env:', err.message);
  }
}

loadEnvFile(path.join(__dirname, '.env'));
loadEnvFile(path.join(__dirname, '..', '.env'));

function getTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    return null;
  }

  const host = process.env.SMTP_HOST || (user.endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
  const port = Number(process.env.SMTP_PORT) || (host === 'smtp.gmail.com' ? 465 : 587);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

async function sendMailToSuperAdmin({ superAdminEmail, subject, text, html }) {
  const recipient = process.env.SUPERADMIN_EMAIL || superAdminEmail;
  if (!recipient) {
    console.warn('[Mailer] No Super Admin recipient email found.');
    return { sent: false, reason: 'No recipient email' };
  }

  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[Mailer] Skipped email "${subject}" to ${recipient} (SMTP_USER / SMTP_PASS not configured in server/.env).`);
    return { sent: false, reason: 'SMTP credentials not configured' };
  }

  const info = await transporter.sendMail({
    from: `"Code : HiveS Portal" <${process.env.SMTP_USER}>`,
    to: recipient,
    subject,
    text,
    html,
  });

  console.log(`[Mailer] Email sent to ${recipient}: ${info.messageId}`);
  return { sent: true, messageId: info.messageId };
}

export async function sendCollegeOnboardedEmail(superAdminEmail, admin) {
  const subject = `[Code : HiveS] New College Onboarded — ${admin.collegeName} (${admin.collegeCode})`;
  const text = [
    'A new college has been onboarded on Code : HiveS.',
    '',
    `College Name: ${admin.collegeName}`,
    `Institutional Code: ${admin.collegeCode}`,
    `Admin Full Name: ${admin.name}`,
    `College Email: ${admin.email}`,
    `Pincode: ${admin.pincode || 'N/A'}`,
    `Affiliation: ${admin.affiliation || 'N/A'}`,
    `Phone Number: ${admin.phone || 'N/A'}`,
    `Campus Address: ${admin.address || 'N/A'}`,
    `Joined Date: ${admin.joinedDate}`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #6d28d9; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">New College Onboarded</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Code : HiveS Admin Notification</p>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>College Name:</strong></td><td style="padding: 6px 0;">${admin.collegeName}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Institutional Code:</strong></td><td style="padding: 6px 0;">${admin.collegeCode}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Admin Full Name:</strong></td><td style="padding: 6px 0;">${admin.name}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>College Email:</strong></td><td style="padding: 6px 0;">${admin.email}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Pincode:</strong></td><td style="padding: 6px 0;">${admin.pincode || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Affiliation:</strong></td><td style="padding: 6px 0;">${admin.affiliation || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Phone Number:</strong></td><td style="padding: 6px 0;">${admin.phone || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Campus Address:</strong></td><td style="padding: 6px 0;">${admin.address || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Joined Date:</strong></td><td style="padding: 6px 0;">${admin.joinedDate}</td></tr>
        </table>
      </div>
    </div>
  `;

  return sendMailToSuperAdmin({ superAdminEmail, subject, text, html });
}

export async function sendStudentOnboardedEmail(superAdminEmail, student) {
  const subject = `[Code : HiveS] New Student Onboarded — ${student.name} (${student.rollNo})`;
  const paymentLabel = student.feePaid ? 'PAID' : 'Not Paid';
  const text = [
    'A new student has been onboarded on Code : HiveS.',
    '',
    `Student Name: ${student.name}`,
    `Roll / Hall Ticket No: ${student.rollNo}`,
    `Student Email: ${student.email}`,
    `Login Password: ${student.password}`,
    `Contact Phone: ${student.phone || 'N/A'}`,
    `Assigned College: ${student.collegeName} (${student.collegeCode})`,
    `Department: ${student.department || 'N/A'}`,
    `Graduation Year: ${student.year || 'N/A'}`,
    `Fee Payment Status: ${paymentLabel}`,
    `Registration Date: ${student.registrationDate}`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #6d28d9; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">New Student Onboarded</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Code : HiveS Admin Notification</p>
      </div>
      <div style="padding: 20px 24px; color: #1e293b; font-size: 14px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Student Name:</strong></td><td style="padding: 6px 0;">${student.name}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Roll / Hall Ticket No:</strong></td><td style="padding: 6px 0;">${student.rollNo}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Student Email:</strong></td><td style="padding: 6px 0;">${student.email}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Login Password:</strong></td><td style="padding: 6px 0; font-family: monospace;">${student.password}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Contact Phone:</strong></td><td style="padding: 6px 0;">${student.phone || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Assigned College:</strong></td><td style="padding: 6px 0;">${student.collegeName} (${student.collegeCode})</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Department:</strong></td><td style="padding: 6px 0;">${student.department || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Graduation Year:</strong></td><td style="padding: 6px 0;">${student.year || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Fee Payment Status:</strong></td><td style="padding: 6px 0;"><strong>${paymentLabel}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Registration Date:</strong></td><td style="padding: 6px 0;">${student.registrationDate}</td></tr>
        </table>
      </div>
    </div>
  `;

  return sendMailToSuperAdmin({ superAdminEmail, subject, text, html });
}
