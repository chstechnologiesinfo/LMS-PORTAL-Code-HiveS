import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronDown, GraduationCap, LogOut, Menu, UserRound, X } from 'lucide-react';

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=256&h=256&fit=crop&crop=faces';

export default function PortalHeader({
  currentStudent,
  isAuthenticated,
  onLogout,
  onSignInClick,
  activeTab,
  setActiveTab,
  student,
  mobileOpen,
  setMobileOpen
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatar, setAvatar] = useState('');
  const [photoError, setPhotoError] = useState('');
  const profileRef = useRef(null);
  const photoInputRef = useRef(null);

  useEffect(() => {
    setProfileOpen(false);
    setPhotoError('');
    if (!currentStudent?.id) {
      setAvatar('');
      return;
    }

    const loadAvatar = () => {
      try {
        setAvatar(localStorage.getItem(`eduverse.student-avatar.${currentStudent.id}`) || '');
      } catch (error) {
        console.error('Could not load the saved student profile picture:', error);
        setAvatar('');
        setPhotoError('Could not load the saved profile picture.');
      }
    };
    loadAvatar();

    const handleAvatarUpdate = (e) => {
      if (e.detail?.studentId === currentStudent.id) {
        setAvatar(e.detail.avatar);
      } else {
        loadAvatar();
      }
    };
    window.addEventListener('eduverse-avatar-updated', handleAvatarUpdate);
    return () => window.removeEventListener('eduverse-avatar-updated', handleAvatarUpdate);
  }, [currentStudent?.id]);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('touchstart', closeOnOutsideClick);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('touchstart', closeOnOutsideClick);
    };
  }, []);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPhotoError('');
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose an image file to update your picture.');
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setPhotoError('Choose an image smaller than 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setPhotoError('Could not read that image. Please try another one.');
        return;
      }
      try {
        localStorage.setItem(`eduverse.student-avatar.${currentStudent.id}`, reader.result);
        setAvatar(reader.result);
        window.dispatchEvent(new CustomEvent('eduverse-avatar-updated', {
          detail: { studentId: currentStudent.id, avatar: reader.result }
        }));
      } catch (error) {
        console.error('Could not save the student profile picture:', error);
        setPhotoError('Could not save the picture in this browser. Try a smaller image.');
      }
    };
    reader.onerror = () => setPhotoError('Could not read that image. Please try another one.');
    reader.readAsDataURL(file);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-16 w-full border-b border-slate-200 bg-white shadow-sm">
      {/* Main Header Bar */}
      <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setMobileOpen?.((open) => !open)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none"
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
          <div>
            <div className="flex items-center gap-2">
              <span className="px-4 py-0.5 text-[14px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800 rounded-full border border-purple-200">
                Student Hub
              </span>
            </div>
          </div>
        </div>

        {currentStudent ? (
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-label="Open student profile menu"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-2.5 transition hover:border-blue-300 hover:bg-slate-50"
            >
              <img 
                src={avatar || DEFAULT_AVATAR} 
                alt={currentStudent.name || 'Student Profile'} 
                className="h-9 w-9 rounded-full object-cover ring-2 ring-blue-500/20" 
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentStudent.name || 'Student')}&background=e31317&color=fff&size=256`;
                }}
              />
              <span className="hidden max-w-40 text-left sm:block">
                <span className="block truncate text-xs font-bold text-slate-800">{currentStudent.name}</span>
                <span className="block text-[10px] text-slate-500">Student account</span>
              </span>
              <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="border-b border-slate-100 p-3 flex items-center gap-3">
                  <img
                    src={avatar || DEFAULT_AVATAR}
                    alt=""
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-blue-500/20 shrink-0"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentStudent.name || 'Student')}&background=e31317&color=fff&size=256`;
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-800">{currentStudent.name}</p>
                    <p className="truncate text-xs text-slate-500">{currentStudent.email}</p>
                  </div>
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                >
                  <Camera className="h-4 w-4 text-slate-500" />
                  Change profile picture
                </button>
                {photoError && <p role="alert" className="px-3 py-1 text-xs text-red-600">{photoError}</p>}
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignInClick}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Student sign in
          </button>
        )}
      </div>
    </header>
  );
}
