import React, { useState, useEffect, useRef } from 'react';
import { Lock } from 'lucide-react';
import PortalHeader from './components/PortalHeader';
import StudentLogin from './components/StudentLogin';
import Sidebar from './components/Sidebar';
import DashboardTab from './components/DashboardTab';
import MyLearningTab from './components/MyLearningTab';
import PlacementAssistanceTab from './components/PlacementAssistanceTab';
import ExploreCoursesTab from './components/ExploreCoursesTab';
import MyCertificateTab from './components/MyCertificateTab';
import ContactUsTab from './components/ContactUsTab';

import { 
  getStudentDashboard, 
  getStudentLearning, 
  getAllCourses, 
  getStudentCertificates,
  completeModule,
  enrollInCourse,
  getPortalStatus
} from './utils/api';

function getSavedStudentId() {
  try {
    return localStorage.getItem('chstech.student-id') || localStorage.getItem('eduverse.student-id');
  } catch (error) {
    console.error('Could not restore the saved student session:', error);
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentStudentId, setCurrentStudentId] = useState(getSavedStudentId);
  const currentStudentIdRef = useRef(currentStudentId);
  const loginEmailRef = useRef(null);
  const mainContentRef = useRef(null);
  const [studentData, setStudentData] = useState(null);
  const [coursesProgress, setCoursesProgress] = useState([]);
  const [calendarInfo, setCalendarInfo] = useState(null);
  const [myLearningCourses, setMyLearningCourses] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(Boolean(currentStudentId));
  const [dataError, setDataError] = useState('');
  const [portalLocked, setPortalLocked] = useState(true);

  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      const res = await getPortalStatus();
      if (active && typeof res?.studentPortalLocked === 'boolean') {
        setPortalLocked(res.studentPortalLocked);
      }
    };
    checkStatus();
    const timer = setInterval(checkStatus, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Reset scroll to top when changing menu tabs
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  // Initial load & Polling for real-time updates
  useEffect(() => {
    if (!currentStudentId) {
      setStudentData(null);
      setCoursesProgress([]);
      setCalendarInfo(null);
      setMyLearningCourses([]);
      setAllCourses([]);
      setCertificates([]);
      setLoading(false);
      return undefined;
    }

    loadAllData(currentStudentId);

    const interval = setInterval(() => {
      loadAllData(currentStudentId, true);
    }, 4000);

    return () => clearInterval(interval);
  }, [currentStudentId]);

  const loadAllData = async (studentId, isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const [dashRes, learnRes, allCrsRes, certRes] = await Promise.all([
        getStudentDashboard(studentId),
        getStudentLearning(studentId),
        getAllCourses(),
        getStudentCertificates(studentId)
      ]);

      if (studentId !== currentStudentIdRef.current) return;

      if (dashRes?.studentProfile) {
        setStudentData(dashRes.studentProfile);
        setCoursesProgress(dashRes.coursesProgress || []);
        setCalendarInfo(dashRes.calendarInfo);
        setDataError('');
      } else {
        setDataError('Could not load this student account. Please sign in again.');
      }

      if (Array.isArray(learnRes)) {
        setMyLearningCourses(learnRes);
      }

      if (Array.isArray(allCrsRes)) {
        setAllCourses(allCrsRes);
      }

      if (certRes?.certificates) {
        setCertificates(certRes.certificates);
      }
    } catch (err) {
      console.error('Data load error:', err);
      if (studentId === currentStudentIdRef.current) {
        setDataError('Could not load student data. Check your connection and try again.');
      }
    } finally {
      if (!isSilent && studentId === currentStudentIdRef.current) setLoading(false);
    }
  };

  const handleLoginSuccess = (studentId) => {
    try {
      localStorage.setItem('chstech.student-id', studentId);
      localStorage.setItem('eduverse.student-id', studentId);
    } catch (error) {
      console.error('Could not save the student session:', error);
      throw new Error('Sign in succeeded, but this browser could not save your session. Enable browser storage and try again.');
    }

    currentStudentIdRef.current = studentId;
    setDataError('');
    setStudentData(null);
    setActiveTab('dashboard');
    setCurrentStudentId(studentId);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('chstech.student-id');
      localStorage.removeItem('eduverse.student-id');
    } catch (error) {
      console.error('Could not clear the saved student session:', error);
    }
    currentStudentIdRef.current = null;
    setCurrentStudentId(null);
    setStudentData(null);
    setActiveTab('dashboard');
  };

  const handleCompleteModule = async (studentId, courseId, moduleId) => {
    const res = await completeModule(studentId, courseId, moduleId);
    if (res?.success) {
      await loadAllData(studentId, true);
    }
    return res;
  };

  const handleEnrollCourse = async (courseId) => {
    const res = await enrollInCourse(currentStudentId, courseId);
    if (res?.success) {
      await loadAllData(currentStudentId, true);
    }
    return res;
  };

  // Bug #8 fix: server my-learning returns courses with courseId field.
  // Build a Set with both .id and .courseId to reliably detect already-enrolled courses.
  const enrolledCourseIds = myLearningCourses.flatMap(c => [c.id, c.courseId].filter(Boolean));

  if (portalLocked) {
    return (
      <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-xl space-y-5">
          <div className="inline-flex items-center justify-center gap-2 select-none">
            <img
              src="/favicon.jpg"
              alt="CHS Technologies"
              className="w-10 h-10 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
            />
            <div className="inline-flex items-center gap-1 font-bold text-2xl tracking-tight leading-none">
              <span className="text-slate-900">Code</span>
              <span className="text-purple-500">:</span>
              <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white shadow-md shadow-purple-500/20">HiveS</span>
            </div>
          </div>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center">
            <Lock className="w-8 h-8 text-red-600" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-black tracking-tight text-slate-900">
              Student Portal is Currently Locked
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              This portal is temporarily locked by the Super Admin while the platform is being configured. It will be unlocked once ready.
            </p>
          </div>

          <div className="pt-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
              <Lock className="w-3 h-3" />
              Access Controlled by Super Admin
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen h-[100dvh] bg-white flex flex-col font-sans overflow-hidden">
      <PortalHeader
        currentStudent={studentData}
        isAuthenticated={Boolean(currentStudentId)}
        onLogout={handleLogout}
        onSignInClick={() => loginEmailRef.current?.focus()}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {!currentStudentId ? (
        <div className="flex-1 pt-16 overflow-y-auto flex items-center justify-center">
          <StudentLogin onLoginSuccess={handleLoginSuccess} emailInputRef={loginEmailRef} />
        </div>
      ) : (
        <div className="flex-1 pt-16 flex overflow-hidden relative">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            student={{ ...studentData, enrolledCourses: myLearningCourses, loginStreak: calendarInfo?.loginStreak }}
            mobileOpen={mobileMenuOpen}
            setMobileOpen={setMobileMenuOpen}
          />

          <main ref={mainContentRef} className="flex-1 lg:ml-64 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto w-full">
              {loading && !studentData ? (
                <div className="flex min-h-[400px] items-center justify-center">
                  <div className="space-y-3 text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                    <p className="text-xs font-bold text-slate-500">Connecting to CHS Technologies Portal Data...</p>
                  </div>
                </div>
              ) : dataError && !studentData ? (
                <div role="alert" className="mx-auto mt-12 max-w-lg rounded-xl border border-red-200 bg-white p-6 text-center shadow-sm">
                  <p className="font-semibold text-slate-800">{dataError}</p>
                  <button onClick={handleLogout} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">
                    Return to sign in
                  </button>
                </div>
              ) : (
                <>
                  {activeTab === 'dashboard' && (
                    <DashboardTab
                      student={studentData}
                      coursesProgress={coursesProgress}
                      calendarInfo={calendarInfo}
                      onGoToLearning={() => setActiveTab('learning')}
                    />
                  )}

                  {activeTab === 'learning' && (
                    <MyLearningTab
                      student={studentData}
                      enrolledCourses={myLearningCourses}
                      onExploreMore={() => setActiveTab('explore')}
                      onCompleteModule={handleCompleteModule}
                      onGoToCertificates={() => setActiveTab('certificates')}
                    />
                  )}

                  {activeTab === 'placement' && (
                    <PlacementAssistanceTab 
                      student={studentData} 
                      onRefreshStudent={() => loadAllData(currentStudentId, true)} 
                    />
                  )}

                  {activeTab === 'explore' && (
                    <ExploreCoursesTab
                      allCourses={allCourses}
                      enrolledCourseIds={enrolledCourseIds}
                      onEnroll={handleEnrollCourse}
                      onGoToLearning={() => setActiveTab('learning')}
                    />
                  )}

                  {activeTab === 'certificates' && (
                    <MyCertificateTab
                      student={studentData}
                      enrolledCourses={myLearningCourses}
                      certificates={certificates}
                      onRequestSuccess={() => loadAllData(currentStudentId, true)}
                    />
                  )}

                  {activeTab === 'contact' && <ContactUsTab student={studentData} />}
                </>
              )}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
