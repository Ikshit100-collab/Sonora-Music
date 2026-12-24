// Free, legal, zero-key public music streaming client powered by Audius API.
// Docs: https://docs.audius.org/developers/api
// Provides real multi-result song search, trending music, artwork, metadata, and MP3 streaming.

import type { Track } from '../types/music';

const AUDIUS_APP_NAME = 'sonora_music';
const DEFAULT_HOST = 'https://api.audius.co';

let cachedHost: string | null = null;
let hostPromise: Promise<string> | null = null;

interface AudiusArtwork {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

interface AudiusUser {
  id: string;
  name: string;
  handle: string;
  bio?: string | null;
  profile_picture?: AudiusArtwork | null;
  is_verified?: boolean;
  follower_count?: number;
}

interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  play_count?: number;
  genre?: string;
  mood?: string | null;
  release_date?: string | null;
  artwork?: AudiusArtwork | null;
  user: AudiusUser;
  is_streamable?: boolean;
  permalink?: string;
}

const searchCache = new Map<string, { tracks: Track[]; at: number }>();
const inFlightSearch = new Map<string, Promise<Track[]>>();
const CACHE_TTL_MS = 1000 * 60 * 5;

async function getHost(): Promise<string> {
  if (cachedHost) return cachedHost;
  if (hostPromise) return hostPromise;

  hostPromise = (async () => {
    try {
      const res = await fetch(DEFAULT_HOST, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const json = await res.json();
        const hosts: string[] = Array.isArray(json?.data) ? json.data : [];
        if (hosts.length > 0 && hosts[0].startsWith('https://')) {
          cachedHost = hosts[0].replace(/\/+$/, '');
          return cachedHost;
        }
      }
    } catch {
      // Fallback to default discovery endpoint
    }
    cachedHost = DEFAULT_HOST;
    return cachedHost;
  })().finally(() => {
    hostPromise = null;
  });

  return hostPromise;
}

export function mapAudiusTrack(item: AudiusTrack, host: string): Track {
  const cover =
    item.artwork?.['480x480'] ||
    item.artwork?.['1000x1000'] ||
    item.artwork?.['150x150'] ||
    '';
  const avatar =
    item.user?.profile_picture?.['480x480'] ||
    item.user?.profile_picture?.['150x150'] ||
    cover;
  const streamUrl = `${host}/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=${AUDIUS_APP_NAME}`;

  return {
    id: `audius:${item.id}`,
    slug: item.id,
    title: item.title || 'Untitled Track',
    album_id: `audius-single:${item.id}`,
    artist_id: `audius-artist:${item.user?.id || item.id}`,
    genre_id: null,
    featuring: [],
    track_number: 1,
    duration_seconds: Math.max(0, Math.round(Number(item.duration) || 0)),
    play_count: Number(item.play_count) || 0,
    explicit: false,
    audio_url: streamUrl,
    bpm: 120,
    musical_key: item.genre || '—',
    synth_preset: 'electronic',
    source: 'audius',
    artist: {
      id: `audius-artist:${item.user?.id || item.id}`,
      slug: `audius-${item.user?.handle || item.id}`,
      name: item.user?.name || 'Independent Artist',
      bio: item.user?.bio || `Streaming live via Audius (@${item.user?.handle || 'artist'}).`,
      image_url: avatar,
      banner_url: cover || avatar,
      dominant_color: '#1b3b2f',
      monthly_listeners: Number(item.user?.follower_count) || 0,
      verified: Boolean(item.user?.is_verified),
      primary_genre_id: null,
    },
    album: {
      id: `audius-single:${item.id}`,
      slug: `audius-${item.id}`,
      title: item.genre ? `${item.genre} · Live Stream` : 'Audius Stream',
      artist_id: `audius-artist:${item.user?.id || item.id}`,
      album_type: 'single',
      cover_url: cover,
      dominant_color: '#1b3b2f',
      release_date: (item.release_date || new Date().toISOString()).slice(0, 10),
      label: 'Audius Public Stream',
      copyright_text: 'Streamed legally via Audius Open API',
    },
    permalink: item.permalink ? `https://audius.co${item.permalink}` : undefined,
  };
}

/** Real multi-result live search across Audius catalog */
export async function searchAudiusTracks(query: string, limit = 16): Promise<Track[]> {
  const q = query.trim();
  if (!q) return [];

  const key = `${q.toLowerCase()}::${limit}`;
  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.tracks;
  }

  let promise = inFlightSearch.get(key);
  if (!promise) {
    promise = (async () => {
      const host = await getHost();
      const url = `${host}/v1/tracks/search?query=${encodeURIComponent(q)}&limit=${limit}&app_name=${AUDIUS_APP_NAME}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Audius search failed (HTTP ${res.status})`);
      const json = await res.json();
      const raw: AudiusTrack[] = Array.isArray(json?.data) ? json.data : [];
      const mapped = raw
        .filter((t) => t && t.id && t.title && t.is_streamable !== false)
        .map((t) => mapAudiusTrack(t, host));
      searchCache.set(key, { tracks: mapped, at: Date.now() });
      return mapped;
    })().finally(() => {
      inFlightSearch.delete(key);
    });
    inFlightSearch.set(key, promise);
  }

  return promise;
}

/** Real trending tracks worldwide for Home page discovery */
export async function getAudiusTrending(limit = 12): Promise<Track[]> {
  const key = `__trending__::${limit}`;
  const cached = searchCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.tracks;
  }

  let promise = inFlightSearch.get(key);
  if (!promise) {
    promise = (async () => {
      const host = await getHost();
      const url = `${host}/v1/tracks/trending?limit=${limit}&app_name=${AUDIUS_APP_NAME}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Audius trending failed (HTTP ${res.status})`);
      const json = await res.json();
      const raw: AudiusTrack[] = Array.isArray(json?.data) ? json.data : [];
      const mapped = raw
        .filter((t) => t && t.id && t.title && t.is_streamable !== false)
        .map((t) => mapAudiusTrack(t, host));
      searchCache.set(key, { tracks: mapped, at: Date.now() });
      return mapped;
    })().finally(() => {
      inFlightSearch.delete(key);
    });
    inFlightSearch.set(key, promise);
  }

  return promise;
}
