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
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER)?.trim();
  const pass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)
    ?.replace(/\s+/g, '')
    .trim();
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
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 10000,
  });
}

async function deliverEmail({ to, subject, text, html, attachments = [] }) {
  if (!to) {
    return { sent: false, reason: 'Recipient email is missing' };
  }

  const senderEmail =
    process.env.SMTP_USER || process.env.GMAIL_USER || 'chstechnologiesinfo@gmail.com';
  const transporter = getTransporter();

  let lastReason = 'Email transport not configured';

  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from: `"Code:HiveS — CHS Technologies" <${senderEmail}>`,
        replyTo: 'chstechnologiesinfo@gmail.com',
        to,
        subject,
        text,
        html,
        attachments,
      });
      console.log(`[Mailer] Email sent from ${senderEmail} to ${to}: ${info.messageId}`);
      return { sent: true, from: senderEmail, to, messageId: info.messageId };
    } catch (err) {
      lastReason = `SMTP failed: ${err.message}`;
      console.warn(`[Mailer] SMTP failed for ${to}, trying webhook fallback:`, err.message);
    }
  }

  const webhookUrl = process.env.GMAIL_WEBHOOK_URL?.trim();
  const webhookSecret = process.env.GMAIL_WEBHOOK_SECRET?.trim();
  if (webhookUrl) {
    try {
      const firstAttachment = attachments[0];
      const webhookBody = {
        secret: webhookSecret,
        studentEmail: to,
        studentSubject: subject,
        studentText: text,
        studentHtml: html,
        to,
        subject,
        text,
        html,
        ...(firstAttachment
          ? {
              attachmentBase64: Buffer.isBuffer(firstAttachment.content)
                ? firstAttachment.content.toString('base64')
                : String(firstAttachment.content || ''),
              attachmentName: firstAttachment.filename,
              attachmentMimeType: firstAttachment.contentType,
            }
          : {}),
      };
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(webhookBody),
      });
      const rawText = await resp.text().catch(() => '');
      let parsed = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
      if (resp.ok && (!parsed || parsed.ok !== false)) {
        console.log(`[Mailer] Email sent via webhook to ${to}`);
        return { sent: true, from: 'chstechnologiesinfo@gmail.com', to, via: 'webhook' };
      }
      lastReason = `Webhook error (${resp.status}): ${parsed?.error || rawText.slice(0, 200)}`;
      console.warn(`[Mailer] Webhook returned error for ${to}: ${resp.status} ${rawText}`);
    } catch (err) {
      lastReason = `Webhook request failed: ${err.message}`;
      console.error(`[Mailer] Webhook failed for ${to}:`, err.message);
    }
  } else if (!transporter) {
    lastReason = 'Neither GMAIL_APP_PASSWORD nor GMAIL_WEBHOOK_URL is set in Render Environment';
  }

  console.warn(`[Mailer] Skipped email "${subject}" to ${to} (${lastReason}).`);
  return { sent: false, reason: lastReason };
}

async function sendMailToSuperAdmin({ superAdminEmail, subject, text, html }) {
  const recipient = process.env.SUPERADMIN_EMAIL || superAdminEmail;
  if (!recipient) {
    return { sent: false, reason: 'No Super Admin recipient email' };
  }
  return deliverEmail({ to: recipient, subject, text, html });
}

function formatIndianPhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return 'N/A';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91 ${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+91 ${digits.slice(2)}`;
  return raw;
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
    `Phone Number: ${formatIndianPhone(admin.phone)}`,
    `Campus Address: ${admin.address || 'N/A'}`,
    `Joined Date: ${admin.joinedDate}`,
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #e31317; color: #ffffff; padding: 18px 24px;">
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
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Phone Number:</strong></td><td style="padding: 6px 0;">${formatIndianPhone(admin.phone)}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Campus Address:</strong></td><td style="padding: 6px 0;">${admin.address || 'N/A'}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748b;"><strong>Joined Date:</strong></td><td style="padding: 6px 0;">${admin.joinedDate}</td></tr>
        </table>
      </div>
    </div>
  `;

  const adminRecipient = process.env.SUPERADMIN_EMAIL || superAdminEmail;
  const tasks = [];
  if (admin.email) {
    tasks.push(deliverEmail({ to: admin.email, subject, text, html }));
  }
  if (adminRecipient && adminRecipient.toLowerCase() !== String(admin.email || '').toLowerCase()) {
    tasks.push(deliverEmail({ to: adminRecipient, subject, text, html }));
  }
  const results = await Promise.all(tasks);
  return results[0] || { sent: false, reason: 'No recipient email' };
}

export async function sendStudentOnboardedEmail(superAdminEmail, student) {
  const subject = `[Code:HiveS] Welcome! Your Student Portal Account — ${student.name} (${student.rollNo})`;
  const paymentLabel = student.paymentStatus || (student.feePaid ? 'Paid to CHS' : 'Not Paid');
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
      <div style="background: #e31317; color: #ffffff; padding: 18px 24px;">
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

  const adminRecipient = process.env.SUPERADMIN_EMAIL || superAdminEmail;
  const tasks = [];
  if (student.email) {
    tasks.push(deliverEmail({ to: student.email, subject, text, html }));
  }
  if (adminRecipient && adminRecipient.toLowerCase() !== String(student.email || '').toLowerCase()) {
    tasks.push(deliverEmail({ to: adminRecipient, subject, text, html }));
  }
  const results = await Promise.all(tasks);
  return results[0] || { sent: false, reason: 'No recipient email' };
}

function getJpegDimensions(buf) {
  let i = 2;
  while (i + 8 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return { width: 1024, height: 724 };
}

function jpegToPdfBuffer(jpegBuf) {
  const { width, height } = getJpegDimensions(jpegBuf);
  const ptW = 842;
  const ptH = Math.round((ptW * height) / width);
  const chunks = [];
  const offsets = [0];
  let pos = 0;
  const pushStr = (s) => {
    const b = Buffer.from(s, 'latin1');
    chunks.push(b);
    pos += b.length;
  };
  const pushBuf = (b) => {
    chunks.push(b);
    pos += b.length;
  };
  const startObj = (n) => {
    offsets[n] = pos;
    pushStr(`${n} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n');
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );
  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBuf.length} >>\nstream\n`
  );
  pushBuf(jpegBuf);
  pushStr('\nendstream\nendobj\n');
  const contentStream = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefPos = pos;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let n = 1; n <= 5; n += 1) {
    pushStr(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);
  return Buffer.concat(chunks);
}

export async function sendCertificateEmail({
  studentEmail,
  studentName,
  courseTitle,
  certificateCode,
  fromDate,
  toDate,
  certificateDataUrl,
}) {
  if (!studentEmail) {
    return { sent: false, reason: 'Student email is missing' };
  }

  const senderEmail = process.env.SMTP_USER || process.env.GMAIL_USER || 'chstechnologiesinfo@gmail.com';
  const subject = `[Code:HiveS] Official Certificate Issued — ${courseTitle} (${certificateCode})`;
  const text = [
    `Congratulations ${studentName}!`,
    ``,
    `Your official Code:HiveS Certificate of Completion has been authorized and issued.`,
    `Course: ${courseTitle}`,
    `Certificate ID: ${certificateCode}`,
    fromDate && toDate ? `Duration: From ${fromDate} to ${toDate}` : '',
    ``,
    `Issued by CHS Technologies (chstechnologiesinfo@gmail.com).`,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 12px; overflow: hidden;">
      <div style="background: #e31317; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 20px;">Code:HiveS — Certificate of Completion</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Authorized &amp; Offered by CHS Technologies</p>
      </div>
      <div style="padding: 22px 24px; color: #1f2937; font-size: 14px; line-height: 1.6;">
        <p>Dear <strong>${studentName}</strong>,</p>
        <p>Congratulations on successfully completing your live internship &amp; training program!</p>
        <div style="background: #fff5f5; border: 1px solid #fecaca; border-radius: 10px; padding: 14px 16px; margin: 14px 0;">
          <p style="margin: 4px 0;"><strong>Course:</strong> ${courseTitle}</p>
          <p style="margin: 4px 0;"><strong>Certificate ID:</strong> <span style="font-family: monospace;">${certificateCode}</span></p>
          ${fromDate && toDate ? `<p style="margin: 4px 0;"><strong>Period:</strong> From ${fromDate} to ${toDate}</p>` : ''}
        </div>
        <p style="font-size: 12px; color: #6b7280;">For verification or support, contact <a href="mailto:chstechnologiesinfo@gmail.com">chstechnologiesinfo@gmail.com</a>.</p>
      </div>
    </div>
  `;

  const attachments = [];
  if (typeof certificateDataUrl === 'string' && certificateDataUrl.startsWith('data:image/jpeg;base64,')) {
    const base64Data = certificateDataUrl.replace(/^data:image\/jpeg;base64,/, '');
    const jpegBuf = Buffer.from(base64Data, 'base64');
    const pdfBuf = jpegToPdfBuffer(jpegBuf);
    attachments.push({
      filename: `CodeHiveS_Certificate_${certificateCode}.pdf`,
      content: pdfBuf,
      contentType: 'application/pdf',
    });
  } else if (typeof certificateDataUrl === 'string' && certificateDataUrl.startsWith('data:image/png;base64,')) {
    const base64Data = certificateDataUrl.replace(/^data:image\/png;base64,/, '');
    attachments.push({
      filename: `CodeHiveS_Certificate_${certificateCode}.png`,
      content: Buffer.from(base64Data, 'base64'),
      contentType: 'image/png',
    });
  }

  return deliverEmail({ to: studentEmail, subject, text, html, attachments });
}

export async function sendPasswordResetOtpEmail({ to, name, roleLabel = 'Portal', otp }) {
  const displayName = name || roleLabel;
  const subject = `Code : HiveS — ${roleLabel} Password Reset OTP: ${otp}`;
  const text = [
    `Hello ${displayName},`,
    '',
    `Your one-time password (OTP) to reset your Code : HiveS ${roleLabel} password is: ${otp}`,
    '',
    'This OTP is valid for 10 minutes. If you did not request a password reset, please ignore this email.',
    '',
    'Regards,',
    'CHS Technologies Security',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background: #ffffff;">
      <div style="background: #e31317; padding: 20px 24px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 18px;">Code : HiveS — ${roleLabel} OTP</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Password Reset Verification</p>
      </div>
      <div style="padding: 24px; color: #1e293b; font-size: 14px; line-height: 1.6;">
        <p style="margin-top: 0;">Hello <strong>${displayName}</strong>,</p>
        <p>Use the following 6-digit OTP to reset your ${roleLabel} password:</p>
        <div style="margin: 20px 0; padding: 16px; text-align: center; background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px;">
          <span style="font-family: monospace; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #b90e12;">${otp}</span>
        </div>
        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
          This code expires in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  return deliverEmail({ to, subject, text, html });
}

export async function sendSuperAdminOtpEmail({ to, name, otp }) {
  return sendPasswordResetOtpEmail({ to, name, roleLabel: 'Super Admin', otp });
}
