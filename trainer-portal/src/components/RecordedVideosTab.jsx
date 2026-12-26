import React, { useState } from 'react';
import { Video, PlusCircle, Trash2, ExternalLink, Calendar, Clock } from 'lucide-react';
import { addTrainerVideo, deleteTrainerVideo } from '../utils/api';

export default function RecordedVideosTab({ trainer, assignedCourses = [], videos = [], onRefresh }) {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState('60 mins');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !videoUrl.trim()) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const selectedCourse = assignedCourses.find(c => c.id === courseId);
      const res = await addTrainerVideo(trainer.id, {
        title: title.trim(),
        courseId: courseId || null,
        courseTitle: selectedCourse?.title || trainer?.domain || 'Live Session Recording',
        videoUrl: videoUrl.trim(),
        date,
        duration: duration.trim() || '60 mins',
        description: description.trim()
      });

      if (res?.success) {
        setTitle('');
        setCourseId('');
        setVideoUrl('');
        setDescription('');
        setFeedback({ type: 'success', text: 'Live recorded video saved to database successfully.' });
        await onRefresh?.();
      } else {
        setFeedback({ type: 'error', text: res?.message || 'Failed to save video.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: 'Network error while saving video.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (videoId) => {
    setDeletingId(videoId);
    try {
      const res = await deleteTrainerVideo(videoId);
      if (res?.success) {
        await onRefresh?.();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Insert Live Recorded Video Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Insert Live Recorded Video</h1>
            <p className="text-xs text-slate-500">Save recorded session links directly into the CHS database</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Session / Video Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Module 4 — React Hooks & State Management Live Class"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Recorded Video URL (YouTube / Drive / MP4) *</label>
            <input
              type="url"
              required
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Course / Batch</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">{trainer?.domain || 'General Live Class'}</option>
              {assignedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Session Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Duration</label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="60 mins"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Topics Covered / Notes</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of topics covered in this recording..."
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
              <Video className="w-4 h-4" />
              {submitting ? 'Saving to Database...' : 'Save Recorded Video'}
            </button>
          </div>
        </form>
      </div>

      {/* Saved Recorded Videos List */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Saved Live Recorded Videos ({videos.length})</h2>
        </div>

        {videos.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-200/70">
            <Video className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">No recorded videos added yet</p>
            <p className="text-xs text-slate-400 mt-0.5">Use the form above to store your first live class recording.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {videos.map((vid) => (
              <div
                key={vid.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                      {vid.courseTitle || 'Recording'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="w-3 h-3" /> {vid.date}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" /> {vid.duration}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">{vid.title}</h3>
                  {vid.description && <p className="text-xs text-slate-600">{vid.description}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={vid.videoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Watch
                  </a>
                  <button
                    type="button"
                    disabled={deletingId === vid.id}
                    onClick={() => handleDelete(vid.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
