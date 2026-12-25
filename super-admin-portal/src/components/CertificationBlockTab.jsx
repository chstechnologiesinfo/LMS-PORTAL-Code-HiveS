import React, { useState } from 'react';
import { 
  Award, 
  Mail, 
  CheckCircle, 
  Clock, 
  Send, 
  ShieldCheck, 
  Sparkles, 
  Building2, 
  GraduationCap, 
  X,
  FileCheck,
  Check,
  AlertCircle
} from 'lucide-react';
import { issueCertificate } from '../utils/api';
import CertificateStudioModal from './CertificateStudioModal';

export default function CertificationBlockTab({ certifications, students = [], courses = [], onRefresh }) {
  const [activeModalCert, setActiveModalCert] = useState(null);
  const [studioCert, setStudioCert] = useState(null);
  const [remarks, setRemarks] = useState('Authorized and verified by Super Admin Directorate. Digital credential published & sent to email.');
  const [submitting, setSubmitting] = useState(false);
  const [emailPreviewCert, setEmailPreviewCert] = useState(null);
  const [filter, setFilter] = useState('Escalated to Super Admin');
  const [toastMessage, setToastMessage] = useState(null);

  const certList = certifications || [];

  const filteredCerts = certList.filter(c => {
    if (filter === 'All') return true;
    return c.status === filter;
  });

  const handleOpenIssue = (cert) => {
    setActiveModalCert(cert);
    setRemarks(`Authorized by Dr. Vikramaditya Rathore. Student ${cert.studentName} has successfully satisfied all academic and practical requirements with grade ${cert.grade || 'A+'}.`);
  };

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    if (!activeModalCert) return;

    setSubmitting(true);
    try {
      const res = await issueCertificate(activeModalCert.id, remarks);
      if (res?.success) {
        const issuedCert = res.certificate;
        setActiveModalCert(null);
        setEmailPreviewCert(issuedCert);
        setToastMessage(`Certificate officially issued and dispatched via email to ${issuedCert.studentEmail}!`);
        if (onRefresh) onRefresh();
        setTimeout(() => setToastMessage(null), 5000);
      } else {
        alert(res?.message || 'Error issuing certificate');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to issue certificate');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Certification Block & Email Dispatch</h1>
        </div>

        {/* Filter Pills & Studio */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStudioCert({})}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            Generate Custom Certificate
          </button>
          {['Escalated to Super Admin', 'Approved', 'All'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                filter === f
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60'
              }`}
            >
              {f === 'Escalated to Super Admin' ? '⚡ Needs Action' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Workflow Explainer */}
      <div className="bg-gradient-to-r from-purple-50 via-fuchsia-50 to-emerald-50 dark:from-purple-950/40 dark:via-fuchsia-950/30 dark:to-emerald-950/40 border border-purple-100 dark:border-purple-800/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-purple-900 dark:text-purple-200">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            1
          </div>
          <span>Student completes 100% course & requests certification</span>
        </div>
        <span className="text-slate-400 dark:text-slate-500 font-bold hidden sm:inline">→</span>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            2
          </div>
          <span>College Admin verifies coursework & escalates to Super Admin</span>
        </div>
        <span className="text-slate-400 dark:text-slate-500 font-bold hidden sm:inline">→</span>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
            3
          </div>
          <span className="font-bold">Super Admin authorizes and dispatches certificate via Email</span>
        </div>
      </div>

      {/* Certifications List */}
      <div className="space-y-4">
        {filteredCerts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 dark:text-slate-500">
            <CheckCircle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-semibold">No certification requests in this status.</p>
          </div>
        ) : (
          filteredCerts.map(cert => {
            const isEscalated = cert.status === 'Escalated to Super Admin';
            const isApproved = cert.status === 'Approved';

            return (
              <div 
                key={cert.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 transition-all hover:border-purple-300 dark:hover:border-purple-600"
              >
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
                      {cert.courseCode}
                    </span>

                    {isEscalated ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 animate-pulse">
                        <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        Awaiting Super Admin Authorization & Email
                      </span>
                    ) : isApproved ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Officially Issued & Mailed
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">{cert.status}</span>
                    )}

                    <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                      Escalated: {cert.escalatedDate || cert.requestedDate}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {cert.studentName} <span className="font-mono text-xs text-slate-500 dark:text-slate-400">({cert.studentRollNo})</span>
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    College: <strong>{cert.collegeName}</strong> • Course: <strong>{cert.courseTitle}</strong>
                  </p>

                  {cert.adminRemarks && (
                    <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-200">
                      <strong>College Admin Endorsement:</strong> {cert.adminRemarks}
                    </div>
                  )}

                  {cert.certificateId && (
                    <p className="text-xs font-mono text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2.5 py-1 rounded-md border border-purple-200 dark:border-purple-800/60 inline-block font-bold">
                      Credential ID: {cert.certificateId}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="shrink-0 flex items-center gap-3">
                  {isEscalated && (
                    <button
                      onClick={() => handleOpenIssue(cert)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
                    >
                      <Mail className="w-4 h-4 text-amber-300" />
                      Issue Certificate via Mail
                    </button>
                  )}

                  {isApproved && (
                    <>
                      <button
                        type="button"
                        onClick={() => setStudioCert(cert)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Certificate Studio
                      </button>
                      <button
                        onClick={() => setEmailPreviewCert(cert)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                        View Sent Email
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ISSUE CERTIFICATE MODAL */}
      {activeModalCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Authorize & Issue Certificate</h3>
              </div>
              <button 
                onClick={() => setActiveModalCert(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleIssueSubmit} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-800/50 text-xs space-y-1 text-slate-800 dark:text-slate-200">
                <p><strong>Student:</strong> {activeModalCert.studentName} ({activeModalCert.studentRollNo})</p>
                <p><strong>Email:</strong> {activeModalCert.studentEmail}</p>
                <p><strong>College:</strong> {activeModalCert.collegeName}</p>
                <p><strong>Course:</strong> {activeModalCert.courseTitle}</p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Super Admin Authorization Remarks
                </label>
                <textarea
                  rows={3}
                  required
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>
                  Confirming will generate an official unique Certificate ID and trigger an automated email dispatch with download credentials to <strong>{activeModalCert.studentEmail}</strong>.
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveModalCert(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white font-bold text-xs shadow-md shadow-purple-600/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Generating & Mailing...' : 'Authorize & Dispatch Certificate via Mail'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DISPATCHED EMAIL PREVIEW MODAL */}
      {emailPreviewCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Official Dispatched Email Preview</h3>
              </div>
              <button 
                onClick={() => setEmailPreviewCert(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Email Shell */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden font-sans text-xs">
              <div className="bg-slate-50 dark:bg-slate-800/80 p-3 border-b border-slate-200 dark:border-slate-700 space-y-1 text-slate-700 dark:text-slate-300">
                <p><strong>From:</strong> CHS Technologies Directorate &lt;directorate@chstech.org&gt;</p>
                <p><strong>To:</strong> {emailPreviewCert.studentName} &lt;{emailPreviewCert.studentEmail}&gt;</p>
                <p><strong>Subject:</strong> 🎓 Congratulations! Your Official Industrial Internship Certificate is Issued: {emailPreviewCert.certificateId}</p>
              </div>

              <div className="p-5 space-y-3 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 leading-relaxed">
                <p>Dear <strong>{emailPreviewCert.studentName}</strong>,</p>
                <p>
                  We are pleased to inform you that your completion of <strong>{emailPreviewCert.courseTitle}</strong> has been officially approved and verified by both your College Admin (<strong>{emailPreviewCert.collegeName}</strong>) and the Super Admin Directorate.
                </p>

                <div className="p-3 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 rounded-lg text-center space-y-1">
                  <p className="text-[10px] font-bold text-purple-700 dark:text-purple-300 uppercase tracking-widest">OFFICIAL CREDENTIAL ID</p>
                  <p className="text-base font-black font-mono text-purple-950 dark:text-purple-200">{emailPreviewCert.certificateId}</p>
                  <p className="text-[11px] text-purple-800 dark:text-purple-300">Status: Verified & Live in Student Portal</p>
                </div>

                <p>
                  You can now log in to the <strong>CHS Technologies Student Portal (Port 5173)</strong> under the <strong>My Certificate</strong> tab to view and download your full high-resolution digital certificate with verification QR code.
                </p>

                <p className="pt-2 text-slate-500 dark:text-slate-400 text-[11px]">
                  Warm regards,<br />
                  <strong>Dr. Vikramaditya Rathore</strong><br />
                  Chief Academic Director, CHS Technologies Skill Directorate
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setEmailPreviewCert(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white cursor-pointer"
              >
                Close Email Preview
              </button>
            </div>
          </div>
        </div>
      )}
      {studioCert !== null && (
        <CertificateStudioModal
          initialData={studioCert}
          students={students}
          courses={courses}
          onRefresh={onRefresh}
          onClose={() => setStudioCert(null)}
        />
      )}
    </div>
  );
}
