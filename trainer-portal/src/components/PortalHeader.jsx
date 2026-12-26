import React from 'react';
import { LogOut, Menu, X } from 'lucide-react';

function getInitials(name) {
  if (!name) return 'TR';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function PortalHeader({
  currentTrainer,
  isAuthenticated,
  onLogout,
  mobileOpen,
  setMobileOpen
}) {
  const displayName = currentTrainer?.name || 'Trainer';
  const displayDomain = currentTrainer?.domain || 'Faculty';
  const initials = getInitials(displayName);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-16 w-full border-b border-slate-200 bg-white shadow-sm">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setMobileOpen?.((open) => !open)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none cursor-pointer"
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
              <span className="text-slate-900">Code</span>
              <span className="text-purple-500">:</span>
              <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white shadow-md shadow-purple-500/20">HiveS</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-4 py-0.5 text-[14px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 rounded-full border border-purple-200">
              Trainer Hub
            </span>
          </div>
        </div>

        {isAuthenticated && currentTrainer && (
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white shadow-xs">
              {currentTrainer.image ? (
                <img
                  src={currentTrainer.image}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-purple-500/30 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-purple-700 text-white flex items-center justify-center font-bold text-xs shadow-inner shrink-0">
                  {initials}
                </div>
              )}
              <div className="hidden md:block">
                <p className="text-xs font-bold text-slate-900 leading-tight">{displayName}</p>
                <p className="text-[10px] text-purple-600 font-semibold truncate max-w-[180px]">{displayDomain}</p>
              </div>
            </div>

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
