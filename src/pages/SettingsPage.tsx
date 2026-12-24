import React, { useEffect, useState } from 'react';
import { Check, Loader2, LogOut, Volume2, Palette, User as UserIcon, Radio, RefreshCw } from 'lucide-react';
import { checkBhariyaHealth, type BhariyaHealthResult } from '../lib/bhariyaApi';
import { checkJamendoHealth, type JamendoHealthResult } from '../lib/jamendoApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { AccentTheme, AudioQuality } from '../types/music';

const ACCENT_PRESETS: { id: AccentTheme; name: string; hex: string }[] = [
  { id: 'emerald', name: 'Emerald', hex: '#1ed760' },
  { id: 'cyan', name: 'Cyan', hex: '#22d3ee' },
  { id: 'amber', name: 'Amber', hex: '#f59e0b' },
  { id: 'violet', name: 'Violet', hex: '#a855f7' },
  { id: 'rose', name: 'Rose', hex: '#fb7185' },
];

export function SettingsPage() {
  const { user, profile, accentTheme, compactMode, openAuthModal, signOut, updateProfile, setLocalTheme } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [avatarColor, setAvatarColor] = useState(profile?.avatar_color ?? '#1ed760');
  const [audioQuality, setAudioQuality] = useState<AudioQuality>(profile?.audio_quality ?? 'high');
  const [autoplay, setAutoplay] = useState(profile?.autoplay ?? true);
  const [normalizeVolume, setNormalizeVolume] = useState(profile?.normalize_volume ?? true);
  const [crossfade, setCrossfade] = useState(profile?.crossfade_seconds ?? 0);
  const [saving, setSaving] = useState(false);
  const [bhariyaHealth, setBhariyaHealth] = useState<BhariyaHealthResult | null>(null);
  const [checkingBhariya, setCheckingBhariya] = useState(false);
  const [jamendoHealth, setJamendoHealth] = useState<JamendoHealthResult | null>(null);
  const [checkingJamendo, setCheckingJamendo] = useState(false);

  const runJamendoCheck = async () => {
    setCheckingJamendo(true);
    try {
      setJamendoHealth(await checkJamendoHealth());
    } finally {
      setCheckingJamendo(false);
    }
  };

  const runHealthCheck = async () => {
    setCheckingBhariya(true);
    try {
      setBhariyaHealth(await checkBhariyaHealth());
    } finally {
      setCheckingBhariya(false);
    }
  };

  useEffect(() => {
    runJamendoCheck();
    runHealthCheck();
  }, []);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setBio(profile.bio);
    setAvatarColor(profile.avatar_color);
    setAudioQuality(profile.audio_quality);
    setAutoplay(profile.autoplay);
    setNormalizeVolume(profile.normalize_volume);
    setCrossfade(profile.crossfade_seconds);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login', 'Sign in to save your profile and audio settings to the cloud.');
      return;
    }
    setSaving(true);
    const { error } = await updateProfile({
      display_name: displayName.trim() || 'Listener',
      bio: bio.trim(),
      avatar_color: avatarColor,
      audio_quality: audioQuality,
      autoplay,
      normalize_volume: normalizeVolume,
      crossfade_seconds: crossfade,
      accent_theme: accentTheme,
      compact_mode: compactMode,
    });
    setSaving(false);
    if (error) showToast(error, 'error');
    else showToast('Settings saved');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-6 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold text-white">Settings</h1>
      <p className="mt-1 text-sm text-[#b3b3b3]">
        Manage your profile, playback behavior, and visual theme preferences.
      </p>

      <form onSubmit={handleSave} className="mt-8 space-y-8">
        {/* Profile */}
        <section className="rounded-xl bg-[#181818] p-6">
          <div className="mb-4 flex items-center gap-2.5 text-white">
            <UserIcon className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-bold">Profile</h2>
          </div>

          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-2xl font-extrabold text-black shadow-lg"
                  style={{ backgroundColor: avatarColor }}
                >
                  {(displayName || user.email || 'L').slice(0, 1).toUpperCase()}
                </div>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setAvatarColor(p.hex)}
                      aria-label={`Avatar color ${p.name}`}
                      className={`h-6 w-6 rounded-full transition hover:scale-110 ${avatarColor === p.hex ? 'ring-2 ring-white ring-offset-2 ring-offset-[#181818]' : ''}`}
                      style={{ backgroundColor: p.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#b3b3b3]">Display name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={60}
                    className="w-full rounded-md border border-white/10 bg-[#242424] px-3 py-2 text-sm text-white focus:border-white/40 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#b3b3b3]">Email</label>
                  <input
                    type="text"
                    disabled
                    value={user.email ?? ''}
                    className="w-full rounded-md border border-white/5 bg-[#121212] px-3 py-2 text-sm text-[#7c7c7c]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#b3b3b3]">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={2}
                  placeholder="Tell others what you listen to…"
                  className="w-full resize-none rounded-md border border-white/10 bg-[#242424] px-3 py-2 text-sm text-white placeholder-[#7c7c7c] focus:border-white/40 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#222222] p-4">
              <div>
                <div className="text-sm font-bold text-white">You&apos;re browsing as a guest</div>
                <p className="text-xs text-[#b3b3b3]">Sign in to sync your profile, playlists, and settings across devices.</p>
              </div>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="rounded-full bg-white px-5 py-2 text-xs font-bold text-black hover:scale-105"
              >
                Log in
              </button>
            </div>
          )}
        </section>

        {/* Audio Preferences */}
        <section className="rounded-xl bg-[#181818] p-6">
          <div className="mb-4 flex items-center gap-2.5 text-white">
            <Volume2 className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-bold">Audio Preferences</h2>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Streaming quality</div>
                <div className="text-xs text-[#9e9e9e]">Select preferred fidelity for audio playback</div>
              </div>
              <select
                value={audioQuality}
                onChange={(e) => setAudioQuality(e.target.value as AudioQuality)}
                className="rounded-md border border-white/10 bg-[#242424] px-3 py-2 text-sm text-white focus:outline-none"
              >
                <option value="normal">Normal (96 kbps)</option>
                <option value="high">High (320 kbps)</option>
                <option value="lossless">Lossless (PCM)</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Autoplay next track</div>
                <div className="text-xs text-[#9e9e9e]">Automatically continue playing when a track finishes</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoplay}
                onClick={() => setAutoplay((v) => !v)}
                className={`relative h-6 w-11 rounded-full transition ${autoplay ? 'bg-[var(--accent)]' : 'bg-[#3a3a3a]'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${autoplay ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Normalize volume</div>
                <div className="text-xs text-[#9e9e9e]">Keep perceived loudness consistent across tracks</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={normalizeVolume}
                onClick={() => setNormalizeVolume((v) => !v)}
                className={`relative h-6 w-11 rounded-full transition ${normalizeVolume ? 'bg-[var(--accent)]' : 'bg-[#3a3a3a]'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${normalizeVolume ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-medium text-white">Crossfade duration</span>
                <span className="font-mono text-xs text-[var(--accent)]">{crossfade}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={crossfade}
                onChange={(e) => setCrossfade(Number(e.target.value))}
                className="sonora-slider"
              />
            </div>
          </div>
        </section>

        {/* Theme Preferences */}
        <section className="rounded-xl bg-[#181818] p-6">
          <div className="mb-4 flex items-center gap-2.5 text-white">
            <Palette className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-bold">Theme Preferences</h2>
          </div>

          <div className="space-y-5">
            <div>
              <div className="mb-2.5 text-sm font-medium text-white">Accent color</div>
              <div className="flex flex-wrap gap-3">
                {ACCENT_PRESETS.map((preset) => {
                  const active = accentTheme === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setLocalTheme(preset.id, compactMode);
                        if (user) updateProfile({ accent_theme: preset.id });
                      }}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${active ? 'border-white bg-white/10 text-white' : 'border-white/10 bg-[#242424] text-[#b3b3b3] hover:text-white'}`}
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full" style={{ backgroundColor: preset.hex }}>
                        {active && <Check className="h-2.5 w-2.5 text-black stroke-[3]" />}
                      </span>
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-white">Compact tracklist density</div>
                <div className="text-xs text-[#9e9e9e]">Show tighter rows without thumbnails for faster scanning</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compactMode}
                onClick={() => {
                  const next = !compactMode;
                  setLocalTheme(accentTheme, next);
                  if (user) updateProfile({ compact_mode: next });
                }}
                className={`relative h-6 w-11 rounded-full transition ${compactMode ? 'bg-[var(--accent)]' : 'bg-[#3a3a3a]'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${compactMode ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
          </div>
        </section>

        {/* Primary Live Provider: Jamendo API */}
        <section className="rounded-xl bg-[#181818] p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-white">
              <Radio className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="font-display text-lg font-bold">Primary Music Provider (Jamendo API)</h2>
            </div>
            <button
              type="button"
              onClick={runJamendoCheck}
              disabled={checkingJamendo}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingJamendo ? 'animate-spin' : ''}`} />
              {checkingJamendo ? 'Testing…' : 'Test connection'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold ${
                jamendoHealth?.online
                  ? 'bg-[var(--accent)]/15 text-[var(--accent)]'
                  : 'bg-[#ffa42b]/15 text-[#ffa42b]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${jamendoHealth?.online ? 'bg-[var(--accent)]' : 'bg-[#ffa42b]'}`} />
              {checkingJamendo ? 'Checking…' : jamendoHealth?.online ? 'Connected' : jamendoHealth?.configured ? 'Unreachable' : 'Not configured'}
            </span>
            <span className="font-mono text-[#9e9e9e]">api.jamendo.com/v3.0</span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-[#b3b3b3]">
            {jamendoHealth?.detail || 'Checking Jamendo API…'} Public Client ID only (no Client Secret exposed).
          </p>
        </section>

        {/* Music Provider: BhariyaMusic API */}
        <section className="rounded-xl bg-[#181818] p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-white">
              <Radio className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="font-display text-lg font-bold">Music Provider (BhariyaMusic API)</h2>
            </div>
            <button
              type="button"
              onClick={runHealthCheck}
              disabled={checkingBhariya}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingBhariya ? 'animate-spin' : ''}`} />
              {checkingBhariya ? 'Testing…' : 'Test connection'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold ${
                bhariyaHealth?.online
                  ? 'bg-[var(--accent)]/15 text-[var(--accent)]'
                  : 'bg-[#ffa42b]/15 text-[#ffa42b]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${bhariyaHealth?.online ? 'bg-[var(--accent)]' : 'bg-[#ffa42b]'}`} />
              {checkingBhariya ? 'Checking…' : bhariyaHealth?.online ? 'Connected' : 'Offline'}
            </span>
            <span className="font-mono text-[#9e9e9e]">{bhariyaHealth?.baseUrl || '/bhariya-api'}</span>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-[#b3b3b3]">
            {bhariyaHealth?.detail || 'Checking backend reachability…'}{' '}
            Setup guide: <span className="font-mono text-white/80">services/bhariyamusic/README.md</span>
          </p>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 rounded-full border border-[#f3727f]/40 px-5 py-2.5 text-sm font-bold text-[#f3727f] transition hover:bg-[#f3727f]/10"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-8 py-3 text-sm font-bold text-[var(--accent-contrast)] transition hover:scale-105 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}
