import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, 
  Calendar as CalendarIcon, 
  Flame, 
  BookOpen, 
  Award, 
  CheckCircle2, 
  Building2, 
  GraduationCap, 
  Mail, 
  Phone, 
  Hash, 
  Clock, 
  ArrowRight, 
  ShieldCheck,
  Camera,
  Video,
  Radio,
  ExternalLink
} from 'lucide-react';

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=256&h=256&fit=crop&crop=faces';

export default function DashboardTab({ student, coursesProgress, calendarInfo, onGoToLearning }) {
  const profile = student || {};
  const courses = coursesProgress || [];
  const streak = calendarInfo?.loginStreak || 1;
  const totalLogins = calendarInfo?.totalLogins || 0;
  const loginDates = calendarInfo?.loginDates || [];

  const featuredCourse = courses.find(c => c.liveSession) || courses[0];
  const liveSession = featuredCourse?.liveSession || (featuredCourse ? {
    title: 'Scalable Microservices with Kafka & Redis Caching',
    scheduledAt: '2026-10-16T18:30:00.000Z',
    meetingUrl: 'https://meet.chstech.org/live/fsw-2026',
    trainer: featuredCourse.trainerName || 'Arjun Verma',
    status: 'Scheduled'
  } : null);

  const [avatar, setAvatar] = useState('');
  const photoInputRef = useRef(null);

  useEffect(() => {
    if (!profile.id) return;
    const loadAvatar = () => {
      try {
        const saved = localStorage.getItem(`eduverse.student-avatar.${profile.id}`);
        setAvatar(saved || '');
      } catch (err) {
        console.error('Could not load avatar:', err);
      }
    };
    loadAvatar();

    const handleAvatarUpdate = (e) => {
      if (e.detail?.studentId === profile.id) {
        setAvatar(e.detail.avatar);
      } else {
        loadAvatar();
      }
    };
    window.addEventListener('eduverse-avatar-updated', handleAvatarUpdate);
    return () => window.removeEventListener('eduverse-avatar-updated', handleAvatarUpdate);
  }, [profile.id]);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        try {
          localStorage.setItem(`eduverse.student-avatar.${profile.id}`, reader.result);
          setAvatar(reader.result);
          window.dispatchEvent(new CustomEvent('eduverse-avatar-updated', {
            detail: { studentId: profile.id, avatar: reader.result }
          }));
        } catch (err) {
          console.error('Could not save avatar:', err);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Generate 35 days for attendance calendar visualization (e.g. Sept - Oct 2026)
  const daysInGrid = [];
  const today = new Date();
  
  for (let i = 27; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const isToday = i === 0;
    const isLogged = loginDates.includes(dateStr) || isToday;
    daysInGrid.push({
      dateStr,
      dayNum: d.getDate(),
      month: d.toLocaleString('default', { month: 'short' }),
      weekday: d.toLocaleString('default', { weekday: 'narrow' }),
      isLogged,
      isToday
    });
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Motivational Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            {/* <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-blue-200 text-xs font-semibold backdrop-blur-sm mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
              Official Verified Student Portal
            </div> */}
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Welcome back, {profile.name}! 👋
            </h1>
            <p className="text-blue-100 text-sm mt-1 max-w-xl">
              Track your certified internship milestones, monitor course modules, and leverage AI career placement tools.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-xl border border-white/15 text-center">
              <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Active Streak</p>
              <p className="text-2xl font-black flex items-center justify-center gap-1 text-amber-300">
                <Flame className="w-5 h-5 fill-amber-300 text-amber-300 animate-bounce" />
                {streak} Days
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-xl border border-white/15 text-center">
              <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">Total Logins</p>
              <p className="text-2xl font-black text-white">{totalLogins}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Student Profile & Live Session Card Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Student Profile & Academic Record */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="bg-slate-50/80 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Student Profile & Academic Record</h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Official Verified Student Profile
            </span>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-center">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Profile Picture */}
              {/* <div className="flex flex-col items-center shrink-0">
                <div className="relative group">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden ring-4 ring-blue-100 shadow-md bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center">
                    <img
                      src={avatar || DEFAULT_AVATAR}
                      alt={profile.name || 'Student Profile'}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'Student')}&background=e31317&color=fff&size=256`;
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute bottom-1 right-1 p-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg transition-transform hover:scale-110 focus:outline-none"
                    title="Upload / Change Profile Picture"
                    aria-label="Upload / Change Profile Picture"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                <span className="mt-2 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  Profile Photo
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Verified ID Photo
                </span>
              </div> */}

              {/* Profile Fields Grid */}
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
                    Full Name
                  </span>
                  <p className="text-sm font-bold text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate">
                    {profile.name}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-blue-500" />
                    Roll / Registration Number
                  </span>
                  <p className="text-sm font-bold font-mono text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate">
                    {profile.rollNo}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-500" />
                    College / Institution
                  </span>
                  <p className="text-sm font-semibold text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate" title={profile.collegeName}>
                    {profile.collegeName} ({profile.collegeCode})
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                    Department & Discipline
                  </span>
                  <p className="text-sm font-semibold text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate">
                    {profile.department}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-blue-500" />
                    Official Student Email
                  </span>
                  <p className="text-sm font-mono text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate" title={profile.email}>
                    {profile.email}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-blue-500" />
                    Registered Contact
                  </span>
                  <p className="text-sm font-mono text-slate-800 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate">
                    {profile.phone}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Square Live Class Card */}
        {featuredCourse && (
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
            <div className="w-full h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md hover:border-rose-300 transition-all flex flex-col justify-between">
              {/* Top Banner */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-indigo-900/50">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Radio className="w-3 h-3 text-rose-400" />
                    Live Classroom
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-indigo-200 bg-white/10 px-2.5 py-0.5 rounded-md">
                  <CalendarIcon className="w-3 h-3 text-indigo-300" />
                  <span>
                    {liveSession?.scheduledAt 
                      ? new Date(liveSession.scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      : 'Weekly'}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between min-h-0 space-y-2.5">
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded truncate max-w-[170px]">
                      {featuredCourse.title}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3 text-blue-500" />
                      {liveSession?.scheduledAt 
                        ? new Date(liveSession.scheduledAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) 
                        : '6:30 PM'}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight line-clamp-2" title={liveSession?.title}>
                    {liveSession?.title || 'Interactive Masterclass & Architecture Defense'}
                  </h3>
                </div>

                {/* Mentor info */}
                <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    {(featuredCourse.trainerName || liveSession?.trainer || 'T').charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {featuredCourse.trainerName || liveSession?.trainer || 'Lead Tech Architect'}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                      <Video className="w-3 h-3 text-indigo-500 shrink-0" /> CHS Technologies Classroom
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-1.5 pt-1">
                  <a
                    href={liveSession?.meetingUrl || 'https://meet.google.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white font-bold text-xs shadow-md shadow-rose-600/25 transition-all hover:scale-[1.02] cursor-pointer text-center"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Join Live Class Now</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    type="button"
                    onClick={onGoToLearning}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer"
                  >
                    <span>Go to My Learning →</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Progress of Each Course */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Enrolled Courses & Internship Progress</h2>
          </div>
          <button
            onClick={onGoToLearning}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
          >
            Go to My Learning
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {courses.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <p className="text-sm">No courses enrolled yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map(course => {
              const isDone = course.progress >= 100;
              return (
                <div 
                  key={course.courseId || course.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 transition-all bg-gradient-to-r from-white to-slate-50/50"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono">
                          {course.code || 'INTERN'}
                        </span>
                        {isDone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            100% Completed
                          </span>
                        )}
                        {/* <span className="text-xs text-slate-500 font-medium">
                          Trainer: {course.trainerName}
                        </span> */}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{course.title}</h3>
                    </div>

                    <div className="text-right sm:shrink-0">
                      <span className="text-lg font-black text-slate-800">{course.progress}%</span>
                      <p className="text-[11px] text-slate-500">
                        {course.modulesCompleted?.length || 0} of {course.totalModules || 6} Modules Completed
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-3">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        isDone ? 'bg-emerald-500' : 'bg-gradient-to-r from-blue-500 to-indigo-600'
                      }`}
                      style={{ width: `${course.progress}%` }}
                    ></div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>Certification Status: <strong className={isDone ? 'text-emerald-700' : 'text-slate-700'}>{course.certificationStatus || 'In Progress'}</strong></span>
                    <button
                      onClick={onGoToLearning}
                      className="font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      Continue Learning →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3: Calendar Info for How Many Days Logged In */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Attendance & Login Calendar History</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
              <span className="w-3 h-3 rounded bg-emerald-500"></span>
              <span>Active Day</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg">
              <span className="w-3 h-3 rounded bg-slate-200"></span>
              <span>Inactive</span>
            </div>
          </div>
        </div>

        {/* Calendar Heatmap Grid */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 text-center">
            {daysInGrid.map((day, idx) => (
              <div 
                key={idx}
                className={`p-2 rounded-lg border text-xs flex flex-col items-center justify-between transition-all ${
                  day.isLogged 
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-400'
                } ${day.isToday ? 'ring-2 ring-blue-500 font-bold' : ''}`}
                title={`${day.dateStr}: ${day.isLogged ? 'Active Login Recorded' : 'No Login'}`}
              >
                <span className="text-[10px] text-slate-400 uppercase font-mono">{day.weekday}</span>
                <span className={`text-sm font-bold my-1 ${day.isLogged ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {day.dayNum}
                </span>
                <span className="text-[9px] font-mono opacity-80">{day.month}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>Current Streak: <strong>{streak} Days</strong></span>
            </div>
            <div>
              <span>Total Unique Login Days: <strong>{loginDates.length} Days</strong></span>
            </div>
            {/* <div>
              <span>Platform Attendance Rate: <strong className="text-emerald-600">96.4% (Excellent)</strong></span>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
}
