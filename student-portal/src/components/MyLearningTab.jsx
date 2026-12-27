import React, { useState, useEffect, useCallback } from 'react';
import { 
  BookOpen, 
  Clock, 
  Compass, 
  Layers, 
  Sparkles, 
  Award, 
  CheckCircle2, 
  User,
  ArrowRight,
  Video,
  Play,
  X,
  Calendar
} from 'lucide-react';
import { markRecordedVideoComplete } from '../utils/api';

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (!ytMatch) return null;
  return `https://www.youtube.com/embed/${ytMatch[1]}?enablejsapi=1&rel=0&modestbranding=1`;
}

function getDriveEmbedUrl(url) {
  if (!url) return null;
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (!driveMatch) return null;
  return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
}

export default function MyLearningTab({ 
  student, 
  enrolledCourses, 
  onExploreMore, 
  onCompleteModule,
  onGoToCertificates 
}) {
  const courses = enrolledCourses || [];
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [activeVideo, setActiveVideo] = useState(null);
  const [localCompletedVideos, setLocalCompletedVideos] = useState([]);

  // Initialize selectedCourseId when courses arrive
  useEffect(() => {
    if (courses.length > 0 && !selectedCourseId) {
      setSelectedCourseId(courses[0]?.id || courses[0]?.courseId || null);
    }
  }, [courses, selectedCourseId]);

  // Active selected course
  const activeCourse = courses.find(c => (c.id === selectedCourseId || c.courseId === selectedCourseId)) || courses[0];
  const modules = activeCourse?.modules || [];
  const completedModuleIds = activeCourse?.modulesCompleted || [];
  const recordedVideos = activeCourse?.recordedVideos || [];
  const completedVideoIds = Array.from(new Set([...(activeCourse?.completedVideos || []), ...localCompletedVideos]));
  const isAllComplete = (activeCourse?.progress || 0) >= 100;

  const handleVideoCompleted = useCallback(async (video) => {
    if (!video?.id || !student?.id) return;
    setLocalCompletedVideos((prev) => (prev.includes(video.id) ? prev : [...prev, video.id]));
    try {
      const res = await markRecordedVideoComplete(student.id, video.id, activeCourse?.id || activeCourse?.courseId);
      if (res?.success) {
        setToastMessage(`Completed "${video.title}"!`);
        setTimeout(() => setToastMessage(null), 3500);
      }
    } catch (err) {
      console.error(err);
    }
  }, [student?.id, activeCourse?.id, activeCourse?.courseId]);

  // Listen for YouTube iframe player ended state (playerState === 0)
  useEffect(() => {
    if (!activeVideo) return;
    const ytUrl = getYouTubeEmbedUrl(activeVideo.videoUrl);
    if (!ytUrl) return;

    const handleMessage = (event) => {
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.event === 'infoDelivery' && parsed?.info?.playerState === 0) {
          handleVideoCompleted(activeVideo);
        }
      } catch {}
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [activeVideo, handleVideoCompleted]);

  const handleMarkModuleComplete = async (modId) => {
    if (!activeCourse || !student) return;
    setUpdating(true);
    try {
      const res = await onCompleteModule(student.id, activeCourse.id || activeCourse.courseId, modId);
      if (res?.success) {
        setToastMessage(`Module ${modId} marked as completed! Progress updated.`);
        setTimeout(() => setToastMessage(null), 3500);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  if (!activeCourse || courses.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm max-w-2xl mx-auto my-8">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4 border border-blue-100">
          <BookOpen className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">No Enrolled Courses Yet</h2>
        <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
          You haven't enrolled in any courses or internships yet. Browse our industry-recognized certification tracks and enroll today.
        </p>
        <button
          onClick={onExploreMore}
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-sm hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          Explore Courses
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 transition-all animate-bounce">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. MY COURSES SECTION CARDS                              */}
      {/* ======================================================== */}
      <div>
        <div className="mb-4">
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">My Courses</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((crs) => {
            const courseIdentifier = crs.id || crs.courseId;
            const isSelected = courseIdentifier === (activeCourse.id || activeCourse.courseId);
            const progress = crs.progress || 0;
            const completedCount = (crs.modulesCompleted || []).length;
            const totalModCount = (crs.modules || []).length || crs.totalModules || 5;

            return (
              <div
                key={courseIdentifier}
                onClick={() => setSelectedCourseId(courseIdentifier)}
                className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between group ${
                  isSelected
                    ? 'border-blue-600 bg-white ring-2 ring-blue-500/20 shadow-lg shadow-blue-500/10'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                }`}
              >
                <div>
                  {/* Top tags */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 font-mono">
                      {crs.code || crs.category || 'Tech'}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        progress >= 100
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : progress > 0
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {progress >= 100 ? 'Completed' : progress > 0 ? 'In Progress' : 'Not Started'}
                    </span>
                  </div>

                  {/* Course Title */}
                  <h3 className={`text-base font-bold tracking-tight mb-2 line-clamp-2 ${isSelected ? 'text-blue-950' : 'text-slate-900 group-hover:text-blue-600 transition-colors'}`}>
                    {crs.title}
                  </h3>

                  {/* Trainer & Duration */}
                  <div className="space-y-1 mb-4 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {crs.isInternship 
                          ? (crs.trainerName || 'Industry Mentor') 
                          : 'Super Admin (Video Lectures)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{crs.duration || '8 Weeks'} • {totalModCount} Modules</span>
                    </div>
                  </div>
                </div>

                {/* Progress bar & selection indicator */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600">Progress</span>
                    <span className="font-bold font-mono text-slate-900">{progress}% ({completedCount}/{totalModCount})</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        progress >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    {isSelected ? (
                      <span className="font-bold text-blue-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" /> Currently Selected
                      </span>
                    ) : (
                      <span className="text-slate-400 group-hover:text-blue-600 flex items-center gap-1 font-medium transition-colors">
                        Select to view modules <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    )}

                    {progress >= 100 && (
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                        <Award className="w-3.5 h-3.5" /> Certified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recorded Classes Section inside Course Modules */}
        <div className="pt-6 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-600" />
              <div>
                <h4 className="text-base font-bold text-slate-900">Recorded Classes</h4>
                <p className="text-xs text-slate-500">Click any recorded class card to watch (streaming only)</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {recordedVideos.length} {recordedVideos.length === 1 ? 'Class' : 'Classes'}
            </span>
          </div>

          {recordedVideos.length === 0 ? (
            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 text-center">
              <Video className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600">No recorded classes uploaded for this course yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recordedVideos.map((vid, vIdx) => {
                const isWatched = completedVideoIds.includes(vid.id);
                return (
                  <div key={vid.id} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setActiveVideo(vid)}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between gap-3 h-full ${
                        isWatched
                          ? 'border-emerald-200 bg-emerald-50/20 hover:border-emerald-300 hover:shadow-md'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                            Class {vIdx + 1}
                          </span>
                          <span className="w-8 h-8 rounded-full bg-blue-600 group-hover:bg-blue-700 text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          </span>
                        </div>
                        <h5 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                          {vid.title}
                        </h5>
                        {vid.description && (
                          <p className="text-xs text-slate-500 line-clamp-2">{vid.description}</p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {vid.date || 'Recorded'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {vid.duration || '60 mins'}
                        </span>
                      </div>
                    </button>

                    {/* Tick mark below the video card when completed */}
                    {isWatched && (
                      <div className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Completed</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Watch-Only Recorded Video Player Modal (No Download) */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">{activeVideo.title}</h3>
                <p className="text-[11px] text-slate-500">Watch-only mode • Downloading is disabled</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {getYouTubeEmbedUrl(activeVideo.videoUrl) ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={getYouTubeEmbedUrl(activeVideo.videoUrl)}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : getDriveEmbedUrl(activeVideo.videoUrl) ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={getDriveEmbedUrl(activeVideo.videoUrl)}
                  title={activeVideo.title}
                  className="w-full h-full"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allow="autoplay"
                />
              </div>
            ) : (
              <video
                src={activeVideo.videoUrl}
                controls
                autoPlay
                controlsList="nodownload noplaybackrate"
                disablePictureInPicture
                onContextMenu={(e) => e.preventDefault()}
                onEnded={() => handleVideoCompleted(activeVideo)}
                className="w-full rounded-xl bg-black max-h-[70vh]"
              />
            )}

            <div className="flex items-center justify-between text-xs pt-1">
              {completedVideoIds.includes(activeVideo.id) ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Video Completed
                </span>
              ) : (
                <span className="text-slate-500">
                  Watch until the end to mark this class as completed.
                </span>
              )}
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. COURSE MODULES                                        */}
      {/* ======================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Course Modules</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Curriculum for <span className="font-semibold text-slate-700">{activeCourse.title}</span>
          </p>
        </div>

        {/* Modules List */}
        <div className="space-y-4">
          {modules.map((mod, index) => {
            const isCompleted = completedModuleIds.includes(mod.id);

            return (
              <div
                key={mod.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  isCompleted
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {isCompleted ? (
                        <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full border-2 border-slate-300 text-slate-500 flex items-center justify-center text-xs font-bold font-mono">
                          {index + 1}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                          Module {mod.id}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {mod.duration || '2 Hours'}
                        </span>
                      </div>

                      <h4 className="text-sm sm:text-base font-bold text-slate-900">
                        {mod.title}
                      </h4>

                      {/* Topics */}
                      {mod.topics && mod.topics.length > 0 && (
                        <div className="pt-2 flex flex-wrap gap-1.5">
                          {mod.topics.map((topic, i) => (
                            <span
                              key={i}
                              className={`text-[11px] px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1.5 ${
                                isCompleted
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              <CheckCircle2 className={`w-3 h-3 ${isCompleted ? 'text-emerald-600' : 'text-slate-400'}`} />
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recorded Classes Section inside Course Modules */}
        <div className="pt-6 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Video className="w-5 h-5 text-blue-600" />
              <div>
                <h4 className="text-base font-bold text-slate-900">Recorded Classes</h4>
                <p className="text-xs text-slate-500">Click any recorded class card to watch (streaming only)</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {recordedVideos.length} {recordedVideos.length === 1 ? 'Class' : 'Classes'}
            </span>
          </div>

          {recordedVideos.length === 0 ? (
            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 text-center">
              <Video className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600">No recorded classes uploaded for this course yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recordedVideos.map((vid, vIdx) => {
                const isWatched = completedVideoIds.includes(vid.id);
                return (
                  <div key={vid.id} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setActiveVideo(vid)}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between gap-3 h-full ${
                        isWatched
                          ? 'border-emerald-200 bg-emerald-50/20 hover:border-emerald-300 hover:shadow-md'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                            Class {vIdx + 1}
                          </span>
                          <span className="w-8 h-8 rounded-full bg-blue-600 group-hover:bg-blue-700 text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          </span>
                        </div>
                        <h5 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                          {vid.title}
                        </h5>
                        {vid.description && (
                          <p className="text-xs text-slate-500 line-clamp-2">{vid.description}</p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {vid.date || 'Recorded'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {vid.duration || '60 mins'}
                        </span>
                      </div>
                    </button>

                    {/* Tick mark below the video card when completed */}
                    {isWatched && (
                      <div className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Completed</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Watch-Only Recorded Video Player Modal (No Download) */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">{activeVideo.title}</h3>
                <p className="text-[11px] text-slate-500">Watch-only mode • Downloading is disabled</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {getYouTubeEmbedUrl(activeVideo.videoUrl) ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={getYouTubeEmbedUrl(activeVideo.videoUrl)}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : getDriveEmbedUrl(activeVideo.videoUrl) ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                <iframe
                  src={getDriveEmbedUrl(activeVideo.videoUrl)}
                  title={activeVideo.title}
                  className="w-full h-full"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allow="autoplay"
                />
              </div>
            ) : (
              <video
                src={activeVideo.videoUrl}
                controls
                autoPlay
                controlsList="nodownload noplaybackrate"
                disablePictureInPicture
                onContextMenu={(e) => e.preventDefault()}
                onEnded={() => handleVideoCompleted(activeVideo)}
                className="w-full rounded-xl bg-black max-h-[70vh]"
              />
            )}

            <div className="flex items-center justify-between text-xs pt-1">
              {completedVideoIds.includes(activeVideo.id) ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Video Completed
                </span>
              ) : (
                <span className="text-slate-500">
                  Watch until the end to mark this class as completed.
                </span>
              )}
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. EXPLORE COURSES BUTTON AT THE END                      */}
      {/* ======================================================== */}
      <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 rounded-2xl border border-blue-100 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xs">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20 mx-auto sm:mx-0">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Ready to Expand Your Technical Skills?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Explore cutting-edge industry internships, cloud, full-stack, and AI certification programs.
            </p>
          </div>
        </div>

        <button
          onClick={onExploreMore}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md shadow-blue-500/25 transition-all hover:scale-[1.02] cursor-pointer shrink-0"
        >
          <Compass className="w-4 h-4" />
          <span>Explore More Courses</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
