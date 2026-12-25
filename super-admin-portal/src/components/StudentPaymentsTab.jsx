import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Building2, Banknote, QrCode } from 'lucide-react';
import { collectStudentPayment } from '../utils/api';

function getStudentPaymentStatus(student) {
  if (student?.paymentStatus) return student.paymentStatus;
  return student?.feePaid ? 'Paid to CHS' : 'Not Paid';
}

export default function StudentPaymentsTab({ students = [], onRefresh }) {
  const [activeFilter, setActiveFilter] = useState('Paid to CHS');
  const [collectingId, setCollectingId] = useState(null);
  const [qrStudent, setQrStudent] = useState(null);
  const [toast, setToast] = useState('');

  const grouped = useMemo(() => {
    const paidToChs = [];
    const notPaid = [];
    const collectedByCollege = [];
    students.forEach((s) => {
      const status = getStudentPaymentStatus(s);
      if (status === 'Paid to CHS') paidToChs.push(s);
      else if (status === 'Collected by College') collectedByCollege.push(s);
      else notPaid.push(s);
    });
    return { paidToChs, notPaid, collectedByCollege };
  }, [students]);

  const currentList =
    activeFilter === 'Paid to CHS'
      ? grouped.paidToChs
      : activeFilter === 'Collected by College'
      ? grouped.collectedByCollege
      : grouped.notPaid;

  const handleCollect = async (studentId, method) => {
    setCollectingId(studentId);
    try {
      const res = await collectStudentPayment(studentId, method);
      if (res?.success) {
        setQrStudent(null);
        setToast(`Payment collected via ${method} and marked Paid to CHS.`);
        setTimeout(() => setToast(''), 3500);
        if (onRefresh) onRefresh();
      } else {
        alert(res?.message || 'Failed to update payment status');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating payment status');
    } finally {
      setCollectingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl text-xs font-bold">
          {toast}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Student Fee Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track students by payment status: Paid to CHS, Not Paid, or Collected by College.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Paid to CHS', count: grouped.paidToChs.length, icon: CheckCircle2 },
            { label: 'Not Paid', count: grouped.notPaid.length, icon: AlertCircle },
            { label: 'Collected by College', count: grouped.collectedByCollege.length, icon: Building2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeFilter === tab.label;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveFilter(tab.label)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-red-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-black/10 text-[10px]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Student ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Collect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {currentList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    No students in &ldquo;{activeFilter}&rdquo;.
                  </td>
                </tr>
              ) : (
                currentList.map((s) => {
                  const status = getStudentPaymentStatus(s);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        {s.rollNo || s.id}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{s.name}</td>
                      <td className="px-4 py-3 text-slate-500">{s.email}</td>
                      <td className="px-4 py-3">{s.collegeName || 'N/A'}</td>
                      <td className="px-4 py-3">
                        {s.enrolledCourses?.[0]?.title || 'Not Enrolled'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            status === 'Paid to CHS'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : status === 'Collected by College'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {status !== 'Paid to CHS' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={collectingId === s.id}
                              onClick={() => handleCollect(s.id, 'Cash')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              Cash
                            </button>
                            <button
                              type="button"
                              disabled={collectingId === s.id}
                              onClick={() => setQrStudent(s)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              QR Code
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-semibold">
                            {s.paymentMethod ? `Via ${s.paymentMethod}` : 'Settled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {qrStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Scan QR to Pay CHS
            </h3>
            <p className="text-xs text-slate-500">
              Student: <strong>{qrStudent.name}</strong> ({qrStudent.rollNo || qrStudent.id})
            </p>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                `upi://pay?pa=chstechnologiesinfo@okaxis&pn=CHS%20Technologies&tn=${qrStudent.rollNo || qrStudent.id}`
              )}`}
              alt="CHS Payment QR Code"
              className="mx-auto rounded-xl border border-slate-200 p-2 bg-white"
            />
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQrStudent(null)}
                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={collectingId === qrStudent.id}
                onClick={() => handleCollect(qrStudent.id, 'QR Code')}
                className="flex-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
