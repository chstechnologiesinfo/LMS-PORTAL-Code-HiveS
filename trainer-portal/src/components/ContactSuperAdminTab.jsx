import React, { useState } from 'react';
import { MessageSquareMore, Send, CheckCircle2, Clock } from 'lucide-react';
import { sendTrainerMessage } from '../utils/api';

export default function ContactSuperAdminTab({ trainer, messages = [], onRefresh }) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Schedule & Timings');
  const [priority, setPriority] = useState('Normal');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await sendTrainerMessage(trainer.id, {
        subject: subject.trim(),
        category,
        priority,
        message: message.trim()
      });

      if (res?.success) {
        setSubject('');
        setMessage('');
        setFeedback({ type: 'success', text: 'Message sent to Super Admin successfully.' });
        await onRefresh?.();
      } else {
        setFeedback({ type: 'error', text: res?.message || 'Failed to send message.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: 'Network error while sending message.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Send Message Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center">
            <MessageSquareMore className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Contact Super Admin</h1>
            <p className="text-xs text-slate-500">Send requests, schedule updates, or support queries directly to Super Admin</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Request to update batch timings or course materials"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="Schedule & Timings">Schedule &amp; Timings</option>
              <option value="Recorded Videos">Recorded Videos</option>
              <option value="Student Batch Support">Student Batch Support</option>
              <option value="General Support">General Support</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Message *</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message for Super Admin..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {feedback && (
            <div
              className={`sm:col-span-2 px-4 py-2.5 rounded-xl text-xs font-semibold border ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send to Super Admin'}
            </button>
          </div>
        </form>
      </div>

      {/* Message History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Your Messages ({messages.length})</h2>

        {messages.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-xl border border-slate-200/70">
            <p className="text-sm font-semibold text-slate-600">No messages sent yet</p>
            <p className="text-xs text-slate-400 mt-0.5">Any message you send to Super Admin will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-sm">{msg.subject}</h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      msg.reply
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {msg.reply ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                    {msg.reply ? 'Replied' : msg.status || 'Pending'}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{msg.message}</p>
                {msg.reply && (
                  <div className="mt-2 p-3 rounded-lg bg-white border border-emerald-200 text-xs">
                    <span className="font-bold text-emerald-700 block mb-0.5">Super Admin Reply:</span>
                    <p className="text-slate-700">{msg.reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
