// Typed client for the BhariyaMusic (MusicAPI) backend.
// Matches the exact routes and JSON shapes inspected in `_server.py` and `SongData.py`:
//   GET /api/prepare/<query>  -> { "ID": string | null }
//   GET /api/fetch/<songID>   -> { "ID", "SONG_NAME", "YT_ID", "SPOTIFY_ID", "DURATION", "AUDIO_URL", "THUMBNAIL", "EXPIRY", "LYRICS" } | { "ERROR": string }
//   GET /api/audio/<songID>   -> audio byte stream fallback

import type { Track } from '../types/music';

export const BHARIYA_API_BASE = (
  (import.meta.env.VITE_BHARIYA_API_BASE as string | undefined) || '/bhariya-api'
).replace(/\/+$/, '');

export interface BhariyaPrepareResponse {
  ID: string | null;
}

export interface BhariyaSongResponse {
  ID: string;
  SONG_NAME: string;
  YT_ID: string;
  SPOTIFY_ID: string;
  DURATION: number | string;
  AUDIO_URL: string;
  THUMBNAIL: string | null;
  EXPIRY: string | null;
  LYRICS: string | null;
  ERROR?: string;
}

export type BhariyaErrorKind = 'offline' | 'not_found' | 'timeout' | 'invalid_response' | 'server_error';

export class BhariyaApiError extends Error {
  readonly kind: BhariyaErrorKind;
  readonly status?: number;

  constructor(message: string, kind: BhariyaErrorKind, status?: number) {
    super(message);
    this.name = 'BhariyaApiError';
    this.kind = kind;
    this.status = status;
  }
}

export interface BhariyaHealthResult {
  online: boolean;
  baseUrl: string;
  latencyMs: number;
  detail: string;
}

// In-flight deduplication maps so identical queries never fire duplicate backend requests
const inFlightPrepare = new Map<string, Promise<string | null>>();
const inFlightFetch = new Map<string, Promise<BhariyaSongResponse>>();
const resolvedSongCache = new Map<string, { song: BhariyaSongResponse; cachedAt: number }>();

const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes (upstream URLs expire in ~5 hours)

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort('timeout'), timeoutMs);

  try {
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch {
      if (controller.signal.aborted && controller.signal.reason === 'timeout') {
        throw new BhariyaApiError('BhariyaMusic API request timed out.', 'timeout');
      }
      throw new BhariyaApiError(
        'Cannot reach BhariyaMusic backend. Ensure the API server is running on port 10020 (or configure BHARIYA_API_URL).',
        'offline'
      );
    }

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      // Vite proxy returns 500/502/503/504 (usually empty/non-JSON body) when target port refuses connection
      if (res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) {
        if (!contentType.includes('application/json')) {
          throw new BhariyaApiError(
            'BhariyaMusic backend is offline (proxy could not connect to port 10020).',
            'offline',
            res.status
          );
        }
      }
      throw new BhariyaApiError(`BhariyaMusic API returned HTTP ${res.status}.`, 'server_error', res.status);
    }

    if (!contentType.includes('application/json')) {
      throw new BhariyaApiError(
        'BhariyaMusic backend did not return JSON (verify BHARIYA_API_URL points to the running MusicAPI server).',
        'offline',
        res.status
      );
    }

    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

function awaitWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (val) => { signal.removeEventListener('abort', onAbort); resolve(val); },
      (err) => { signal.removeEventListener('abort', onAbort); reject(err); }
    );
  });
}

/** GET /api/prepare/<query> */
export async function prepareSong(query: string, signal?: AbortSignal): Promise<string | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const key = trimmed.toLowerCase();
  let promise = inFlightPrepare.get(key);
  if (!promise) {
    const url = `${BHARIYA_API_BASE}/api/prepare/${encodeURIComponent(trimmed)}`;
    promise = (async () => {
      const data = await fetchJsonWithTimeout<BhariyaPrepareResponse>(url, 15000);
      if (!data || !('ID' in data)) {
        throw new BhariyaApiError('Unexpected response from /api/prepare.', 'invalid_response');
      }
      return data.ID || null;
    })().finally(() => {
      inFlightPrepare.delete(key);
    });
    inFlightPrepare.set(key, promise);
  }

  return awaitWithAbort(promise, signal);
}

/** GET /api/fetch/<songID> */
export async function fetchSong(songId: string, signal?: AbortSignal): Promise<BhariyaSongResponse> {
  const id = songId.trim();
  if (!id) throw new BhariyaApiError('Invalid song ID.', 'not_found');

  const cached = resolvedSongCache.get(id);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return cached.song;
  }

  let promise = inFlightFetch.get(id);
  if (!promise) {
    const url = `${BHARIYA_API_BASE}/api/fetch/${encodeURIComponent(id)}`;
    promise = (async () => {
      const data = await fetchJsonWithTimeout<BhariyaSongResponse>(url, 30000);
      if (!data || data.ERROR) {
        throw new BhariyaApiError(data?.ERROR || 'Song not found.', 'not_found');
      }
      if (!data.ID || !data.SONG_NAME) {
        throw new BhariyaApiError('Incomplete song metadata from /api/fetch.', 'invalid_response');
      }
      resolvedSongCache.set(id, { song: data, cachedAt: Date.now() });
      return data;
    })().finally(() => {
      inFlightFetch.delete(id);
    });
    inFlightFetch.set(id, promise);
  }

  return awaitWithAbort(promise, signal);
}

/** GET /api/audio/<songID> fallback stream URL */
export function getBhariyaProxyAudioUrl(songId: string): string {
  return `${BHARIYA_API_BASE}/api/audio/${encodeURIComponent(songId)}`;
}

/** Full search flow: /api/prepare/<query> -> /api/fetch/<songID> */
export async function searchAndPrepareTrack(query: string, signal?: AbortSignal): Promise<Track> {
  const songId = await prepareSong(query, signal);
  if (!songId) {
    throw new BhariyaApiError(
      'No playable track ID returned. Unsupported playlist/album links are rejected by MusicAPI.',
      'not_found'
    );
  }
  const song = await fetchSong(songId, signal);
  return mapBhariyaSongToTrack(song);
}

/** Lightweight connectivity probe for Settings page */
export async function checkBhariyaHealth(): Promise<BhariyaHealthResult> {
  const start = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort('timeout'), 4500);
  try {
    const res = await fetch(`${BHARIYA_API_BASE}/api/fetch/__health_probe__`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - start);
    const ct = res.headers.get('content-type') || '';
    if (res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504 || !ct.includes('application/json')) {
      return {
        online: false,
        baseUrl: BHARIYA_API_BASE,
        latencyMs,
        detail: `Offline (HTTP ${res.status}). Start BhariyaMusic on port 10020 or set BHARIYA_API_URL.`,
      };
    }
    // Upstream returns {"ERROR": "Song not found"} with 200 when server + MySQL are alive!
    return {
      online: true,
      baseUrl: BHARIYA_API_BASE,
      latencyMs,
      detail: `Connected (HTTP ${res.status}, ${latencyMs} ms)`,
    };
  } catch {
    return {
      online: false,
      baseUrl: BHARIYA_API_BASE,
      latencyMs: Math.round(performance.now() - start),
      detail: 'Unreachable. Start the local BhariyaMusic Python server or configure BHARIYA_API_URL.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

function splitTitleAndArtist(rawTitle: string): { title: string; artist: string } {
  const clean = rawTitle.replace(/\s*\((official|lyric|audio|video|hd)[^)]*\)/gi, '').trim();
  const parts = clean.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim(),
    };
  }
  return { title: clean || rawTitle, artist: 'BhariyaMusic Stream' };
}

export function mapBhariyaSongToTrack(song: BhariyaSongResponse): Track {
  const { title, artist } = splitTitleAndArtist(song.SONG_NAME);
  const duration = Number.isFinite(Number(song.DURATION)) ? Math.max(0, Math.round(Number(song.DURATION))) : 0;
  const fallbackStream = getBhariyaProxyAudioUrl(song.ID);
  const cleanLyrics =
    song.LYRICS && song.LYRICS.trim() && song.LYRICS.trim() !== 'No Lyrics LOL :)'
      ? song.LYRICS.trim()
      : undefined;

  return {
    id: `bhariya:${song.ID}`,
    slug: song.ID,
    title,
    album_id: `bhariya-album:${song.ID}`,
    artist_id: `bhariya-artist:${song.ID}`,
    genre_id: null,
    featuring: [],
    track_number: 1,
    duration_seconds: duration,
    play_count: 0,
    explicit: false,
    audio_url: song.AUDIO_URL || fallbackStream,
    fallback_audio_url: fallbackStream,
    bpm: 120,
    musical_key: '—',
    synth_preset: 'electronic',
    source: 'bhariya',
    youtube_id: song.YT_ID || undefined,
    spotify_id: song.SPOTIFY_ID || undefined,
    lyrics: cleanLyrics,
    artist: {
      id: `bhariya-artist:${song.ID}`,
      slug: `bhariya-${song.ID}`,
      name: artist,
      bio: 'Streamed via BhariyaMusic (MusicAPI).',
      image_url: song.THUMBNAIL || '',
      banner_url: song.THUMBNAIL || '',
      dominant_color: '#1e3a32',
      monthly_listeners: 0,
      verified: false,
      primary_genre_id: null,
    },
    album: {
      id: `bhariya-album:${song.ID}`,
      slug: `bhariya-${song.ID}`,
      title: 'BhariyaMusic Online Stream',
      artist_id: `bhariya-artist:${song.ID}`,
      album_type: 'single',
      cover_url: song.THUMBNAIL || '',
      dominant_color: '#1e3a32',
      release_date: new Date().toISOString().slice(0, 10),
      label: 'BhariyaMusic API',
      copyright_text: 'Streamed from BhariyaMusic backend',
    },
  };
}
