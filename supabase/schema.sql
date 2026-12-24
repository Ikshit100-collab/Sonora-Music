-- Sonora Music Streaming Platform — Complete PostgreSQL Schema & RLS Policies
-- Designed following Supabase & Postgres best practices:
--   * RLS enabled on every public table
--   * Explicit role grants (anon / authenticated)
--   * No auth.role() (uses TO clauses)
--   * Ownership checks use (select auth.uid()) for planner initPlan caching
--   * UPDATE policies define both USING and WITH CHECK
--   * No SECURITY DEFINER functions in public (trigger lives in private schema)

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. CATALOG TABLES (Public read-only)
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  color_hex text not null default '#1f1f1f',
  accent_hex text not null default '#1ed760',
  cover_url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  bio text not null default '',
  image_url text not null default '',
  banner_url text not null default '',
  dominant_color text not null default '#1f3a2e',
  monthly_listeners bigint not null default 0 check (monthly_listeners >= 0),
  verified boolean not null default true,
  primary_genre_id uuid references public.genres(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  artist_id uuid not null references public.artists(id) on delete cascade,
  album_type text not null default 'album' check (album_type in ('album', 'single', 'ep')),
  cover_url text not null default '',
  dominant_color text not null default '#1c3a32',
  release_date date not null default current_date,
  label text not null default 'Sonora Independent',
  copyright_text text not null default '© 2026 Sonora Music Demo Catalog',
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  album_id uuid not null references public.albums(id) on delete cascade,
  artist_id uuid not null references public.artists(id) on delete cascade,
  genre_id uuid references public.genres(id) on delete set null,
  featuring text[] not null default '{}',
  track_number integer not null default 1 check (track_number > 0),
  duration_seconds integer not null check (duration_seconds > 0),
  play_count bigint not null default 0 check (play_count >= 0),
  explicit boolean not null default false,
  audio_url text not null default '',
  bpm integer not null default 110 check (bpm between 40 and 220),
  musical_key text not null default 'Am',
  synth_preset text not null default 'synthwave',
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. USER & LIBRARY TABLES
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Listener',
  avatar_url text not null default '',
  avatar_color text not null default '#1ed760',
  bio text not null default '',
  audio_quality text not null default 'high' check (audio_quality in ('normal', 'high', 'lossless')),
  autoplay boolean not null default true,
  crossfade_seconds integer not null default 0 check (crossfade_seconds between 0 and 12),
  normalize_volume boolean not null default true,
  accent_theme text not null default 'emerald' check (accent_theme in ('emerald', 'cyan', 'amber', 'violet', 'rose')),
  compact_mode boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  slug text unique,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '',
  cover_url text not null default '',
  dominant_color text not null default '#1e3a5f',
  is_public boolean not null default true,
  is_featured boolean not null default false,
  saves_count integer not null default 0 check (saves_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.playlist_tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  position integer not null default 0 check (position >= 0),
  added_by uuid references auth.users(id) on delete set null,
  added_at timestamptz not null default now(),
  unique (playlist_id, track_id)
);

create table if not exists public.liked_songs (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table if not exists public.saved_albums (
  user_id uuid not null references auth.users(id) on delete cascade,
  album_id uuid not null references public.albums(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, album_id)
);

create table if not exists public.saved_playlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, playlist_id)
);

create table if not exists public.followed_artists (
  user_id uuid not null references auth.users(id) on delete cascade,
  artist_id uuid not null references public.artists(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);

create table if not exists public.recently_played (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  context_type text check (context_type in ('album', 'playlist', 'artist', 'search', 'liked', 'home')),
  context_id text,
  played_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. INDEXES
-- ─────────────────────────────────────────────────────────────────────────────

create index if not exists idx_artists_genre on public.artists(primary_genre_id);
create index if not exists idx_artists_listeners on public.artists(monthly_listeners desc);
create index if not exists idx_albums_artist on public.albums(artist_id);
create index if not exists idx_albums_release on public.albums(release_date desc);
create index if not exists idx_tracks_album on public.tracks(album_id, track_number);
create index if not exists idx_tracks_artist on public.tracks(artist_id);
create index if not exists idx_tracks_genre on public.tracks(genre_id);
create index if not exists idx_tracks_play_count on public.tracks(play_count desc);
create index if not exists idx_playlists_owner on public.playlists(owner_id);
create index if not exists idx_playlists_featured on public.playlists(is_featured) where is_featured = true;
create index if not exists idx_playlist_tracks_playlist_pos on public.playlist_tracks(playlist_id, position);
create index if not exists idx_playlist_tracks_track on public.playlist_tracks(track_id);
create index if not exists idx_liked_songs_user_created on public.liked_songs(user_id, created_at desc);
create index if not exists idx_saved_albums_user on public.saved_albums(user_id, created_at desc);
create index if not exists idx_saved_playlists_user on public.saved_playlists(user_id, created_at desc);
create index if not exists idx_followed_artists_user on public.followed_artists(user_id, created_at desc);
create index if not exists idx_recently_played_user_time on public.recently_played(user_id, played_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. TRIGGERS (Private schema helper functions)
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists trg_playlists_updated_at on public.playlists;
create trigger trg_playlists_updated_at
  before update on public.playlists
  for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Listener'
  );
  insert into public.profiles (id, display_name)
  values (new.id, left(fallback_name, 60))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. GRANTS & ROW LEVEL SECURITY (RLS)
-- ─────────────────────────────────────────────────────────────────────────────

grant usage on schema public to anon, authenticated;

-- Public catalog tables: read-only for anon & authenticated
grant select on public.genres, public.artists, public.albums, public.tracks to anon, authenticated;

-- Playlists & playlist_tracks: public read, owner write
grant select on public.playlists, public.playlist_tracks to anon, authenticated;
grant insert, update, delete on public.playlists, public.playlist_tracks to authenticated;

-- Private user tables: authenticated only (filtered by RLS)
grant select, insert, update, delete on
  public.profiles,
  public.liked_songs,
  public.saved_albums,
  public.saved_playlists,
  public.followed_artists,
  public.recently_played
to authenticated;

-- Enable RLS on EVERY table
alter table public.genres enable row level security;
alter table public.artists enable row level security;
alter table public.albums enable row level security;
alter table public.tracks enable row level security;
alter table public.profiles enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.liked_songs enable row level security;
alter table public.saved_albums enable row level security;
alter table public.saved_playlists enable row level security;
alter table public.followed_artists enable row level security;
alter table public.recently_played enable row level security;

-- Catalog policies
drop policy if exists "genres_public_read" on public.genres;
create policy "genres_public_read" on public.genres for select to anon, authenticated using (true);

drop policy if exists "artists_public_read" on public.artists;
create policy "artists_public_read" on public.artists for select to anon, authenticated using (true);

drop policy if exists "albums_public_read" on public.albums;
create policy "albums_public_read" on public.albums for select to anon, authenticated using (true);

drop policy if exists "tracks_public_read" on public.tracks;
create policy "tracks_public_read" on public.tracks for select to anon, authenticated using (true);

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Playlists policies
drop policy if exists "playlists_select_public_or_own" on public.playlists;
create policy "playlists_select_public_or_own" on public.playlists
  for select to anon, authenticated
  using (is_public = true or (owner_id is not null and owner_id = (select auth.uid())));

drop policy if exists "playlists_insert_own" on public.playlists;
create policy "playlists_insert_own" on public.playlists
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "playlists_update_own" on public.playlists;
create policy "playlists_update_own" on public.playlists
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "playlists_delete_own" on public.playlists;
create policy "playlists_delete_own" on public.playlists
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Playlist tracks policies
drop policy if exists "playlist_tracks_select_visible" on public.playlist_tracks;
create policy "playlist_tracks_select_visible" on public.playlist_tracks
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and (p.is_public = true or (p.owner_id is not null and p.owner_id = (select auth.uid())))
    )
  );

drop policy if exists "playlist_tracks_insert_own" on public.playlist_tracks;
create policy "playlist_tracks_insert_own" on public.playlist_tracks
  for insert to authenticated
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.owner_id = (select auth.uid())
    )
  );

drop policy if exists "playlist_tracks_update_own" on public.playlist_tracks;
create policy "playlist_tracks_update_own" on public.playlist_tracks
  for update to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.owner_id = (select auth.uid())
    )
  );

drop policy if exists "playlist_tracks_delete_own" on public.playlist_tracks;
create policy "playlist_tracks_delete_own" on public.playlist_tracks
  for delete to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_tracks.playlist_id
        and p.owner_id = (select auth.uid())
    )
  );

-- Liked songs policies
drop policy if exists "liked_songs_own_all" on public.liked_songs;
create policy "liked_songs_select_own" on public.liked_songs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "liked_songs_insert_own" on public.liked_songs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "liked_songs_delete_own" on public.liked_songs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Saved albums policies
create policy "saved_albums_select_own" on public.saved_albums
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "saved_albums_insert_own" on public.saved_albums
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "saved_albums_delete_own" on public.saved_albums
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Saved playlists policies
create policy "saved_playlists_select_own" on public.saved_playlists
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "saved_playlists_insert_own" on public.saved_playlists
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "saved_playlists_delete_own" on public.saved_playlists
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Followed artists policies
create policy "followed_artists_select_own" on public.followed_artists
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "followed_artists_insert_own" on public.followed_artists
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "followed_artists_delete_own" on public.followed_artists
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Recently played policies
create policy "recently_played_select_own" on public.recently_played
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "recently_played_insert_own" on public.recently_played
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "recently_played_delete_own" on public.recently_played
  for delete to authenticated using ((select auth.uid()) = user_id);
