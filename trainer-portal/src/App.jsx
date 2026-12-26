import React, { useState, useEffect, useRef } from 'react';
import PortalHeader from './components/PortalHeader';
import Sidebar from './components/Sidebar';
import TrainerLogin from './components/TrainerLogin';
import TrainerInfoTab from './components/TrainerInfoTab';
import RecordedVideosTab from './components/RecordedVideosTab';
import ContactSuperAdminTab from './components/ContactSuperAdminTab';
import { getTrainerDashboard } from './utils/api';

function getSavedTrainerId() {
  try {
    return localStorage.getItem('chstech.trainer-id') || null;
  } catch (err) {
    return null;
  }
}

export default function App() {
  const [currentTrainerId, setCurrentTrainerId] = useState(getSavedTrainerId);
  const [activeTab, setActiveTab] = useState('info');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const loginInputRef = useRef(null);

  const loadTrainerData = async (trainerId) => {
    if (!trainerId) return;
    setLoading(true);
    setDataError('');
    try {
      const res = await getTrainerDashboard(trainerId);
      if (res?.success && res.trainer) {
        setDashboardData(res);
      } else {
        setDataError(res?.message || 'Unable to load trainer data.');
      }
    } catch (err) {
      setDataError('Could not connect to CHS Technologies server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentTrainerId) {
      loadTrainerData(currentTrainerId);
    }
  }, [currentTrainerId]);

  const handleLoginSuccess = (trainerId) => {
    try {
      localStorage.setItem('chstech.trainer-id', trainerId);
    } catch (err) {}
    setCurrentTrainerId(trainerId);
    setActiveTab('info');
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('chstech.trainer-id');
    } catch (err) {}
    setCurrentTrainerId(null);
    setDashboardData(null);
    setActiveTab('info');
  };

  const trainer = dashboardData?.trainer || null;
  const assignedCourses = dashboardData?.assignedCourses || [];
  const videos = dashboardData?.videos || [];
  const messages = dashboardData?.messages || [];

  return (
    <div className="h-screen h-[100dvh] bg-white flex flex-col font-sans overflow-hidden">
      <PortalHeader
        currentTrainer={trainer}
        isAuthenticated={Boolean(currentTrainerId)}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {!currentTrainerId ? (
        <div className="flex-1 pt-16 overflow-y-auto flex items-center justify-center">
          <TrainerLogin onLoginSuccess={handleLoginSuccess} loginInputRef={loginInputRef} />
        </div>
      ) : (
        <div className="flex-1 pt-16 flex overflow-hidden relative">
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            videosCount={videos.length}
            mobileOpen={mobileMenuOpen}
            setMobileOpen={setMobileMenuOpen}
          />

          <main className="flex-1 lg:ml-64 h-full overflow-y-auto p-4 sm:p-6 lg:p-8 bg-white">
            <div className="max-w-6xl mx-auto w-full">
              {loading && !trainer ? (
                <div className="flex min-h-[400px] items-center justify-center">
                  <div className="space-y-3 text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-purple-600 border-t-transparent"></div>
                    <p className="text-xs font-bold text-slate-500">Connecting to CHS Technologies Trainer Portal...</p>
                  </div>
                </div>
              ) : dataError && !trainer ? (
                <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
                  <p className="text-sm font-bold text-red-700">{dataError}</p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <>
                  {activeTab === 'info' && (
                    <TrainerInfoTab trainer={trainer} assignedCourses={assignedCourses} />
                  )}
                  {activeTab === 'videos' && (
                    <RecordedVideosTab
                      trainer={trainer}
                      assignedCourses={assignedCourses}
                      videos={videos}
                      onRefresh={() => loadTrainerData(currentTrainerId)}
                    />
                  )}
                  {activeTab === 'contact' && (
                    <ContactSuperAdminTab
                      trainer={trainer}
                      messages={messages}
                      onRefresh={() => loadTrainerData(currentTrainerId)}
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
