import React from 'react';
import { 
  LayoutDashboard, 
  BookOpen, 
  Sparkles, 
  Compass, 
  Award, 
  Headphones,
  Lock
} from 'lucide-react';

export function getMenuItems(student) {
  const isPlacementUnlocked = Boolean(student?.placementUnlocked);
  return [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: 'Official Record' },
    { id: 'learning', label: 'My Learning', icon: BookOpen, badge: student?.enrolledCourses?.length ? `${student.enrolledCourses.length}` : null },
    { 
      id: 'placement', 
      label: 'Placement Assistance', 
      icon: isPlacementUnlocked ? Sparkles : Lock, 
      badge: isPlacementUnlocked ? 'Unlocked' : 'Locked', 
      isAi: isPlacementUnlocked,
      isLocked: !isPlacementUnlocked
    },
    { id: 'explore', label: 'Explore Courses', icon: Compass, badge: 'Catalog' },
    { id: 'certificates', label: 'My Certificate', icon: Award, badge: 'Verifiable' },
    { id: 'contact', label: 'Contact Us', icon: Headphones, badge: null }
  ];
}

export default function Sidebar({ activeTab, setActiveTab, student, mobileOpen, setMobileOpen }) {
  const menuItems = getMenuItems(student);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 top-16 z-20 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen?.(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-16 left-0 bottom-0 z-20 w-64 bg-white border-r border-slate-200 p-4 flex flex-col overflow-y-auto transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col justify-between min-h-full">
          {/* Navigation Tabs */}
          <div>
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Portal Navigation</p>
            <nav className="space-y-1">
              {menuItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (setMobileOpen) setMobileOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive 
                          ? 'text-white' 
                          : item.isLocked 
                          ? 'text-amber-500' 
                          : item.isAi 
                          ? 'text-purple-600' 
                          : 'text-slate-500'
                      }`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 flex items-center gap-1 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.isLocked
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : item.isAi
                          ? 'bg-purple-100 text-purple-700 border border-purple-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {item.isLocked && <Lock className="w-2.5 h-2.5 text-amber-700" />}
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* College Info Footer */}
          <div className="mt-8 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-slate-500 text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <span className="truncate font-mono text-[11px]">{student?.collegeCode || 'COL-001'}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Affiliated with National Code : HiveS Registry</p>
          </div>
        </div>
      </aside>
    </>
  );
}
