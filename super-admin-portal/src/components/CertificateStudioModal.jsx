import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Printer,
  X,
  Award,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Banknote,
  QrCode,
} from 'lucide-react';
import { collectStudentPayment, sendCertificateViaEmail } from '../utils/api';

function toInputDateToday() {
  return new Date().toISOString().split('T')[0];
}

function formatISOToDDMMYYYY(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return 'DD/MM/YYYY';
  }
  const [yyyy, mm, dd] = isoDate.split('-');
  return `${dd}/${mm}/${yyyy}`;
}

function sanitizeStudentName(raw) {
  return String(raw || '')
    .replace(/[^A-Za-z.\s]/g, '')
    .slice(0, 25);
}

function wrapCenteredLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export default function CertificateStudioModal({
  initialData,
  students = [],
  courses = [],
  onRefresh,
  onClose,
}) {
  const canvasRef = useRef(null);
  const courseOptions = useMemo(() => {
    const titles = courses
      .map((c) => c?.title)
      .filter((t) => typeof t === 'string' && t.trim().length > 0);
    return Array.from(new Set(titles));
  }, [courses]);

  const [selectedStudentId, setSelectedStudentId] = useState(
    initialData?.studentId || ''
  );
  const [studentName, setStudentName] = useState(
    sanitizeStudentName(initialData?.studentName || '')
  );
  const [courseName, setCourseName] = useState(
    initialData?.courseTitle || courseOptions[0] || ''
  );
  const [certId, setCertId] = useState(
    initialData?.studentRollNo ||
      initialData?.certificateCode ||
      initialData?.id ||
      ''
  );
  const [receiverEmail, setReceiverEmail] = useState(
    initialData?.studentEmail || ''
  );
  const [fromDate, setFromDate] = useState(
    initialData?.fromDate || toInputDateToday()
  );
  const [toDate, setToDate] = useState(
    initialData?.toDate || toInputDateToday()
  );
  const [imageReady, setImageReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [collectingPayment, setCollectingPayment] = useState(false);
  const [showQrBox, setShowQrBox] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const imgRef = useRef(null);

  useEffect(() => {
    if (!courseName && courseOptions.length > 0) {
      setCourseName(courseOptions[0]);
    }
  }, [courseName, courseOptions]);

  const handleSelectStudent = (stdId) => {
    setSelectedStudentId(stdId);
    const std = students.find((s) => s.id === stdId);
    if (!std) {
      setReceiverEmail('');
      return;
    }
    setStudentName(sanitizeStudentName(std.name || ''));
    setCertId(std.rollNo || std.id || '');
    setReceiverEmail(std.email || '');
    const firstCourse = std.enrolledCourses?.[0]?.title;
    if (firstCourse) {
      setCourseName(firstCourse);
    }
  };

  const verification = useMemo(() => {
    const trimmedId = certId.trim().toLowerCase();
    const trimmedName = studentName.trim().toLowerCase();
    const trimmedCourse = courseName.trim().toLowerCase();

    const matchedById = students.find(
      (s) =>
        (s.rollNo && s.rollNo.trim().toLowerCase() === trimmedId) ||
        (s.id && s.id.trim().toLowerCase() === trimmedId)
    );
    const selectedStd =
      students.find((s) => s.id === selectedStudentId) || matchedById || null;

    const idMatches = Boolean(
      trimmedId &&
        selectedStd &&
        ((selectedStd.rollNo &&
          selectedStd.rollNo.trim().toLowerCase() === trimmedId) ||
          (selectedStd.id &&
            selectedStd.id.trim().toLowerCase() === trimmedId))
    );
    const nameMatches = Boolean(
      trimmedName &&
        selectedStd &&
        selectedStd.name?.trim().toLowerCase() === trimmedName
    );
    const courseExistsInSuperAdmin = Boolean(
      trimmedCourse &&
        courseOptions.some((t) => t.trim().toLowerCase() === trimmedCourse)
    );
    const studentHasCourse = Boolean(
      selectedStd &&
        trimmedCourse &&
        (selectedStd.enrolledCourses || []).some(
          (ec) => ec.title?.trim().toLowerCase() === trimmedCourse
        )
    );
    const courseMatches =
      selectedStd && (selectedStd.enrolledCourses || []).length > 0
        ? studentHasCourse
        : courseExistsInSuperAdmin;

    const allVerified =
      Boolean(selectedStd) && idMatches && nameMatches && courseMatches;
    const paymentStatus = selectedStd
      ? selectedStd.paymentStatus || (selectedStd.feePaid ? 'Paid to CHS' : 'Not Paid')
      : 'Not Paid';
    const isPaidToChs = Boolean(
      selectedStd && (selectedStd.paymentStatus === 'Paid to CHS' || selectedStd.feePaid === true)
    );

    return {
      hasStudents: students.length > 0,
      selectedStd,
      idMatches,
      nameMatches,
      courseMatches,
      allVerified,
      paymentStatus,
      isPaidToChs,
    };
  }, [certId, studentName, courseName, students, selectedStudentId, courseOptions]);

  const effectiveReceiverEmail =
    receiverEmail.trim() || verification.selectedStd?.email || '';

  useEffect(() => {
    if (!receiverEmail && verification.selectedStd?.email) {
      setReceiverEmail(verification.selectedStd.email);
    }
  }, [receiverEmail, verification.selectedStd]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImageReady(true);
    };
    img.src = '/certificate-template.jpg';

    if (document.fonts) {
      Promise.all([
        document.fonts.load('700 32px "Fredoka"'),
        document.fonts.load('400 32px "Patrick Hand"'),
        document.fonts.load('500 16px "Plus Jakarta Sans"'),
      ])
        .catch(() => {})
        .finally(() => setFontsReady(true));
    } else {
      setFontsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!imageReady || !fontsReady || !imgRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    const baseW = img.naturalWidth || 1024;
    const baseH = img.naturalHeight || 724;
    const targetW = Math.max(3508, baseW * 3.4);
    const scale = targetW / baseW;
    const W = Math.round(baseW * scale);
    const H = Math.round(baseH * scale);
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);

    // 1. Mask & draw Course Name (matches rounded display font)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.06, H * 0.245, W * 0.57, H * 0.145);

    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const courseFontSize = Math.round(W * 0.032);
    ctx.font = `700 ${courseFontSize}px "Fredoka", "Segoe UI", sans-serif`;
    const courseLines = wrapCenteredLines(
      ctx,
      courseName || 'Select Course',
      W * 0.52
    );
    const lineHeight = courseFontSize * 1.28;
    const startY = courseLines.length > 1 ? H * 0.295 : H * 0.315;
    courseLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, W * 0.345, startY + idx * lineHeight);
    });

    // 2. Mask & draw Student Name (matches hand-lettered print font)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.10, H * 0.45, W * 0.49, H * 0.068);

    ctx.fillStyle = '#111827';
    const nameFontSize = Math.round(W * 0.036);
    ctx.font = `400 ${nameFontSize}px "Patrick Hand", "Segoe UI", cursive`;
    ctx.fillText(studentName.trim() || 'Student Name', W * 0.345, H * 0.486);

    // 2b. Re-render static completion & signature caption text at full 300-DPI crispness
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.12, H * 0.52, W * 0.48, H * 0.068);
    ctx.fillStyle = '#1f2937';
    ctx.textAlign = 'center';
    const bodyFontSize = Math.round(W * 0.0155);
    ctx.font = `400 ${bodyFontSize}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(
      'Has successfully completed the live internship with Code: HiveS',
      W * 0.345,
      H * 0.54
    );
    ctx.fillText(
      'authorised and offered by CHS Technologies',
      W * 0.345,
      H * 0.566
    );

    // 3. Mask & draw From - To Date range (matches classic serif font)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.14, H * 0.605, W * 0.41, H * 0.045);

    ctx.fillStyle = '#1f2937';
    const dateFontSize = Math.round(W * 0.0155);
    ctx.font = `400 ${dateFontSize}px Georgia, "Times New Roman", serif`;
    ctx.fillText(
      `From : ${formatISOToDDMMYYYY(fromDate)} to ${formatISOToDDMMYYYY(toDate)}`,
      W * 0.345,
      H * 0.629
    );

    // 4. Mask & draw Certificate / Student ID (matches clean muted sans-serif)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.70, H * 0.865, W * 0.24, H * 0.043);

    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'right';
    const idFontSize = Math.round(W * 0.0155);
    ctx.font = `500 ${idFontSize}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(`ID : ${certId.trim() || 'STUDENT-ID'}`, W * 0.905, H * 0.891);
  }, [imageReady, fontsReady, studentName, courseName, certId, fromDate, toDate]);

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    const safeName = (studentName || 'student').replace(/[^a-z0-9]+/gi, '_');
    link.download = `CodeHiveS_Certificate_${safeName}.png`;
    link.href = canvasRef.current.toDataURL('image/png', 1.0);
    link.click();
  };

  const handlePrintPdf = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png', 1.0);
    const win = window.open('', '_blank', 'width=1100,height=800');
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Code:HiveS Certificate - ${studentName}</title>
          <style>
            @page { size: landscape; margin: 0; }
            body { margin: 0; display: flex; align-items: center; justify-content: center; background: #fff; }
            img { width: 100vw; height: 100vh; object-fit: contain; }
          </style>
        </head>
        <body>
          <img src="${dataUrl}" onload="window.print()" />
        </body>
      </html>
    `);
    win.document.close();
  };

  const handleCollectPayment = async (method) => {
    if (!verification.selectedStd) return;
    setCollectingPayment(true);
    setStatusMessage(null);
    try {
      const res = await collectStudentPayment(verification.selectedStd.id, method);
      if (res?.success) {
        setShowQrBox(false);
        setStatusMessage({
          type: 'success',
          text: `Payment collected via ${method}. Student is now Paid to CHS!`,
        });
        if (onRefresh) onRefresh();
      } else {
        setStatusMessage({ type: 'error', text: res?.message || 'Payment update failed.' });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Failed to record payment.' });
    } finally {
      setCollectingPayment(false);
    }
  };

  const handleSendEmail = async () => {
    if (!verification.selectedStd || !verification.allVerified || !verification.isPaidToChs) return;
    if (!canvasRef.current) return;
    setSendingEmail(true);
    setStatusMessage(null);
    try {
      const certificateDataUrl = canvasRef.current.toDataURL('image/jpeg', 0.98);
      const res = await sendCertificateViaEmail({
        studentId: verification.selectedStd.id,
        studentEmail: effectiveReceiverEmail,
        studentName: studentName.trim(),
        courseTitle: courseName,
        certificateCode: certId.trim(),
        fromDate: formatISOToDDMMYYYY(fromDate),
        toDate: formatISOToDDMMYYYY(toDate),
        certificateDataUrl,
      });
      if (res?.success) {
        setStatusMessage({
          type: 'success',
          text: res.message || `Certificate sent to ${verification.selectedStd.email}`,
        });
        if (onRefresh) onRefresh();
      } else {
        setStatusMessage({
          type: 'error',
          text: res?.message || 'Could not send certificate email.',
        });
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Failed to send certificate email.' });
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 my-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-red-600" />
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Super Admin Certificate Studio
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Verified against Super Admin students &amp; courses before downloading or printing.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Controls */}
          <div className="lg:col-span-4 space-y-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Select Student (Super Admin)
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => handleSelectStudent(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="">
                  {students.length > 0
                    ? '-- Select Student Record --'
                    : 'No students added in Super Admin yet'}
                </option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.rollNo || s.id} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Student Name (letters, . and space only)
                </label>
                <span className="text-[10px] text-slate-400">
                  {studentName.length}/25
                </span>
              </div>
              <input
                type="text"
                maxLength={25}
                value={studentName}
                onChange={(e) =>
                  setStudentName(sanitizeStudentName(e.target.value))
                }
                placeholder="e.g. S. Chandrahasini"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Course Name (Super Admin Courses)
              </label>
              <select
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                {courseOptions.length === 0 ? (
                  <option value="">No courses created in Super Admin</option>
                ) : (
                  courseOptions.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Student ID / Roll No
              </label>
              <input
                type="text"
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="Matches Student ID in Super Admin"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Receiver Email (Student Registered Email)
              </label>
              <input
                type="email"
                value={effectiveReceiverEmail}
                onChange={(e) => setReceiverEmail(e.target.value)}
                placeholder="Auto-filled from selected student"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Verification Box */}
            <div
              className={`p-3 rounded-xl border text-[11px] space-y-1 ${
                verification.allVerified
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {verification.allVerified ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
                <span>
                  {verification.allVerified
                    ? 'Matched with Super Admin Student Record'
                    : verification.hasStudents
                    ? 'Verify against Super Admin Student Record'
                    : 'No students added in Super Admin yet'}
                </span>
              </div>
              <div className="pl-5 space-y-0.5">
                <div>
                  {verification.idMatches ? '✓' : '✗'} Student ID matches
                </div>
                <div>
                  {verification.nameMatches ? '✓' : '✗'} Student Name matches
                </div>
                <div>
                  {verification.courseMatches ? '✓' : '✗'} Course Name matches
                </div>
              </div>
            </div>

            {/* Payment Gate: Block if Not Paid & offer Cash / QR Collection */}
            {verification.selectedStd && !verification.isPaidToChs && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-900 space-y-2">
                <div className="font-bold">
                  Not Paid ({verification.paymentStatus}) — Certificate cannot be issued until payment is collected.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={collectingPayment}
                    onClick={() => handleCollectPayment('Cash')}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    Collect Cash
                  </button>
                  <button
                    type="button"
                    disabled={collectingPayment}
                    onClick={() => setShowQrBox((v) => !v)}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    QR Code
                  </button>
                </div>
                {showQrBox && (
                  <div className="bg-white rounded-lg p-2.5 border border-rose-200 text-center space-y-2">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                        `upi://pay?pa=chstechnologiesinfo@okaxis&pn=CHS%20Technologies&tn=${certId || verification.selectedStd.id}`
                      )}`}
                      alt="CHS Payment QR Code"
                      className="mx-auto rounded border border-slate-200"
                    />
                    <button
                      type="button"
                      disabled={collectingPayment}
                      onClick={() => handleCollectPayment('QR Code')}
                      className="w-full px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Confirm QR Payment Received
                    </button>
                  </div>
                )}
              </div>
            )}

            {statusMessage && (
              <div
                className={`p-2.5 rounded-xl text-[11px] font-bold border ${
                  statusMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSendEmail}
                disabled={!verification.allVerified || !verification.isPaidToChs || sendingEmail}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-xs shadow-sm cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                {sendingEmail ? 'Sending Email...' : 'Send Certificate via Mail'}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!verification.allVerified || !verification.isPaidToChs}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-xs shadow-sm cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Certificate (PNG)
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                disabled={!verification.allVerified || !verification.isPaidToChs}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print / Save as PDF
              </button>
            </div>
          </div>

          {/* Live Canvas Preview */}
          <div className="lg:col-span-8 bg-slate-100 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="w-full h-auto rounded-lg shadow-md bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
