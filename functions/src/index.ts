import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import nodemailer from 'nodemailer';

const gmailUserSecret = defineSecret('GMAIL_USER');
const gmailPasswordSecret = defineSecret('GMAIL_APP_PASSWORD');

const NAME_REGEX = /^[A-Za-z.\s]+$/;
const EMAIL_REGEX =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.(com|edu|org|net|in|co\.in|ac\.in|io|dev|gov)$/i;
const PHONE_REGEX = /^\d{10}$/;

interface ApplicationPayload {
  name: string;
  email: string;
  phone: string;
  graduationYear: string;
  course: string;
}

interface StoredApplication extends ApplicationPayload {
  id: string;
  submittedAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateApplication(body: unknown): string | null {
  if (!isRecord(body)) return 'Invalid application data.';

  const { name, email, phone, graduationYear, course } = body;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    !NAME_REGEX.test(name.trim()) ||
    name.trim().replace(/[\s.]+/g, '').length < 2
  ) {
    return 'Invalid full name. Use letters, spaces, and periods only (at least 2 letters).';
  }
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return 'Invalid email ID. Use a valid domain (e.g. name@gmail.com).';
  }
  if (typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
    return 'Invalid phone number. Must be exactly 10 digits.';
  }
  if (
    typeof graduationYear !== 'string' ||
    !/^\d{4}$/.test(graduationYear.trim()) ||
    Number(graduationYear) < 2000 ||
    Number(graduationYear) > 2040
  ) {
    return 'Invalid graduation year. Must be between 2000 and 2040.';
  }
  if (typeof course !== 'string' || !course.trim() || course.trim().length > 120) {
    return 'Please select a valid certification track.';
  }
  return null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendApplicationEmails(app: StoredApplication) {
  const gmailUser = gmailUserSecret.value().trim();
  const gmailPassword = gmailPasswordSecret.value().replace(/\s+/g, '').trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim() || gmailUser;

  if (!gmailUser || !gmailPassword || !adminEmail) {
    return {
      sent: false,
      studentEmailSent: false,
      adminEmailSent: false,
      reason: 'Gmail notification secrets are not configured.',
    };
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: gmailUser, pass: gmailPassword },
  });

  const safeName = escapeHtml(app.name);
  const safeEmail = escapeHtml(app.email);
  const safePhone = escapeHtml(app.phone);
  const safeYear = escapeHtml(app.graduationYear);
  const safeCourse = escapeHtml(app.course);
  const safeId = escapeHtml(app.id);

  const results = await Promise.allSettled([
    transporter.sendMail({
      from: `"Code:Hives Admissions" <${gmailUser}>`,
      to: app.email,
      subject: `Application Received (${app.id}) — Code:Hives Certification & Internship`,
      text: [
        `Hi ${app.name},`,
        '',
        'Thank you for applying to Code:Hives!',
        `Reference ID: ${app.id}`,
        `Certification Track: ${app.course}`,
        `Graduation Year: ${app.graduationYear}`,
        '',
        'Our admissions counselor will contact you within 24 hours with your next steps.',
        '',
        '— Code:Hives Team',
      ].join('\n'),
      html: `<p>Hi <strong>${safeName}</strong>,</p><p>Your Code:Hives application has been received.</p><p><strong>Reference ID:</strong> ${safeId}<br><strong>Track:</strong> ${safeCourse}<br><strong>Graduation Year:</strong> ${safeYear}</p><p>Our admissions counselor will contact you within 24 hours.</p>`,
    }),
    transporter.sendMail({
      from: `"Code:Hives Admissions" <${gmailUser}>`,
      to: adminEmail,
      replyTo: app.email,
      subject: `New Student Application (${app.id}): ${app.name}`,
      text: [
        'New Code:Hives Application Received',
        `Reference ID: ${app.id}`,
        `Name: ${app.name}`,
        `Email: ${app.email}`,
        `Phone: ${app.phone}`,
        `Graduation Year: ${app.graduationYear}`,
        `Track: ${app.course}`,
        `Submitted At: ${app.submittedAt}`,
      ].join('\n'),
      html: `<p><strong>New Student Application — ${safeId}</strong></p><p>Name: ${safeName}<br>Email: ${safeEmail}<br>Phone: ${safePhone}<br>Graduation Year: ${safeYear}<br>Track: ${safeCourse}</p>`,
    }),
  ]);

  const errors = results
    .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
    .map((result, index) => `${index === 0 ? 'Student' : 'Admin'} email failed: ${String(result.reason)}`);
  const studentEmailSent = results[0].status === 'fulfilled';
  const adminEmailSent = results[1].status === 'fulfilled';
  return {
    sent: studentEmailSent && adminEmailSent,
    studentEmailSent,
    adminEmailSent,
    reason: errors.length > 0 ? errors.join(' | ') : undefined,
  };
}

if (getApps().length === 0) initializeApp();
const db = getFirestore();

export const applications = onRequest(
  {
    region: 'us-central1',
    cors: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'https://chstechnologiesinfo.github.io',
    ],
    secrets: [gmailUserSecret, gmailPasswordSecret],
    maxInstances: 10,
  },
  async (request, response) => {
    if (request.method !== 'POST') {
      response.set('Allow', 'POST').status(405).json({ error: 'Method not allowed.' });
      return;
    }

    const validationError = validateApplication(request.body);
    if (validationError) {
      response.status(400).json({ error: validationError });
      return;
    }

    const body = request.body as ApplicationPayload;
    const snapshot = await db.collection('applications').count().get();
    const application: StoredApplication = {
      id: `CHS-2026-${snapshot.data().count + 1001}`,
      name: body.name.trim(),
      email: body.email.trim(),
      phone: body.phone.trim(),
      graduationYear: body.graduationYear.trim(),
      course: body.course.trim(),
      submittedAt: new Date().toISOString(),
    };

    try {
      await db.collection('applications').doc(application.id).create(application);
    } catch (error) {
      logger.error('Failed to save application to Firestore.', error);
      response.status(500).json({ error: 'Could not save your application. Please try again.' });
      return;
    }

    let emailStatus;
    try {
      emailStatus = await sendApplicationEmails(application);
    } catch (error) {
      logger.error('Application saved, but notification email could not be sent.', error);
      emailStatus = {
        sent: false,
        studentEmailSent: false,
        adminEmailSent: false,
        reason: 'Email notification failed.',
      };
    }
    if (!emailStatus.sent && emailStatus.reason) {
      logger.warn('Application saved, but notification email was not sent.', emailStatus);
    }

    response.status(201).json({
      message: 'Application submitted successfully.',
      storage: 'firestore',
      application,
      emailStatus,
    });
  }
);
