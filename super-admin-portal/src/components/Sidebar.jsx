import React from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  GraduationCap,
  Users,
  Award, 
  CreditCard, 
  UserCircle, 
  ShieldCheck, 
  Lock,
  BookOpenCheck,
  Briefcase,
  Wallet,
  Globe
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  pendingCertificationsCount, 
  adminsCount,
  trainersCount,
  studentsCount,
  certCoursesCount,
  internshipCoursesCount,
  mobileOpen,
  setMobileOpen 
}) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'colleges', label: 'Assigned Colleges', icon: Building2, badge: adminsCount ? `${adminsCount} Colleges` : null },
    { id: 'trainers', label: 'Trainers Directory', icon: GraduationCap, badge: trainersCount ? `${trainersCount} Trainers` : 'CRUD' },
    { id: 'students', label: 'Students Directory', icon: Users, badge: studentsCount ? `${studentsCount} Students` : 'CRUD' },
    { id: 'student-payments', label: 'Student Fee Ledger', icon: Wallet, badge: 'Fee Status' },
    { id: 'internship-courses', label: 'Internship Courses', icon: Briefcase, badge: internshipCoursesCount ? `${internshipCoursesCount} Tracks` : 'Tracks' },
    { id: 'certification-courses', label: 'Certification Courses', icon: BookOpenCheck, badge: certCoursesCount ? `${certCoursesCount} Courses` : 'Courses' },
    { id: 'certifications', label: 'Certification Block', icon: Award, badge: pendingCertificationsCount > 0 ? `${pendingCertificationsCount} Pending` : null, alert: pendingCertificationsCount > 0 },
    { id: 'placements', label: 'Placement Block', icon: Lock, badge: 'Student Locks' },
    { id: 'college-payments', label: 'College Payments', icon: Wallet, badge: 'Rate Plans' },
    { id: 'payments', label: 'Payment Block', icon: CreditCard, badge: 'Profit Engine' },
    { id: 'website-control', label: 'Website Control', icon: Globe, badge: 'CMS' },
    { id: 'profile', label: 'Profile Menu', icon: UserCircle, badge: 'Security' }
  ];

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
        className={`fixed top-16 left-0 bottom-0 z-20 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between overflow-y-auto transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-4">
          {/* Navigation Tabs */}
          <div>
            {/* <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">Directorate Controls</p> */}
            <nav className="space-y-1">
              {menuItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileOpen?.(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group cursor-pointer ${
                      isActive
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : item.alert ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {/* {item.badge && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.alert
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 animate-pulse'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}>
                        {item.badge}
                      </span>
                    )} */}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs">
            <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span className="font-semibold text-[11px]">Code : HiveS Admin Hub</span>
          </div>
          {/* <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Super Admin Tower • Port 5175</p> */}
        </div>
      </aside>
    </>
  );
}
