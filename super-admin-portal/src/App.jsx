import React, { useState, useEffect, useRef } from 'react';
import PortalHeader from './components/PortalHeader';
import Sidebar from './components/Sidebar';
import DashboardTab from './components/DashboardTab';
import AdminBlockTab from './components/AdminBlockTab';
import TrainersTab from './components/TrainersTab';
import CertificationBlockTab from './components/CertificationBlockTab';
import PaymentBlockTab from './components/PaymentBlockTab';
import CollegePaymentsTab from './components/CollegePaymentsTab';
import WebsiteControlTab from './components/WebsiteControlTab';
import StudentPaymentsTab from './components/StudentPaymentsTab';
import ProfileTab from './components/ProfileTab';
import PlacementBlockTab from './components/PlacementBlockTab';
import CertificationCoursesTab from './components/CertificationCoursesTab';
import InternshipCoursesTab from './components/InternshipCoursesTab';
import StudentsTab from './components/StudentsTab';
import SuperAdminLogin from './components/SuperAdminLogin';

import { 
  getSuperAdminDashboard, 
  getAllAdmins, 
  getAllTrainers,
  getSuperAdminCertifications, 
  getPaymentStructures, 
  getAllStudents,
  fetchHealth,
  getPortalStatus,
  updatePortalStatus
} from './utils/api';

function getSavedSuperAdmin() {
  try {
    const raw = localStorage.getItem('eduverse.superadmin.profile');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem('eduverse.superadmin.auth') === 'true';
    } catch (e) {
      return false;
    }
  });
  const [superAdmin, setSuperAdmin] = useState(getSavedSuperAdmin);
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const savedTab = localStorage.getItem('eduverse.superadmin.activeTab');
      if (savedTab && savedTab !== 'admins' && savedTab !== 'trainers') return savedTab;
    } catch (e) {}
    return 'dashboard';
  });

  useEffect(() => {
    try {
      localStorage.setItem('eduverse.superadmin.activeTab', activeTab);
    } catch (e) {}
  }, [activeTab]);
  const [dashboardData, setDashboardData] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [paymentData, setPaymentData] = useState(null);
  const [students, setStudents] = useState([]);
  const [serverConnected, setServerConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [studentPortalLocked, setStudentPortalLocked] = useState(true);
  const mainContentRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    getPortalStatus().then((res) => {
      if (typeof res?.studentPortalLocked === 'boolean') {
        setStudentPortalLocked(res.studentPortalLocked);
      }
    }).catch(() => {});
  }, [isAuthenticated]);

  const handleLoginSuccess = (user) => {
    try {
      localStorage.setItem('eduverse.superadmin.auth', 'true');
      localStorage.setItem('eduverse.superadmin.profile', JSON.stringify(user));
    } catch (e) {}
    setSuperAdmin(user);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('eduverse.superadmin.auth');
    } catch (e) {}
    setIsAuthenticated(false);
    setDashboardData(null);
  };

  const handleToggleStudentPortalLock = async () => {
    const nextLocked = !studentPortalLocked;
    try {
      const res = await updatePortalStatus(nextLocked);
      if (res?.success) {
        setStudentPortalLocked(Boolean(res.studentPortalLocked));
      }
    } catch (err) {
      console.error('Failed to toggle student portal lock:', err);
    }
  };

  // Enforce clean white & red theme for Super Admin portal
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      localStorage.setItem('eduverse.superadmin.theme', 'light');
    } catch (e) {}
  }, []);

  const handleProfileUpdate = (updatedUser) => {
    const merged = { ...(superAdmin || {}), ...updatedUser };
    setSuperAdmin(merged);
    try {
      localStorage.setItem('eduverse.superadmin.profile', JSON.stringify(merged));
    } catch (e) {}
    setDashboardData(prev => prev ? {
      ...prev,
      superAdmin: merged
    } : { superAdmin: merged });
  };

  // Reset scroll to top when changing menu tabs
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  useEffect(() => {
    if (!isAuthenticated) return;
    checkHealth();
    loadAllData();

    const interval = setInterval(() => {
      checkHealth();
      loadAllData(true);
    }, 4000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const checkHealth = async () => {
    const ok = await fetchHealth();
    setServerConnected(ok);
  };

  const loadAllData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [dashRes, admRes, certRes, payRes, stuRes, trnRes] = await Promise.all([
        getSuperAdminDashboard(),
        getAllAdmins(),
        getSuperAdminCertifications(),
        getPaymentStructures(),
        getAllStudents(),
        getAllTrainers()
      ]);

      if (dashRes) {
        setDashboardData(dashRes);
        if (dashRes.superAdmin) {
          setSuperAdmin(dashRes.superAdmin);
          try {
            localStorage.setItem('eduverse.superadmin.profile', JSON.stringify(dashRes.superAdmin));
          } catch (e) {}
        }
      }
      if (Array.isArray(admRes)) setAdmins(admRes);
      if (Array.isArray(certRes)) setCertifications(certRes);
      if (payRes) setPaymentData(payRes);
      if (Array.isArray(stuRes)) setStudents(stuRes);
      if (Array.isArray(trnRes)) {
        setTrainers(trnRes);
      } else if (Array.isArray(dashRes?.trainers)) {
        setTrainers(dashRes.trainers);
      }
    } catch (err) {
      console.error('Super Admin data load error:', err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  const pendingCertificationsCount = certifications.filter(c => c.status === 'Escalated to Super Admin').length;

  const allCourses = paymentData?.courses || [];
  const certCourses = allCourses.filter(c => !c.isInternship && !c.code?.toUpperCase().includes('INT') && !c.title?.toLowerCase().includes('internship'));
  const internshipCourses = allCourses.filter(c => c.isInternship || c.code?.toUpperCase().includes('INT') || c.title?.toLowerCase().includes('internship'));

  return (
    <div className="h-screen h-[100dvh] bg-white dark:bg-slate-950 flex flex-col font-sans overflow-hidden text-slate-800 dark:text-slate-100 transition-colors">
      {/* Fixed Top Header */}
      <PortalHeader 
        superAdminInfo={superAdmin || dashboardData?.superAdmin}
        serverConnected={serverConnected}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
        studentPortalLocked={studentPortalLocked}
        onToggleStudentPortalLock={handleToggleStudentPortalLock}
        onGoToProfile={() => setActiveTab('profile')}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {!isAuthenticated ? (
        <div className="flex-1 pt-16 overflow-y-auto flex items-center justify-center">
          <SuperAdminLogin onLoginSuccess={handleLoginSuccess} />
        </div>
      ) : (
      <div className="flex-1 pt-16 flex overflow-hidden relative">
        {/* Fixed Left Sidebar */}
        <Sidebar 
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          pendingCertificationsCount={pendingCertificationsCount}
          adminsCount={admins.length}
          trainersCount={trainers.length}
          studentsCount={students.length}
          certCoursesCount={certCourses.length}
          internshipCoursesCount={internshipCourses.length}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
        />

        {/* Main Content Area */}
        <main ref={mainContentRef} className="flex-1 lg:ml-64 h-full overflow-y-auto p-4 sm:p-6 lg:p-8 bg-white dark:bg-slate-950 transition-colors">
          <div className="w-full">
            {loading && !dashboardData ? (
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center space-y-3">
                  <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Connecting to Super Admin Control System...</p>
                </div>
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <DashboardTab 
                    dashboardData={dashboardData}
                    onGoToStudents={() => setActiveTab('students')}
                    onGoToPlacements={() => setActiveTab('placements')}
                    onGoToCertifications={() => setActiveTab('certifications')}
                    onGoToPayments={() => setActiveTab('payments')}
                    onGoToCertCourses={() => setActiveTab('certification-courses')}
                    onGoToInternshipCourses={() => setActiveTab('internship-courses')}
                  />
                )}

                {(activeTab === 'admins' || activeTab === 'colleges') && (
                  <AdminBlockTab 
                    admins={admins}
                    students={students}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'trainers' && (
                  <TrainersTab 
                    trainers={trainers}
                    courses={allCourses}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'students' && (
                  <StudentsTab 
                    students={students}
                    admins={admins}
                    courses={allCourses}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'student-payments' && (
                  <StudentPaymentsTab
                    students={students}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'certification-courses' && (
                  <CertificationCoursesTab 
                    courses={allCourses}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'internship-courses' && (
                  <InternshipCoursesTab 
                    courses={allCourses}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'placements' && (
                  <PlacementBlockTab 
                    students={students}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'certifications' && (
                  <CertificationBlockTab 
                    certifications={certifications}
                    students={students}
                    courses={allCourses}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'payments' && (
                  <PaymentBlockTab 
                    paymentData={paymentData}
                    admins={admins}
                    students={students}
                    courses={allCourses}
                    onRefresh={() => loadAllData(true)}
                  />
                )}

                {activeTab === 'college-payments' && (
                  <CollegePaymentsTab 
                    admins={admins}
                    students={students}
                  />
                )}

                {activeTab === 'website-control' && (
                  <WebsiteControlTab />
                )}

                {activeTab === 'profile' && (
                  <ProfileTab 
                    superAdmin={superAdmin || dashboardData?.superAdmin}
                    onRefresh={() => loadAllData(true)}
                    onProfileUpdate={handleProfileUpdate}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>
      )}
    </div>
  );
}
