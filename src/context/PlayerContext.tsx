import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getAudioSrcForTrack } from '../lib/audioSynth';
import type { PlayContext, RepeatMode, Track } from '../types/music';
import { useAuth } from './AuthContext';
import { useLibrary } from './LibraryContext';
import { useToast } from './ToastContext';

interface PlayerContextValue {
  currentTrack: Track | null;
  context: PlayContext | null;
  queue: Track[];
  manualQueue: Track[];
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  rightPanelTab: 'queue' | 'now-playing' | null;
  mobileSheetOpen: boolean;

  playTrack: (track: Track, list?: Track[], ctx?: PlayContext) => void;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: Track) => void;
  removeFromManualQueue: (index: number) => void;
  clearManualQueue: () => void;
  setRightPanelTab: (tab: 'queue' | 'now-playing' | null) => void;
  setMobileSheetOpen: (open: boolean) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const VOL_STORAGE_KEY = 'sonora_volume';

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const { recordPlay } = useLibrary();
  const { showToast } = useToast();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);
  const fallbackTriedRef = useRef<string | null>(null);

  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [context, setContext] = useState<PlayContext | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [manualQueue, setManualQueue] = useState<Track[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState<number>(() => {
    const raw = localStorage.getItem(VOL_STORAGE_KEY);
    if (raw === null) return 0.78;
    const saved = Number(raw);
    return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.78;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [rightPanelTab, setRightPanelTab] = useState<'queue' | 'now-playing' | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Refs for event handlers so we never hit stale closures
  const stateRef = useRef({
    currentTrack,
    queue,
    manualQueue,
    shuffle,
    repeat,
    autoplay: true,
    context,
  });

  useEffect(() => {
    stateRef.current = {
      currentTrack,
      queue,
      manualQueue,
      shuffle,
      repeat,
      autoplay: profile?.autoplay ?? true,
      context,
    };
  }, [currentTrack, queue, manualQueue, shuffle, repeat, profile?.autoplay, context]);

  // Create persistent HTML5 Audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => { setIsPlaying(true); setIsBuffering(false); };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onError = () => {
      const cur = stateRef.current.currentTrack;
      // Automatic one-time fallback to BhariyaMusic's /api/audio/{songID} stream proxy
      if (cur?.fallback_audio_url && fallbackTriedRef.current !== cur.id && audio.src !== new URL(cur.fallback_audio_url, window.location.origin).href) {
        fallbackTriedRef.current = cur.id;
        audio.src = cur.fallback_audio_url;
        audio.load();
        audio.play().catch(() => {
          setIsBuffering(false);
          setIsPlaying(false);
          showToast('Stream unavailable for this track', 'error');
        });
        return;
      }
      setIsBuffering(false);
      setIsPlaying(false);
      showToast('Could not play audio for this track', 'error');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('error', onError);
      audio.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAndPlay = useCallback(async (track: Track, ctx?: PlayContext | null) => {
    const audio = audioRef.current;
    if (!audio) return;

    setCurrentTrack(track);
    setCurrentTime(0);
    setIsBuffering(true);

    // Support real HTTP(S)/proxy audio streams (BhariyaMusic) or local procedural WAV loops
    const isExternal = track.audio_url?.startsWith('http://') || track.audio_url?.startsWith('https://') || track.audio_url?.startsWith('/bhariya-api/');
    const src = isExternal
      ? track.audio_url
      : getAudioSrcForTrack(track.audio_url || `synth://${track.synth_preset}/${track.bpm}/${track.musical_key}/1`, 28);
    if (loadedTrackIdRef.current !== track.id) {
      fallbackTriedRef.current = null;
      audio.src = src;
      loadedTrackIdRef.current = track.id;
      audio.load();
    }

    // Effective gain respects normalize_volume preference
    const normFactor = profile?.normalize_volume === false ? 1 : 0.92;
    audio.volume = isMuted ? 0 : Math.min(1, volume * normFactor);

    try {
      await audio.play();
      // Only log Supabase catalog tracks to `recently_played` (external streams aren't catalog UUIDs)
      if (track.source !== 'bhariya' && track.source !== 'audius' && track.source !== 'jamendo') {
        recordPlay(track, ctx ?? stateRef.current.context);
      }
    } catch {
      // Browser autoplay restriction or cancelled load
      setIsBuffering(false);
    }
  }, [isMuted, profile?.normalize_volume, recordPlay, volume]);

  const next = useCallback(() => {
    const { currentTrack: cur, queue: q, manualQueue: mq, shuffle: shuf, repeat: rep, context: ctx } = stateRef.current;
    if (mq.length > 0) {
      const [first, ...rest] = mq;
      setManualQueue(rest);
      loadAndPlay(first, ctx);
      return;
    }
    if (q.length === 0) return;

    if (shuf && q.length > 1) {
      const candidates = q.filter((t) => t.id !== cur?.id);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick) loadAndPlay(pick, ctx);
      return;
    }

    const idx = q.findIndex((t) => t.id === cur?.id);
    if (idx === -1) {
      loadAndPlay(q[0], ctx);
    } else if (idx < q.length - 1) {
      loadAndPlay(q[idx + 1], ctx);
    } else if (rep === 'all') {
      loadAndPlay(q[0], ctx);
    } else {
      const audio = audioRef.current;
      if (audio) { audio.pause(); audio.currentTime = 0; }
      setCurrentTime(0);
      setIsPlaying(false);
    }
  }, [loadAndPlay]);

  // Wire `ended` event dynamically
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => {
      const { repeat: rep, autoplay } = stateRef.current;
      if (rep === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      if (autoplay || rep === 'all' || stateRef.current.manualQueue.length > 0) {
        next();
      } else {
        setIsPlaying(false);
      }
    };
    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [next]);

  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const { currentTrack: cur, queue: q, context: ctx } = stateRef.current;
    if (q.length === 0) return;
    const idx = q.findIndex((t) => t.id === cur?.id);
    const prevIdx = idx <= 0 ? q.length - 1 : idx - 1;
    loadAndPlay(q[prevIdx], ctx);
  }, [loadAndPlay]);

  const playTrack = useCallback((track: Track, list?: Track[], ctx?: PlayContext) => {
    const audio = audioRef.current;
    if (currentTrack?.id === track.id && audio && (!ctx || ctx.id === context?.id)) {
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
      return;
    }
    if (list && list.length > 0) setQueue(list);
    else if (queue.length === 0 || !queue.some((t) => t.id === track.id)) setQueue([track]);
    if (ctx) setContext(ctx);
    loadAndPlay(track, ctx ?? context);
  }, [context, currentTrack?.id, loadAndPlay, queue]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [currentTrack]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || 0));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    localStorage.setItem(VOL_STORAGE_KEY, String(clamped));
    if (clamped > 0 && isMuted) setIsMuted(false);
    if (audioRef.current) {
      const normFactor = profile?.normalize_volume === false ? 1 : 0.92;
      audioRef.current.volume = clamped * normFactor;
    }
  }, [isMuted, profile?.normalize_volume]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (audioRef.current) {
        const normFactor = profile?.normalize_volume === false ? 1 : 0.92;
        audioRef.current.volume = nextMuted ? 0 : volume * normFactor;
      }
      return nextMuted;
    });
  }, [profile?.normalize_volume, volume]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const addToQueue = useCallback((track: Track) => {
    setManualQueue((prev) => [...prev, track]);
    showToast(`Added "${track.title}" to queue`);
  }, [showToast]);

  const removeFromManualQueue = useCallback((index: number) => {
    setManualQueue((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearManualQueue = useCallback(() => {
    setManualQueue([]);
    showToast('Queue cleared', 'info');
  }, [showToast]);

  // Global keyboard shortcuts (Space play/pause, Shift+Arrows next/prev)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.code === 'Space' && currentTrack) {
        e.preventDefault();
        togglePlay();
      } else if (e.shiftKey && e.code === 'ArrowRight') {
        next();
      } else if (e.shiftKey && e.code === 'ArrowLeft') {
        previous();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentTrack, next, previous, togglePlay]);

  // Media Session API integration for OS-level media keys
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist?.name || 'Sonora Artist',
      album: currentTrack.album?.title || 'Sonora',
      artwork: currentTrack.album?.cover_url
        ? [{ src: currentTrack.album.cover_url, sizes: '512x512', type: 'image/jpeg' }]
        : [],
    });
    navigator.mediaSession.setActionHandler('play', togglePlay);
    navigator.mediaSession.setActionHandler('pause', togglePlay);
    navigator.mediaSession.setActionHandler('previoustrack', previous);
    navigator.mediaSession.setActionHandler('nexttrack', next);
  }, [currentTrack, next, previous, togglePlay]);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        context,
        queue,
        manualQueue,
        isPlaying,
        isBuffering,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeat,
        rightPanelTab,
        mobileSheetOpen,
        playTrack,
        togglePlay,
        next,
        previous,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        cycleRepeat,
        addToQueue,
        removeFromManualQueue,
        clearManualQueue,
        setRightPanelTab,
        setMobileSheetOpen,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
