export type AccentTheme = 'emerald' | 'cyan' | 'amber' | 'violet' | 'rose';
export type AudioQuality = 'normal' | 'high' | 'lossless';

export interface Genre {
  id: string;
  slug: string;
  name: string;
  description: string;
  color_hex: string;
  accent_hex: string;
  cover_url: string;
  sort_order: number;
}

export interface Artist {
  id: string;
  slug: string;
  name: string;
  bio: string;
  image_url: string;
  banner_url: string;
  dominant_color: string;
  monthly_listeners: number;
  verified: boolean;
  primary_genre_id: string | null;
}

export interface Album {
  id: string;
  slug: string;
  title: string;
  artist_id: string;
  album_type: 'album' | 'single' | 'ep';
  cover_url: string;
  dominant_color: string;
  release_date: string;
  label: string;
  copyright_text: string;
  artist?: Artist;
}

export interface Track {
  id: string;
  slug: string;
  title: string;
  album_id: string;
  artist_id: string;
  genre_id: string | null;
  featuring: string[];
  track_number: number;
  duration_seconds: number;
  play_count: number;
  explicit: boolean;
  audio_url: string;
  fallback_audio_url?: string;
  bpm: number;
  musical_key: string;
  synth_preset: string;
  source?: 'catalog' | 'bhariya' | 'audius' | 'jamendo';
  youtube_id?: string;
  spotify_id?: string;
  permalink?: string;
  lyrics?: string;
  artist?: Artist;
  album?: Album;
  genre?: Genre;
}

export interface Playlist {
  id: string;
  owner_id: string | null;
  slug: string | null;
  title: string;
  description: string;
  cover_url: string;
  dominant_color: string;
  is_public: boolean;
  is_featured: boolean;
  saves_count: number;
  created_at: string;
  updated_at: string;
}

export interface PlaylistTrackRow {
  id: string;
  playlist_id: string;
  track_id: string;
  position: number;
  added_at: string;
  track?: Track;
}

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string;
  avatar_color: string;
  bio: string;
  audio_quality: AudioQuality;
  autoplay: boolean;
  crossfade_seconds: number;
  normalize_volume: boolean;
  accent_theme: AccentTheme;
  compact_mode: boolean;
  created_at: string;
  updated_at: string;
}

export interface RecentlyPlayedItem {
  id: string;
  track_id: string;
  context_type: 'album' | 'playlist' | 'artist' | 'search' | 'liked' | 'home' | null;
  context_id: string | null;
  played_at: string;
  track?: Track;
}

export type RepeatMode = 'off' | 'all' | 'one';

export interface PlayContext {
  type: 'album' | 'playlist' | 'artist' | 'search' | 'liked' | 'home';
  id: string;
  name: string;
}
