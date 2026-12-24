import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Album, Artist, Genre, PlayContext, Playlist, RecentlyPlayedItem, Track } from '../types/music';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface LibraryContextValue {
  // Public catalog (loaded once, shared across pages)
  genres: Genre[];
  artists: Artist[];
  albums: Album[];
  tracks: Track[];
  featuredPlaylists: Playlist[];
  catalogLoading: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;

  // User library state (synced with Supabase when signed in)
  likedSongIds: Set<string>;
  savedAlbumIds: Set<string>;
  savedPlaylistIds: Set<string>;
  followedArtistIds: Set<string>;
  userPlaylists: Playlist[];
  recentlyPlayed: RecentlyPlayedItem[];
  libraryLoading: boolean;

  // Actions
  toggleLikeTrack: (track: Track) => Promise<void>;
  toggleSaveAlbum: (album: Album) => Promise<void>;
  toggleSavePlaylist: (playlist: Playlist) => Promise<void>;
  toggleFollowArtist: (artist: Artist) => Promise<void>;
  recordPlay: (track: Track, context?: PlayContext | null) => Promise<void>;

  // Playlist CRUD
  createPlaylist: (input: { title: string; description?: string; dominant_color?: string; is_public?: boolean }) => Promise<Playlist | null>;
  updatePlaylist: (id: string, patch: Partial<Pick<Playlist, 'title' | 'description' | 'dominant_color' | 'cover_url' | 'is_public'>>) => Promise<Playlist | null>;
  deletePlaylist: (id: string) => Promise<boolean>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<boolean>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<boolean>;
  reorderPlaylistTracks: (playlistId: string, orderedTrackIds: string[]) => Promise<boolean>;
  refreshUserLibrary: () => Promise<void>;

  // Helper lookup
  getTrackById: (id: string) => Track | undefined;
  getArtistBySlug: (slug: string) => Artist | undefined;
  getAlbumBySlug: (slug: string) => Album | undefined;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export const PLAYLIST_COLORS = [
  '#0d4a3a', '#1e3a5f', '#4c1d95', '#7c244f', '#7c3a1d', '#73141d', '#115e59', '#374151',
];

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [genres, setGenres] = useState<Genre[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [featuredPlaylists, setFeaturedPlaylists] = useState<Playlist[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [likedSongIds, setLikedSongIds] = useState<Set<string>>(new Set());
  const [savedAlbumIds, setSavedAlbumIds] = useState<Set<string>>(new Set());
  const [savedPlaylistIds, setSavedPlaylistIds] = useState<Set<string>>(new Set());
  const [followedArtistIds, setFollowedArtistIds] = useState<Set<string>>(new Set());
  const [userPlaylists, setUserPlaylists] = useState<Playlist[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<RecentlyPlayedItem[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [gRes, aRes, alRes, tRes, pRes] = await Promise.all([
        supabase.from('genres').select('*').order('sort_order', { ascending: true }),
        supabase.from('artists').select('*').order('monthly_listeners', { ascending: false }),
        supabase.from('albums').select('*').order('release_date', { ascending: false }),
        supabase.from('tracks').select('*').order('play_count', { ascending: false }),
        supabase.from('playlists').select('*').eq('is_featured', true).order('saves_count', { ascending: false }),
      ]);

      const firstErr = gRes.error || aRes.error || alRes.error || tRes.error || pRes.error;
      if (firstErr) throw new Error(firstErr.message);

      const gList = (gRes.data ?? []) as Genre[];
      const aList = (aRes.data ?? []) as Artist[];
      const alRaw = (alRes.data ?? []) as Album[];
      const tRaw = (tRes.data ?? []) as Track[];

      const genreMap = new Map(gList.map((g) => [g.id, g]));
      const artistMap = new Map(aList.map((a) => [a.id, a]));
      const alList = alRaw.map((al) => ({ ...al, artist: artistMap.get(al.artist_id) }));
      const albumMap = new Map(alList.map((al) => [al.id, al]));
      const tList = tRaw.map((t) => ({
        ...t,
        artist: artistMap.get(t.artist_id),
        album: albumMap.get(t.album_id),
        genre: t.genre_id ? genreMap.get(t.genre_id) : undefined,
      }));

      setGenres(gList);
      setArtists(aList);
      setAlbums(alList);
      setTracks(tList);
      setFeaturedPlaylists((pRes.data ?? []) as Playlist[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load catalog.';
      setCatalogError(msg);
      showToast('Failed to load music catalog', 'error');
    } finally {
      setCatalogLoading(false);
    }
  }, [showToast]);

  const refreshUserLibrary = useCallback(async () => {
    if (!user) {
      setLikedSongIds(new Set());
      setSavedAlbumIds(new Set());
      setSavedPlaylistIds(new Set());
      setFollowedArtistIds(new Set());
      setUserPlaylists([]);
      // Load local guest recently played if any
      try {
        const raw = localStorage.getItem('sonora_guest_recent');
        setRecentlyPlayed(raw ? JSON.parse(raw) : []);
      } catch {
        setRecentlyPlayed([]);
      }
      return;
    }

    setLibraryLoading(true);
    try {
      const [likedRes, albRes, plSavedRes, followRes, myPlRes, recentRes] = await Promise.all([
        supabase.from('liked_songs').select('track_id').eq('user_id', user.id),
        supabase.from('saved_albums').select('album_id').eq('user_id', user.id),
        supabase.from('saved_playlists').select('playlist_id').eq('user_id', user.id),
        supabase.from('followed_artists').select('artist_id').eq('user_id', user.id),
        supabase.from('playlists').select('*').eq('owner_id', user.id).order('updated_at', { ascending: false }),
        supabase.from('recently_played').select('*').eq('user_id', user.id).order('played_at', { ascending: false }).limit(30),
      ]);

      setLikedSongIds(new Set((likedRes.data ?? []).map((r) => r.track_id)));
      setSavedAlbumIds(new Set((albRes.data ?? []).map((r) => r.album_id)));
      setSavedPlaylistIds(new Set((plSavedRes.data ?? []).map((r) => r.playlist_id)));
      setFollowedArtistIds(new Set((followRes.data ?? []).map((r) => r.artist_id)));
      setUserPlaylists((myPlRes.data ?? []) as Playlist[]);
      setRecentlyPlayed((recentRes.data ?? []) as RecentlyPlayedItem[]);
    } catch (err) {
      console.error('[Sonora] Library sync error:', err);
    } finally {
      setLibraryLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    refreshUserLibrary();
  }, [refreshUserLibrary]);

  const toggleLikeTrack = useCallback(async (track: Track) => {
    if (track.source === 'bhariya' || track.source === 'audius' || track.source === 'jamendo') {
      showToast('Live external streams cannot be saved to Liked Songs yet.', 'info');
      return;
    }
    if (!user) {
      openAuthModal('login', 'Sign in to save tracks to your Liked Songs.');
      return;
    }
    const isLiked = likedSongIds.has(track.id);
    setLikedSongIds((prev) => {
      const next = new Set(prev);
      if (isLiked) next.delete(track.id);
      else next.add(track.id);
      return next;
    });
    const res = isLiked
      ? await supabase.from('liked_songs').delete().eq('user_id', user.id).eq('track_id', track.id)
      : await supabase.from('liked_songs').insert({ user_id: user.id, track_id: track.id });

    if (res.error) {
      // Revert optimistic update
      setLikedSongIds((prev) => {
        const next = new Set(prev);
        if (isLiked) next.add(track.id);
        else next.delete(track.id);
        return next;
      });
      showToast(res.error.message, 'error');
      return;
    }
    showToast(isLiked ? 'Removed from Liked Songs' : 'Added to Liked Songs');
  }, [likedSongIds, openAuthModal, showToast, user]);

  const toggleSaveAlbum = useCallback(async (album: Album) => {
    if (!user) {
      openAuthModal('login', 'Sign in to save albums to Your Library.');
      return;
    }
    const isSaved = savedAlbumIds.has(album.id);
    setSavedAlbumIds((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(album.id);
      else next.add(album.id);
      return next;
    });
    const res = isSaved
      ? await supabase.from('saved_albums').delete().eq('user_id', user.id).eq('album_id', album.id)
      : await supabase.from('saved_albums').insert({ user_id: user.id, album_id: album.id });

    if (res.error) {
      setSavedAlbumIds((prev) => {
        const next = new Set(prev);
        if (isSaved) next.add(album.id);
        else next.delete(album.id);
        return next;
      });
      showToast(res.error.message, 'error');
      return;
    }
    showToast(isSaved ? `Removed "${album.title}" from Library` : `Saved "${album.title}" to Library`);
  }, [openAuthModal, savedAlbumIds, showToast, user]);

  const toggleSavePlaylist = useCallback(async (playlist: Playlist) => {
    if (!user) {
      openAuthModal('login', 'Sign in to save playlists to Your Library.');
      return;
    }
    const isSaved = savedPlaylistIds.has(playlist.id);
    setSavedPlaylistIds((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(playlist.id);
      else next.add(playlist.id);
      return next;
    });
    const res = isSaved
      ? await supabase.from('saved_playlists').delete().eq('user_id', user.id).eq('playlist_id', playlist.id)
      : await supabase.from('saved_playlists').insert({ user_id: user.id, playlist_id: playlist.id });

    if (res.error) {
      setSavedPlaylistIds((prev) => {
        const next = new Set(prev);
        if (isSaved) next.add(playlist.id);
        else next.delete(playlist.id);
        return next;
      });
      showToast(res.error.message, 'error');
      return;
    }
    showToast(isSaved ? `Removed "${playlist.title}" from Library` : `Saved "${playlist.title}" to Library`);
  }, [openAuthModal, savedPlaylistIds, showToast, user]);

  const toggleFollowArtist = useCallback(async (artist: Artist) => {
    if (!user) {
      openAuthModal('login', 'Sign in to follow artists.');
      return;
    }
    const isFollowing = followedArtistIds.has(artist.id);
    setFollowedArtistIds((prev) => {
      const next = new Set(prev);
      if (isFollowing) next.delete(artist.id);
      else next.add(artist.id);
      return next;
    });
    const res = isFollowing
      ? await supabase.from('followed_artists').delete().eq('user_id', user.id).eq('artist_id', artist.id)
      : await supabase.from('followed_artists').insert({ user_id: user.id, artist_id: artist.id });

    if (res.error) {
      setFollowedArtistIds((prev) => {
        const next = new Set(prev);
        if (isFollowing) next.add(artist.id);
        else next.delete(artist.id);
        return next;
      });
      showToast(res.error.message, 'error');
      return;
    }
    showToast(isFollowing ? `Unfollowed ${artist.name}` : `Following ${artist.name}`);
  }, [followedArtistIds, openAuthModal, showToast, user]);

  const recordPlay = useCallback(async (track: Track, context?: PlayContext | null) => {
    const newItem: RecentlyPlayedItem = {
      id: `${Date.now()}`,
      track_id: track.id,
      context_type: context?.type ?? 'home',
      context_id: context?.id ?? null,
      played_at: new Date().toISOString(),
    };
    setRecentlyPlayed((prev) => {
      const filtered = prev.filter((item) => item.track_id !== track.id);
      const next = [newItem, ...filtered].slice(0, 30);
      if (!user) {
        try { localStorage.setItem('sonora_guest_recent', JSON.stringify(next)); } catch {}
      }
      return next;
    });

    if (user) {
      await supabase.from('recently_played').insert({
        user_id: user.id,
        track_id: track.id,
        context_type: context?.type ?? 'home',
        context_id: context?.id ?? null,
      });
    }
  }, [user]);

  const createPlaylist = useCallback(async (input: { title: string; description?: string; dominant_color?: string; is_public?: boolean }) => {
    if (!user) {
      openAuthModal('login', 'Sign in to create and save playlists.');
      return null;
    }
    const color = input.dominant_color || PLAYLIST_COLORS[userPlaylists.length % PLAYLIST_COLORS.length];
    const { data, error } = await supabase
      .from('playlists')
      .insert({
        owner_id: user.id,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        dominant_color: color,
        is_public: input.is_public ?? true,
        is_featured: false,
      })
      .select('*')
      .single();

    if (error) {
      showToast(error.message, 'error');
      return null;
    }
    const created = data as Playlist;
    setUserPlaylists((prev) => [created, ...prev]);
    showToast(`Created "${created.title}"`);
    return created;
  }, [openAuthModal, showToast, user, userPlaylists.length]);

  const updatePlaylist = useCallback(async (id: string, patch: Partial<Playlist>) => {
    if (!user) return null;
    const { data, error } = await supabase
      .from('playlists')
      .update(patch)
      .eq('id', id)
      .eq('owner_id', user.id)
      .select('*')
      .single();
    if (error) {
      showToast(error.message, 'error');
      return null;
    }
    const updated = data as Playlist;
    setUserPlaylists((prev) => prev.map((p) => (p.id === id ? updated : p)));
    showToast('Playlist updated');
    return updated;
  }, [showToast, user]);

  const deletePlaylist = useCallback(async (id: string) => {
    if (!user) return false;
    const { error } = await supabase.from('playlists').delete().eq('id', id).eq('owner_id', user.id);
    if (error) {
      showToast(error.message, 'error');
      return false;
    }
    setUserPlaylists((prev) => prev.filter((p) => p.id !== id));
    showToast('Playlist deleted', 'info');
    return true;
  }, [showToast, user]);

  const addTrackToPlaylist = useCallback(async (playlistId: string, trackId: string) => {
    if (!user) {
      openAuthModal('login', 'Sign in to add tracks to playlists.');
      return false;
    }
    const { data: existing } = await supabase
      .from('playlist_tracks')
      .select('position')
      .eq('playlist_id', playlistId)
      .order('position', { ascending: false })
      .limit(1);

    const nextPos = existing && existing.length > 0 ? existing[0].position + 1 : 0;
    const { error } = await supabase.from('playlist_tracks').insert({
      playlist_id: playlistId,
      track_id: trackId,
      position: nextPos,
      added_by: user.id,
    });
    if (error) {
      if (error.code === '23505') {
        showToast('Track is already in that playlist', 'info');
      } else {
        showToast(error.message, 'error');
      }
      return false;
    }
    showToast('Added to playlist');
    return true;
  }, [openAuthModal, showToast, user]);

  const removeTrackFromPlaylist = useCallback(async (playlistId: string, trackId: string) => {
    if (!user) return false;
    const { error } = await supabase
      .from('playlist_tracks')
      .delete()
      .eq('playlist_id', playlistId)
      .eq('track_id', trackId);
    if (error) {
      showToast(error.message, 'error');
      return false;
    }
    showToast('Removed from playlist', 'info');
    return true;
  }, [showToast, user]);

  const reorderPlaylistTracks = useCallback(async (playlistId: string, orderedTrackIds: string[]) => {
    if (!user) return false;
    try {
      await Promise.all(
        orderedTrackIds.map((trackId, index) =>
          supabase
            .from('playlist_tracks')
            .update({ position: index })
            .eq('playlist_id', playlistId)
            .eq('track_id', trackId)
        )
      );
      return true;
    } catch (err) {
      showToast('Failed to save track order', 'error');
      return false;
    }
  }, [showToast, user]);

  const getTrackById = useCallback((id: string) => tracks.find((t) => t.id === id), [tracks]);
  const getArtistBySlug = useCallback((slug: string) => artists.find((a) => a.slug === slug || a.id === slug), [artists]);
  const getAlbumBySlug = useCallback((slug: string) => albums.find((al) => al.slug === slug || al.id === slug), [albums]);

  return (
    <LibraryContext.Provider
      value={{
        genres,
        artists,
        albums,
        tracks,
        featuredPlaylists,
        catalogLoading,
        catalogError,
        refreshCatalog,
        likedSongIds,
        savedAlbumIds,
        savedPlaylistIds,
        followedArtistIds,
        userPlaylists,
        recentlyPlayed,
        libraryLoading,
        toggleLikeTrack,
        toggleSaveAlbum,
        toggleSavePlaylist,
        toggleFollowArtist,
        recordPlay,
        createPlaylist,
        updatePlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        reorderPlaylistTracks,
        refreshUserLibrary,
        getTrackById,
        getArtistBySlug,
        getAlbumBySlug,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
