import React, { useState, useRef } from 'react';
import { Video, PlusCircle, Trash2, ExternalLink, Calendar, Clock, Upload, X, Play } from 'lucide-react';
import { addTrainerVideo, deleteTrainerVideo, requestTrainerVideoUploadUrl, uploadFileToPresignedUrl } from '../utils/api';

const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200 MB

function formatVideoDuration(seconds) {
  const total = Math.round(Number(seconds) || 0);
  if (total <= 0) return '60 mins';
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return mins > 0 ? `${hrs} hr ${mins} mins` : `${hrs} hr`;
  }
  if (mins > 0) {
    return secs > 0 ? `${mins} mins ${secs} secs` : `${mins} mins`;
  }
  return `${secs} secs`;
}

export default function RecordedVideosTab({ trainer, assignedCourses = [], videos = [], onRefresh }) {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState(null); // { name, size, dataUrl }
  const [isDragging, setIsDragging] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState('60 mins');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [previewVideo, setPreviewVideo] = useState(null);
  const fileInputRef = useRef(null);

  const handleFilePicked = (file) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setFeedback({ type: 'error', text: 'Please drop or select a valid video file (MP4, WebM, MOV, etc.).' });
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setFeedback({ type: 'error', text: 'Video file must be under 200 MB. For larger recordings, paste a YouTube / Google Drive URL.' });
      return;
    }
    setFeedback(null);
    setVideoFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    // Automatically read video duration from file metadata
    const objectUrl = URL.createObjectURL(file);
    const probeVideo = document.createElement('video');
    probeVideo.preload = 'metadata';
    probeVideo.onloadedmetadata = () => {
      if (Number.isFinite(probeVideo.duration) && probeVideo.duration > 0) {
        setDuration(formatVideoDuration(probeVideo.duration));
      }
      URL.revokeObjectURL(objectUrl);
    };
    probeVideo.onerror = () => {
      URL.revokeObjectURL(objectUrl);
    };
    probeVideo.src = objectUrl;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    handleFilePicked(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (!videoUrl.trim() && !videoFile) {
      setFeedback({ type: 'error', text: 'Please enter a Recorded Video URL or drop a video file.' });
      return;
    }
    setSubmitting(true);
    setUploadProgress(0);
    setFeedback(null);

    try {
      const selectedCourse = assignedCourses.find(c => c.id === courseId) || assignedCourses[0] || null;
      const selectedModule = (selectedCourse?.modules || []).find(m => String(m.id) === String(moduleId));
      const resolvedCourseTitle = selectedCourse?.title || trainer?.domain || 'Live Session Recording';
      const resolvedModuleTitle = selectedModule ? `Module ${selectedModule.id}: ${selectedModule.title}` : '';
      let res;

      if (videoFile) {
        const urlRes = await requestTrainerVideoUploadUrl(trainer.id, videoFile.name, videoFile.type);
        if (urlRes?.configured && urlRes.uploadUrl) {
          await uploadFileToPresignedUrl(urlRes.uploadUrl, videoFile, (pct) => {
            setUploadProgress(pct);
          });
          res = await addTrainerVideo(trainer.id, {
            title: title.trim(),
            courseId: selectedCourse?.id || null,
            courseTitle: resolvedCourseTitle,
            moduleId: moduleId || null,
            moduleTitle: resolvedModuleTitle,
            r2Key: urlRes.r2Key,
            videoUrl: urlRes.publicUrl || '',
            fileName: videoFile.name,
            date,
            duration: duration.trim() || '60 mins',
            description: description.trim()
          });
        } else {
          const fd = new FormData();
          fd.append('title', title.trim());
          if (selectedCourse?.id) fd.append('courseId', selectedCourse.id);
          fd.append('courseTitle', resolvedCourseTitle);
          if (moduleId) fd.append('moduleId', String(moduleId));
          if (resolvedModuleTitle) fd.append('moduleTitle', resolvedModuleTitle);
          fd.append('date', date);
          fd.append('duration', duration.trim() || '60 mins');
          fd.append('description', description.trim());
          fd.append('videoFile', videoFile);
          res = await addTrainerVideo(trainer.id, fd, (pct) => {
            setUploadProgress(pct);
          });
        }
      } else {
        res = await addTrainerVideo(trainer.id, {
          title: title.trim(),
          courseId: selectedCourse?.id || null,
          courseTitle: resolvedCourseTitle,
          moduleId: moduleId || null,
          moduleTitle: resolvedModuleTitle,
          videoUrl: videoUrl.trim(),
          date,
          duration: duration.trim() || '60 mins',
          description: description.trim()
        });
      }

      if (res?.success) {
        setTitle('');
        setCourseId('');
        setModuleId('');
        setVideoUrl('');
        setVideoFile(null);
        setDescription('');
        if (fileInputRef.current) fileInputRef.current.value = '';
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

  const isPlayableDirectVideo = (url) =>
    typeof url === 'string' &&
    (url.startsWith('data:video/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || url.includes('/uploads/videos/'));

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
            <p className="text-xs text-slate-500">Paste a video URL or drop a video file directly into the CHS database</p>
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
            <label className="block text-xs font-bold text-slate-700 mb-1">Recorded Video URL (YouTube / Drive / MP4)</label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://..."
              disabled={Boolean(videoFile)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-slate-50 disabled:text-slate-400"
            />
          </div>

          {/* Drag & Drop Video File Zone */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Or Drop Video File Here (Max 200 MB)</label>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !videoFile && fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-purple-500 bg-purple-50'
                  : videoFile
                  ? 'border-emerald-300 bg-emerald-50/50 cursor-default'
                  : 'border-slate-300 hover:border-purple-400 bg-slate-50/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => handleFilePicked(e.target.files?.[0])}
              />
              {videoFile ? (
                <div className="flex items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Video className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{videoFile.name}</p>
                      <p className="text-[11px] text-slate-500">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB • Ready to save to DB</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setVideoFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Remove video file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Upload className="w-7 h-7 text-purple-500 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Drop your recorded video file here, or click to browse</p>
                  <p className="text-[11px] text-slate-400">Supports MP4, WebM, MOV up to 200 MB</p>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Course / Batch</label>
            <select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setModuleId('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">{assignedCourses[0]?.title || trainer?.domain || 'General Live Class'}</option>
              {assignedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Course Module</label>
            <select
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">-- Select Module --</option>
              {((assignedCourses.find(c => c.id === courseId) || assignedCourses[0])?.modules || []).map((m) => (
                <option key={m.id} value={m.id}>
                  Module {m.id}: {m.title}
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

          {submitting && videoFile && (
            <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>{uploadProgress < 100 ? 'Uploading video file...' : 'Processing & saving to database...'}</span>
                <span className="font-mono text-purple-700">{uploadProgress}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-purple-600 rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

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
                    {vid.fileName && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                        {vid.fileName}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">{vid.title}</h3>
                  {vid.description && <p className="text-xs text-slate-600">{vid.description}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isPlayableDirectVideo(vid.videoUrl) ? (
                    <button
                      type="button"
                      onClick={() => setPreviewVideo(vid)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Play
                    </button>
                  ) : (
                    <a
                      href={vid.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Watch
                    </a>
                  )}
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

      {/* Inline Video Player Modal */}
      {previewVideo && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">{previewVideo.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <video
              src={previewVideo.videoUrl}
              controls
              autoPlay
              className="w-full rounded-xl bg-black max-h-[70vh]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
