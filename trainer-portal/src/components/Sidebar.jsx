import React from 'react';
import { UserCheck, Video, MessageSquareMore } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, videosCount = 0, mobileOpen, setMobileOpen }) {
  const menuItems = [
    { id: 'info', label: 'Trainer Info & Schedule', icon: UserCheck, badge: 'Overview' },
    { id: 'videos', label: 'Live Recorded Videos', icon: Video, badge: videosCount > 0 ? `${videosCount} Saved` : 'Upload' },
    { id: 'contact', label: 'Contact Super Admin', icon: MessageSquareMore, badge: 'Support' }
  ];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 top-16 z-20 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen?.(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-16 left-0 bottom-0 z-20 w-64 bg-white border-r border-slate-200 p-4 flex flex-col justify-between overflow-y-auto transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-1.5">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
            Trainer Portal Menu
          </p>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen?.(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-purple-50 text-purple-700 border border-purple-200/80 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isActive ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-100">
          <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-700">Code : HiveS Faculty</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Credentials managed by Super Admin</p>
          </div>
        </div>
      </aside>
    </>
  );
}
