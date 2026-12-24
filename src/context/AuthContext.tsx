import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { AccentTheme, Profile } from '../types/music';
import { useToast } from './ToastContext';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  accentTheme: AccentTheme;
  compactMode: boolean;
  authModalOpen: boolean;
  authModalMode: 'login' | 'signup';
  authModalReason: string | null;
  openAuthModal: (mode?: 'login' | 'signup', reason?: string) => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, 'display_name' | 'bio' | 'avatar_url' | 'avatar_color' | 'audio_quality' | 'autoplay' | 'crossfade_seconds' | 'normalize_volume' | 'accent_theme' | 'compact_mode'>>) => Promise<{ error: string | null }>;
  setLocalTheme: (accent: AccentTheme, compact: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_ACCENT_KEY = 'sonora_accent_theme';
const LOCAL_COMPACT_KEY = 'sonora_compact_mode';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => {
    const saved = localStorage.getItem(LOCAL_ACCENT_KEY) as AccentTheme | null;
    return saved && ['emerald', 'cyan', 'amber', 'violet', 'rose'].includes(saved) ? saved : 'emerald';
  });
  const [compactMode, setCompactMode] = useState<boolean>(() => localStorage.getItem(LOCAL_COMPACT_KEY) === 'true');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accentTheme);
    localStorage.setItem(LOCAL_ACCENT_KEY, accentTheme);
  }, [accentTheme]);

  useEffect(() => {
    localStorage.setItem(LOCAL_COMPACT_KEY, String(compactMode));
  }, [compactMode]);

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('[Sonora] Failed to load profile:', error.message);
      return;
    }
    if (data) {
      const p = data as Profile;
      setProfile(p);
      setAccentTheme(p.accent_theme);
      setCompactMode(p.compact_mode);
    } else {
      // Fallback row creation if trigger didn't run
      const { data: created } = await supabase
        .from('profiles')
        .upsert({ id: userId, display_name: 'Listener' })
        .select('*')
        .single();
      if (created) setProfile(created as Profile);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        loadProfile(data.session.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const openAuthModal = useCallback((mode: 'login' | 'signup' = 'login', reason?: string) => {
    setAuthModalMode(mode);
    setAuthModalReason(reason ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { error: error.message };
    showToast('Welcome back to Sonora');
    closeAuthModal();
    return { error: null };
  }, [closeAuthModal, showToast]);

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { display_name: displayName.trim() || 'Listener' },
      },
    });
    if (error) return { error: error.message };
    if (data.session) {
      showToast('Account created — welcome to Sonora!');
      closeAuthModal();
      return { error: null, needsConfirmation: false };
    }
    return { error: null, needsConfirmation: true };
  }, [closeAuthModal, showToast]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    showToast('Signed out', 'info');
  }, [showToast]);

  const setLocalTheme = useCallback((accent: AccentTheme, compact: boolean) => {
    setAccentTheme(accent);
    setCompactMode(compact);
  }, []);

  const updateProfile = useCallback(async (patch: Partial<Profile>) => {
    if (patch.accent_theme) setAccentTheme(patch.accent_theme);
    if (typeof patch.compact_mode === 'boolean') setCompactMode(patch.compact_mode);
    if (!user) return { error: null };

    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select('*')
      .single();

    if (error) return { error: error.message };
    setProfile(data as Profile);
    return { error: null };
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        accentTheme,
        compactMode,
        authModalOpen,
        authModalMode,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        signIn,
        signUp,
        signOut,
        updateProfile,
        setLocalTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
