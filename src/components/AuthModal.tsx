import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export function AuthModal() {
  const { authModalOpen, authModalMode, authModalReason, closeAuthModal, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>(authModalMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (authModalOpen) {
      setMode(authModalMode);
      setError(null);
      setInfo(null);
    }
  }, [authModalOpen, authModalMode]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
      } else {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        const res = await signUp(email, password, displayName);
        if (res.error) setError(res.error);
        else if (res.needsConfirmation) {
          setInfo('Check your email to confirm your account, then sign in.');
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[1150] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Log in to Sonora' : 'Sign up for Sonora'}
      onClick={closeAuthModal}
    >
      <div
        className="animate-pop-in relative w-full max-w-md rounded-2xl border border-white/10 bg-[#181818] p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close dialog"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#b3b3b3] hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-3 h-10 w-10" />
          <h2 className="font-display text-2xl font-extrabold text-white">
            {mode === 'login' ? 'Log in to Sonora' : 'Create your Sonora account'}
          </h2>
          {authModalReason && (
            <p className="mt-1.5 text-sm text-[#b3b3b3]">{authModalReason}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#e5e5e5]">Display name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-md border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder-[#7c7c7c] focus:border-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#e5e5e5]">Email address</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-md border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder-[#7c7c7c] focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#e5e5e5]">Password</label>
            <input
              type="password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder-[#7c7c7c] focus:border-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-md border border-[#f3727f]/30 bg-[#f3727f]/10 px-3 py-2 text-xs text-[#f3727f]">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-md border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 py-2 text-xs text-[var(--accent)]">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-3 text-sm font-bold text-[var(--accent-contrast)] transition hover:scale-[1.02] hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Log In' : 'Sign Up Free'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-[#b3b3b3]">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('signup'); setError(null); }}
                className="font-semibold text-white underline hover:text-[var(--accent)]"
              >
                Sign up for Sonora
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); }}
                className="font-semibold text-white underline hover:text-[var(--accent)]"
              >
                Log in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
