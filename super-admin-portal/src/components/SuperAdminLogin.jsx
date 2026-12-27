import React, { useState } from 'react';
import { LockKeyhole, Mail, KeyRound, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { loginSuperAdmin, requestSuperAdminOtp, resetSuperAdminPassword } from '../utils/api';

export default function SuperAdminLogin({ onLoginSuccess, emailInputRef }) {
  const [mode, setMode] = useState('login'); // 'login' | 'forgot' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setInfoMessage('');
    setIsSubmitting(true);

    try {
      const result = await loginSuperAdmin(email.trim(), password);
      if (!result?.success || !result.user) {
        setError(result?.message || 'Unable to sign in. Check your Super Admin email and password.');
        return;
      }
      onLoginSuccess(result.user);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Could not sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendOtp = async (event) => {
    event.preventDefault();
    setError('');
    setInfoMessage('');
    setIsSubmitting(true);

    try {
      const result = await requestSuperAdminOtp(email.trim());
      if (!result?.success) {
        setError(result?.message || 'Failed to send OTP email.');
        return;
      }
      setInfoMessage(result.message || 'OTP sent to your Super Admin email.');
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setInfoMessage('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await resetSuperAdminPassword(otp.trim(), newPassword);
      if (!result?.success) {
        setError(result?.message || 'Could not verify OTP or reset password.');
        return;
      }
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setPassword('');
      setInfoMessage(result.message || 'Password reset successfully. Please sign in.');
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
        <div className="mb-6 flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 shrink-0 select-none">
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
          <div>
            <h1 className="text-xl font-normal text-slate-900">
              {mode === 'login' ? 'Super Admin sign in' : mode === 'forgot' ? 'Forgot password' : 'Verify OTP & reset'}
            </h1>
            <p className="text-sm text-slate-500">
              {mode === 'login'
                ? 'Access your Code : HiveS Admin Control Tower'
                : mode === 'forgot'
                ? 'Receive a 6-digit OTP on your Super Admin email'
                : 'Enter the 6-digit OTP sent to your Super Admin email'}
            </p>
          </div>
        </div>

        {infoMessage && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            {infoMessage}
          </div>
        )}

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label htmlFor="superadmin-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Email address
              </label>
              <input
                ref={emailInputRef}
                id="superadmin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                placeholder="chstechnologiesinfo@gmail.com"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="superadmin-password" className="block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfoMessage('');
                    setMode('forgot');
                  }}
                  className="text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="superadmin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                  placeholder="Enter Super Admin password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <LockKeyhole className="h-4 w-4" />
              <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Super Admin Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                placeholder="chstechnologiesinfo@gmail.com"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <Mail className="h-4 w-4" />
              <span>{isSubmitting ? 'Sending OTP...' : 'Send OTP to Email'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setError('');
                setInfoMessage('');
                setMode('login');
              }}
              className="flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to sign in</span>
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label htmlFor="reset-otp" className="mb-1.5 block text-sm font-semibold text-slate-700">
                6-Digit OTP
              </label>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                placeholder="123456"
              />
            </div>

            <div>
              <label htmlFor="reset-new-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
                New Password
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                  placeholder="Minimum 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                  placeholder="Re-enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />
              <span>{isSubmitting ? 'Resetting...' : 'Verify OTP & Reset Password'}</span>
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('forgot');
                }}
                className="font-semibold text-purple-600 hover:underline cursor-pointer"
              >
                Resend OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMessage('');
                  setMode('login');
                }}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to sign in</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
