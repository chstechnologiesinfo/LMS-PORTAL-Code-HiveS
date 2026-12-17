import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Building2, 
  ShieldCheck, 
  Send, 
  CheckCircle, 
  Clock, 
  MessageSquare,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { submitContactQuery, getContactQueries } from '../utils/api';

export default function ContactUsTab({ student }) {
  const [category, setCategory] = useState('Internship Capstone');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [queries, setQueries] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (student?.id) {
      loadQueries();
    }
  }, [student?.id]);

  const loadQueries = async () => {
    try {
      const res = await getContactQueries(student.id);
      if (Array.isArray(res)) {
        setQueries(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject || !message) {
      alert('Please fill out subject and message');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitContactQuery({
        studentId: student.id,
        studentName: student.name,
        studentEmail: student.email,
        collegeName: student.collegeName,
        category,
        subject,
        message
      });

      if (res?.success) {
        setSubject('');
        setMessage('');
        setToastMessage('Query submitted successfully! The academic support coordinator will respond within 24 hours.');
        loadQueries();
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to send query');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 transition-all duration-300">
          <Sparkles className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800">
            Student Helpdesk & Academic Support
          </span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Contact Us & Grievance Cell</h1>
        <p className="text-xs text-slate-500 mt-1">
          Reach out directly to your designated College Admin and institutional support desk for academic and technical assistance.
        </p>
      </div>

      {/* College Admin Contact Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">
                Designated College Admin
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">{student?.collegeName}</h3>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 self-start md:self-auto">
            Institutional Coordination Desk
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 text-xs text-slate-600">
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> College Code
            </span>
            <p className="font-mono font-bold text-slate-900">{student?.collegeCode || 'COL-001'}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-emerald-600" /> Admin Email
            </span>
            <p className="font-mono font-bold text-slate-900 truncate">
              admin@{(student?.collegeName || 'college').toLowerCase().replace(/[\s.]+/g, '')}.edu
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-600" /> Phone Contact
            </span>
            <p className="font-mono font-bold text-slate-900">
              {student?.adminContact || '+91 98231 11223'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Campus Office
            </span>
            <p className="font-medium text-slate-900 truncate">
              Block 4, Academic Dean Wing
            </p>
          </div>
        </div>
      </div>

      {/* Query Submission Form & Query History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">Submit an Academic or Platform Query</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Issue Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
              >
                <option value="Internship Capstone">Internship Capstone & Code Review</option>
                <option value="Certificate Issue">Certificate Verification & Mail Delivery</option>
                <option value="Course Curriculum">Course Videos, Labs & Learning Modules</option>
                <option value="Attendance Correction">Attendance / Login Streak Discrepancy</option>
                <option value="General Query">Other Administrative Inquiries</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your query..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Message Details</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please describe your question or issue in detail..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Transmitting Query...' : 'Submit Query to Coordinator'}
            </button>
          </form>
        </div>

        {/* Query History (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              Submitted Inquiries
            </h3>
            <span className="text-xs font-mono font-bold text-slate-500">{queries.length} Logged</span>
          </div>

          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {queries.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">
                No past inquiries logged yet.
              </p>
            ) : (
              queries.map(q => (
                <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                      {q.category}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      q.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {q.status}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-900">{q.subject}</p>
                  <p className="text-[11px] text-slate-600">{q.message}</p>

                  {q.response && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                      <strong>Coordinator Reply:</strong> {q.response}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
