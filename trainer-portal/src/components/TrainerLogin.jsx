import React, { useState } from 'react';
import { LockKeyhole, Eye, EyeOff } from 'lucide-react';
import { login } from '../utils/api';

export default function TrainerLogin({ onLoginSuccess, loginInputRef }) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const result = await login(loginId.trim(), password);
      if (!result?.success || !result.user?.id) {
        setError(result?.message || 'Unable to sign in. Check your Login ID and password.');
        return;
      }
      onLoginSuccess(result.user.id);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Could not sign in. Please try again.');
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
            <h1 className="text-xl font-normal text-slate-900">Trainer sign in</h1>
            <p className="text-sm text-slate-500">Access your Code : HiveS trainer portal</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="trainer-login-id" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Trainer Login ID or Email
            </label>
            <input
              ref={loginInputRef}
              id="trainer-login-id"
              type="text"
              autoComplete="username"
              required
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              placeholder="trainer@chstech.org or trn-..."
            />
          </div>

          <div>
            <label htmlFor="trainer-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                id="trainer-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                placeholder="Enter password from Super Admin"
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

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            <LockKeyhole className="h-4 w-4" />
            <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>
      </section>
    </main>
  );
}
