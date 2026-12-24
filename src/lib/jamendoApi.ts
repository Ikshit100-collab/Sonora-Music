// Public Jamendo v3.0 Catalogue API client.
// SECURITY: Uses ONLY the public Client ID (`VITE_JAMENDO_CLIENT_ID`).
// Never put or expose a Jamendo Client Secret in frontend code.

import type { Track } from '../types/music';

const JAMENDO_BASE = 'https://api.jamendo.com/v3.0';
const JAMENDO_CLIENT_ID = (
  (import.meta.env.VITE_JAMENDO_CLIENT_ID as string | undefined) || ''
).trim();

interface JamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_id: string;
  artist_name: string;
  album_id: string;
  album_name: string;
  album_image?: string;
  image?: string;
  audio: string;
  audiodownload?: string;
  releasedate?: string;
  shareurl?: string;
  license_ccurl?: string;
  musicinfo?: {
    tags?: {
      genres?: string[];
    };
  };
}

interface JamendoResponse {
  headers: {
    status: string;
    code: number;
    error_message: string;
    results_count: number;
  };
  results: JamendoTrack[];
}

export interface JamendoHealthResult {
  online: boolean;
  configured: boolean;
  latencyMs: number;
  detail: string;
}

const cache = new Map<string, { tracks: Track[]; at: number }>();
const inFlight = new Map<string, Promise<Track[]>>();
const CACHE_TTL_MS = 1000 * 60 * 5;

export function isJamendoConfigured(): boolean {
  return Boolean(JAMENDO_CLIENT_ID);
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function mapJamendoTrack(item: JamendoTrack): Track {
  const cover = item.album_image || item.image || '';
  const genre = item.musicinfo?.tags?.genres?.[0] || 'Music';
  const duration = Math.max(0, Math.round(Number(item.duration) || 0));
  const title = decodeEntities(item.name || 'Untitled Track');
  const artistName = decodeEntities(item.artist_name || 'Jamendo Artist');
  const albumName = decodeEntities(item.album_name || 'Jamendo Single');

  return {
    id: `jamendo:${item.id}`,
    slug: item.id,
    title,
    album_id: `jamendo-album:${item.album_id || item.id}`,
    artist_id: `jamendo-artist:${item.artist_id || item.id}`,
    genre_id: null,
    featuring: [],
    track_number: 1,
    duration_seconds: duration,
    play_count: 0,
    explicit: false,
    audio_url: item.audio,
    bpm: 120,
    musical_key: genre,
    synth_preset: 'electronic',
    source: 'jamendo',
    permalink: item.shareurl || `https://www.jamendo.com/track/${item.id}`,
    artist: {
      id: `jamendo-artist:${item.artist_id || item.id}`,
      slug: `jamendo-${item.artist_id || item.id}`,
      name: artistName,
      bio: 'Streaming legally via the Jamendo Creative Commons catalogue.',
      image_url: cover,
      banner_url: cover,
      dominant_color: '#1b3b2f',
      monthly_listeners: 0,
      verified: false,
      primary_genre_id: null,
    },
    album: {
      id: `jamendo-album:${item.album_id || item.id}`,
      slug: `jamendo-${item.album_id || item.id}`,
      title: albumName,
      artist_id: `jamendo-artist:${item.artist_id || item.id}`,
      album_type: 'album',
      cover_url: cover,
      dominant_color: '#1b3b2f',
      release_date: item.releasedate || new Date().toISOString().slice(0, 10),
      label: 'Jamendo',
      copyright_text: item.license_ccurl || 'Creative Commons / Jamendo API',
    },
  };
}

async function fetchJamendoTracks(params: Record<string, string>, cacheKey: string): Promise<Track[]> {
  if (!JAMENDO_CLIENT_ID) {
    throw new Error('Missing VITE_JAMENDO_CLIENT_ID environment variable.');
  }

  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.tracks;
  }

  let promise = inFlight.get(cacheKey);
  if (!promise) {
    promise = (async () => {
      const sp = new URLSearchParams({
        client_id: JAMENDO_CLIENT_ID,
        format: 'json',
        audioformat: 'mp32',
        imagesize: '400',
        include: 'musicinfo',
        ...params,
      });
      const res = await fetch(`${JAMENDO_BASE}/tracks/?${sp.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`Jamendo API error (HTTP ${res.status})`);
      }
      const data = (await res.json()) as JamendoResponse;
      if (data.headers?.status !== 'success') {
        throw new Error(data.headers?.error_message || 'Jamendo API returned an error.');
      }
      const mapped = (data.results ?? [])
        .filter((t) => Boolean(t && t.id && t.audio))
        .map(mapJamendoTrack);
      cache.set(cacheKey, { tracks: mapped, at: Date.now() });
      return mapped;
    })().finally(() => {
      inFlight.delete(cacheKey);
    });
    inFlight.set(cacheKey, promise);
  }

  return promise;
}

/** Real multi-result music search across Jamendo public catalogue */
export async function searchJamendoTracks(query: string, limit = 16): Promise<Track[]> {
  const q = query.trim();
  if (!q) return [];
  return fetchJamendoTracks(
    { search: q, limit: String(limit), order: 'relevance' },
    `search:${q.toLowerCase()}:${limit}`
  );
}

/** Trending tracks from Jamendo (this week's most popular) */
export async function getJamendoTrending(limit = 12): Promise<Track[]> {
  return fetchJamendoTracks(
    { order: 'popularity_week', limit: String(limit) },
    `trending:${limit}`
  );
}

/** Health probe for Settings page */
export async function checkJamendoHealth(): Promise<JamendoHealthResult> {
  if (!JAMENDO_CLIENT_ID) {
    return {
      online: false,
      configured: false,
      latencyMs: 0,
      detail: 'VITE_JAMENDO_CLIENT_ID is not configured in .env.local.',
    };
  }
  const start = performance.now();
  try {
    const sp = new URLSearchParams({
      client_id: JAMENDO_CLIENT_ID,
      format: 'json',
      limit: '1',
      order: 'popularity_week',
    });
    const res = await fetch(`${JAMENDO_BASE}/tracks/?${sp.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      return { online: false, configured: true, latencyMs, detail: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as JamendoResponse;
    if (data.headers?.status !== 'success') {
      return {
        online: false,
        configured: true,
        latencyMs,
        detail: data.headers?.error_message || 'Unexpected response',
      };
    }
    return {
      online: true,
      configured: true,
      latencyMs,
      detail: `Connected (${latencyMs} ms · public Client ID active)`,
    };
  } catch {
    return {
      online: false,
      configured: true,
      latencyMs: Math.round(performance.now() - start),
      detail: 'Unable to reach https://api.jamendo.com.',
    };
  }
}
