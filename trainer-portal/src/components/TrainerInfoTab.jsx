import React from 'react';
import {
  CheckCircle2,
  Clock,
  CalendarClock,
  Mail,
  Phone,
  Briefcase,
  Award,
  MapPin,
  IdCard
} from 'lucide-react';

export default function TrainerInfoTab({ trainer, assignedCourses = [] }) {
  const classesCompleted = trainer?.classesCompleted ?? 0;
  const daysLeft = trainer?.daysLeft ?? 30;
  const timings = trainer?.timings || '09:30 AM - 11:30 AM IST';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {trainer?.image ? (
            <img
              src={trainer.image}
              alt={trainer.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-purple-200 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-xl font-bold shrink-0">
              {(trainer?.name || 'TR').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{trainer?.name || 'Trainer'}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                {trainer?.status || 'Active'}
              </span>
            </div>
            <p className="text-sm text-purple-700 font-semibold mt-0.5">{trainer?.role || 'Lead Technical Trainer'}</p>
            <p className="text-xs text-slate-500 mt-0.5">{trainer?.domain || 'Engineering & Technology'}</p>
          </div>
        </div>

        <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <span className="text-slate-400 font-semibold uppercase tracking-wider block text-[10px]">Trainer ID</span>
          <span className="font-mono font-bold text-slate-900">{trainer?.id}</span>
        </div>
      </div>

      {/* Key Metrics: Classes Completed, Days Left, Timings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Classes Completed</p>
            <p className="text-2xl font-bold text-slate-900 font-mono mt-0.5">{classesCompleted}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
            <CalendarClock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Days Left</p>
            <p className="text-2xl font-bold text-slate-900 font-mono mt-0.5">{daysLeft} Days</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Class Timings</p>
            <p className="text-sm font-bold text-slate-900 mt-1 break-words">{timings}</p>
          </div>
        </div>
      </div>

      {/* Trainer Details Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
          Trainer Profile Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Mail className="w-3.5 h-3.5 text-purple-600" /> Login Email
            </span>
            <p className="font-semibold text-slate-800 mt-1 break-all">{trainer?.email || '—'}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Phone className="w-3.5 h-3.5 text-purple-600" /> Phone
            </span>
            <p className="font-semibold text-slate-800 mt-1">{trainer?.phone || '—'}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Award className="w-3.5 h-3.5 text-purple-600" /> Experience
            </span>
            <p className="font-semibold text-slate-800 mt-1">{trainer?.experience || '—'}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <Briefcase className="w-3.5 h-3.5 text-purple-600" /> Active Batches
            </span>
            <p className="font-semibold text-slate-800 mt-1">{trainer?.activeBatches ?? 1}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <IdCard className="w-3.5 h-3.5 text-purple-600" /> Domain
            </span>
            <p className="font-semibold text-slate-800 mt-1">{trainer?.domain || '—'}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-purple-600" /> Location
            </span>
            <p className="font-semibold text-slate-800 mt-1">{trainer?.address || '—'}</p>
          </div>
        </div>
      </div>

      {assignedCourses.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-slate-900">Assigned Internship Courses</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {assignedCourses.map((course) => (
              <div key={course.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                  {course.code}
                </span>
                <p className="font-bold text-slate-900 text-sm mt-2">{course.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{course.duration || 'Internship Track'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
