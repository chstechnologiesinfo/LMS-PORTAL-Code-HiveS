import React from 'react';
import { ShieldCheck, Menu, X, Lock, Unlock, LogOut } from 'lucide-react';

function getInitials(name) {
  if (!name) return 'SA';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function PortalHeader({ 
  superAdminInfo, 
  serverConnected, 
  isAuthenticated = true,
  onLogout,
  studentPortalLocked = true,
  onToggleStudentPortalLock,
  onGoToProfile,
  mobileOpen,
  setMobileOpen
}) {
  const displayName = superAdminInfo?.name || 'S. Chandra Hasini';
  const displayDesignation = superAdminInfo?.designation || 'Chief Academic Director';
  const initials = getInitials(displayName);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-16 w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-colors">
      {/* Main Bar */}
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setMobileOpen?.((open) => !open)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition focus:outline-none cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <div className="inline-flex items-center gap-2 shrink-0 select-none">
            <img
              src="/favicon.jpg"
              alt="CHS Technologies"
              className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
            />
            <div className="inline-flex items-center gap-1 font-bold text-xl tracking-tight leading-none">
              <span className="text-slate-900 dark:text-white">Code</span>
              <span className="text-purple-500 dark:text-purple-400">:</span>
              <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white shadow-md shadow-purple-500/20">HiveS</span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-4 py-0.5 text-[14px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 rounded-full border border-purple-200 dark:border-purple-800">
                Admin Control
              </span>
            </div>
          </div>
        </div>

        {/* Right Section: Student Portal Lock + Profile Chip + Sign Out */}
        {isAuthenticated && (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleStudentPortalLock}
              title={studentPortalLocked ? 'Click to Unlock Student Portal' : 'Click to Lock Student Portal'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                studentPortalLocked
                  ? 'bg-amber-500/10 text-amber-700 border-amber-500/30 hover:bg-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/20'
              }`}
            >
              {studentPortalLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Student Portal:</span>
              <span>{studentPortalLocked ? 'Locked' : 'Unlocked'}</span>
            </button>

            {/* Super Admin Profile Chip */}
            <button
              onClick={onGoToProfile}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 bg-white dark:bg-slate-800 cursor-pointer transition-all text-left shadow-xs"
            >
              {superAdminInfo?.avatar ? (
                <img
                  src={superAdminInfo.avatar}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-purple-500/30 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-purple-700 text-white flex items-center justify-center font-bold text-xs shadow-inner shrink-0">
                  {initials}
                </div>
              )}
              <div className="hidden md:block">
                <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                  {displayName}
                </p>
                <p className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold truncate max-w-[200px]">
                  {displayDesignation}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:text-purple-700 hover:border-purple-200 hover:bg-purple-50 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
