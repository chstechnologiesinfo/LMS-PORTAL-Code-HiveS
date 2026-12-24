import React, { useState } from 'react';
import { 
  Award, 
  Download, 
  CheckCircle, 
  Clock, 
  ExternalLink, 
  QrCode, 
  ShieldCheck, 
  Building2, 
  Sparkles, 
  Printer, 
  X,
  FileCheck2,
  AlertCircle
} from 'lucide-react';
import { requestCertificate } from '../utils/api';

export default function MyCertificateTab({ student, enrolledCourses, certificates, onRequestSuccess }) {
  const [activeCertModal, setActiveCertModal] = useState(null);
  const [requestingCourseId, setRequestingCourseId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const courses = enrolledCourses || [];
  const certList = certificates || [];

  const handleRequestCertificate = async (courseId) => {
    setRequestingCourseId(courseId);
    try {
      const res = await requestCertificate(student.id, courseId);
      if (res?.success) {
        setToastMessage('🎉 Certificate request submitted! Your College Admin has been notified for verification.');
        if (onRequestSuccess) onRequestSuccess();
        setTimeout(() => setToastMessage(null), 4500);
      } else {
        alert(res?.message || 'Unable to request certificate');
      }
    } catch (err) {
      console.error(err);
      alert('Error requesting certificate');
    } finally {
      setRequestingCourseId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 transition-all duration-300">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Verifiable Digital Credentials
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Certificates & Completed Courses</h1>
          <p className="text-xs text-slate-500 mt-1">
            Official accredited internship and course completion certifications issued by Super Admin and endorsed by {student?.collegeName}.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-emerald-50 px-4 py-2.5 rounded-xl border border-emerald-200">
          <Award className="w-5 h-5 text-emerald-600" />
          <div>
            <p className="text-[11px] uppercase font-bold text-emerald-800">Issued Certificates</p>
            <p className="text-sm font-black text-emerald-950">
              {certList.filter(c => c.status === 'Approved').length} Verified
            </p>
          </div>
        </div>
      </div>

      {/* Courses & Certification Status Cards */}
      <div className="space-y-4">
        {courses.map(course => {
          const certRecord = certList.find(c => c.courseId === (course.courseId || course.id));
          const isComplete = course.progress >= 100;
          const isApproved = certRecord?.status === 'Approved';
          const isEscalated = certRecord?.status === 'Escalated to Super Admin';
          const isPendingAdmin = certRecord?.status === 'Pending with Admin';
          const canRequest = isComplete && !certRecord;

          return (
            <div 
              key={course.courseId || course.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5 transition-all hover:border-blue-200"
            >
              <div className="space-y-2 max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-100">
                    {course.code || 'COURSE'}
                  </span>

                  {isApproved ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      Approved & Issued by Super Admin
                    </span>
                  ) : isEscalated ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                      <Clock className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                      Step 2 of 2: Escalated to Super Admin for Issuance
                    </span>
                  ) : isPendingAdmin ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      Step 1 of 2: Under Review by College Admin
                    </span>
                  ) : isComplete ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      Eligible to Request Official Certificate
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-medium">
                      In Progress ({course.progress}%)
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900">{course.title}</h3>
                <p className="text-xs text-slate-500">
                  Institution: <strong>{student?.collegeName}</strong> • Completed Modules: {course.modulesCompleted?.length || 0}/{course.totalModules || 6}
                </p>

                {certRecord?.certificateId && (
                  <p className="text-xs font-mono text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 inline-block">
                    Credential ID: <strong>{certRecord.certificateId}</strong>
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="shrink-0 flex items-center gap-3">
                {isApproved && (
                  <button
                    onClick={() => setActiveCertModal({ ...certRecord, courseTitle: course.title, studentName: student.name, collegeName: student.collegeName, studentRollNo: student.rollNo })}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-amber-300" />
                    View & Download Certificate
                  </button>
                )}

                {canRequest && (
                  <button
                    disabled={requestingCourseId === (course.courseId || course.id)}
                    onClick={() => handleRequestCertificate(course.courseId || course.id)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    {requestingCourseId === (course.courseId || course.id) ? 'Submitting...' : 'Request Certificate'}
                  </button>
                )}

                {!isComplete && (
                  <span className="text-xs text-slate-400 italic">
                    Complete all modules to unlock certificate
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Official Verifiable Certificate Modal / Print View */}
      {activeCertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto transition-all">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-8 shadow-2xl border-4 border-amber-200/80 relative my-8">
            <button
              onClick={() => setActiveCertModal(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center no-print transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Print Header Controls (Hidden when printing) */}
            <div className="no-print flex items-center justify-between pb-6 border-b border-slate-200 mb-6">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Verified Credential • {activeCertModal.certificateId}
                </span>
              </div>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                Download Certificate (PDF / Print)
              </button>
            </div>

            {/* Parchment Certificate Canvas */}
            <div className="border-8 border-double border-amber-600/60 p-8 sm:p-12 text-center rounded-2xl bg-gradient-to-b from-amber-50/40 via-white to-amber-50/30 relative overflow-hidden font-serif">
              {/* Watermark Logo */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                <Award className="w-96 h-96 text-amber-800" />
              </div>

              {/* Certificate Header */}
              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-500 flex items-center justify-center text-white shadow-md">
                    <Award className="w-7 h-7" />
                  </div>
                  <div className="text-left font-sans">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">CHS Technologies Skill Directorate</h2>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">National Accreditation & Internship Board</p>
                  </div>
                </div>

                <div className="pt-4">
                  <span className="text-xs tracking-widest uppercase font-bold text-amber-800 font-sans">Certificate of Industrial Internship & Excellence</span>
                  <h3 className="text-3xl sm:text-4xl font-black text-slate-900 mt-2 font-sans tracking-tight">
                    CERTIFICATE OF COMPLETION
                  </h3>
                </div>
              </div>

              {/* Certificate Body */}
              <p className="text-xs italic text-slate-500 font-sans mb-3">This is officially presented to</p>
              <h1 className="text-2xl sm:text-3xl font-black text-blue-900 uppercase tracking-wide font-sans mb-1 border-b-2 border-amber-400 inline-block pb-1">
                {activeCertModal.studentName}
              </h1>
              <p className="text-xs font-mono text-slate-600 font-sans mt-2">
                Roll No: <strong>{activeCertModal.studentRollNo}</strong> • Institution: <strong>{activeCertModal.collegeName}</strong>
              </p>

              <div className="max-w-xl mx-auto my-6 text-xs text-slate-700 leading-relaxed font-sans">
                for successfully fulfilling all rigorous industry standards, capstone architecture defense, and completing 100% course requirements in:
                <div className="my-3 text-base font-bold text-slate-900 font-sans bg-amber-100/60 py-2 px-4 rounded-xl border border-amber-200">
                  {activeCertModal.courseTitle}
                </div>
                with outstanding grade <strong>{activeCertModal.grade || 'A+ (Distinction)'}</strong> issued under the authority of the Super Admin Directorate.
              </div>

              {/* Signatures & QR Section */}
              <div className="grid grid-cols-3 gap-6 pt-8 border-t border-amber-200/80 items-end font-sans">
                <div className="text-center space-y-1">
                  <div className="font-serif italic text-lg text-slate-700 h-8 flex items-center justify-center font-bold">
                    V. Rathore
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <p className="text-xs font-bold text-slate-900">Dr. Vikramaditya Rathore</p>
                    <p className="text-[10px] text-slate-500">Chief Super Admin & Academic Director</p>
                  </div>
                </div>

                {/* QR Code Verification */}
                <div className="text-center flex flex-col items-center justify-center space-y-1">
                  <div className="w-16 h-16 bg-white p-1 rounded-lg border border-slate-300 shadow-sm flex items-center justify-center">
                    <QrCode className="w-14 h-14 text-slate-800" />
                  </div>
                  <p className="text-[9px] font-mono text-slate-500">
                    ID: {activeCertModal.certificateId}
                  </p>
                  <span className="text-[9px] text-emerald-600 font-bold uppercase">Online Verifiable</span>
                </div>

                <div className="text-center space-y-1">
                  <div className="font-serif italic text-lg text-slate-700 h-8 flex items-center justify-center font-bold">
                    {activeCertModal.instructor?.split(' ')[0] || 'A. Verma'}
                  </div>
                  <div className="border-t border-slate-400 pt-1">
                    <p className="text-xs font-bold text-slate-900">{activeCertModal.instructor || 'Lead Technical Instructor'}</p>
                    <p className="text-[10px] text-slate-500">Industry Program Lead</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
