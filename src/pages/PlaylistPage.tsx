import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Play,
  Pause,
  Shuffle,
  Plus,
  Check,
  Clock,
  Pencil,
  Trash2,
  List,
  AlignJustify,
  Music2,
  Search,
  Loader2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackRow } from '../components/TrackRow';
import { PlaylistModal } from '../components/PlaylistModal';
import { formatPlays, formatTotalDuration } from '../lib/format';
import type { Playlist, Track } from '../types/music';

export function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, compactMode } = useAuth();
  const {
    tracks,
    savedPlaylistIds,
    toggleSavePlaylist,
    updatePlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTracks,
  } = useLibrary();
  const { playTrack, context, isPlaying, toggleShuffle } = usePlayer();

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [playlistTracks, setPlaylistTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compact, setCompact] = useState(compactMode);
  const [editOpen, setEditOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [addingIds, setAddingIds] = useState<Set<string>>(new Set());

  const loadPlaylist = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [plRes, ptRes] = await Promise.all([
        supabase.from('playlists').select('*').eq('id', id).maybeSingle(),
        supabase.from('playlist_tracks').select('track_id, position').eq('playlist_id', id).order('position', { ascending: true }),
      ]);
      if (plRes.error) throw new Error(plRes.error.message);
      if (!plRes.data) {
        setPlaylist(null);
        setLoading(false);
        return;
      }
      setPlaylist(plRes.data as Playlist);
      const trackMap = new Map(tracks.map((t) => [t.id, t]));
      const ordered = (ptRes.data ?? [])
        .map((r) => trackMap.get(r.track_id))
        .filter((t): t is Track => Boolean(t));
      setPlaylistTracks(ordered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load playlist.');
    } finally {
      setLoading(false);
    }
  }, [id, tracks]);

  useEffect(() => {
    if (tracks.length > 0) loadPlaylist();
  }, [loadPlaylist, tracks.length]);

  const isOwner = Boolean(user && playlist && playlist.owner_id === user.id);
  const isSaved = playlist ? savedPlaylistIds.has(playlist.id) : false;
  const isPlPlaying = context?.type === 'playlist' && context.id === playlist?.id && isPlaying;
  const totalSeconds = playlistTracks.reduce((sum, t) => sum + t.duration_seconds, 0);

  const handleReorder = async (fromIdx: number, toIdx: number) => {
    if (!playlist || fromIdx === toIdx || toIdx < 0 || toIdx >= playlistTracks.length) return;
    const next = [...playlistTracks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setPlaylistTracks(next);
    await reorderPlaylistTracks(playlist.id, next.map((t) => t.id));
  };

  const handleDrop = async (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    if (dragIdx === null) return;
    await handleReorder(dragIdx, targetIdx);
    setDragIdx(null);
  };

  const handleRemove = async (trackId: string) => {
    if (!playlist) return;
    const ok = await removeTrackFromPlaylist(playlist.id, trackId);
    if (ok) {
      setPlaylistTracks((prev) => prev.filter((t) => t.id !== trackId));
    }
  };

  const handleAddTrack = async (track: Track) => {
    if (!playlist || addingIds.has(track.id)) return;
    setAddingIds((prev) => { const n = new Set(prev); n.add(track.id); return n; });
    try {
      const ok = await addTrackToPlaylist(playlist.id, track.id);
      if (ok) {
        setPlaylistTracks((prev) => (prev.some((t) => t.id === track.id) ? prev : [...prev, track]));
      }
    } finally {
      setAddingIds((prev) => { const n = new Set(prev); n.delete(track.id); return n; });
    }
  };

  const handleDelete = async () => {
    if (!playlist) return;
    if (!window.confirm(`Delete playlist "${playlist.title}"? This cannot be undone.`)) return;
    const ok = await deletePlaylist(playlist.id);
    if (ok) navigate('/library');
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (error || !playlist) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-white">{error || 'Playlist not found'}</h1>
        <Link to="/" className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-bold text-black">Back home</Link>
      </div>
    );
  }

  const inPlaylistIds = new Set(playlistTracks.map((t) => t.id));
  const aq = addSearch.trim().toLowerCase();
  const addableTracks = tracks
    .filter((t) => !inPlaylistIds.has(t.id) && (!aq || t.title.toLowerCase().includes(aq) || t.artist?.name.toLowerCase().includes(aq)))
    .slice(0, aq ? 12 : 6);

  return (
    <div className="pb-16">
      {/* Header */}
      <div
        className="flex flex-col items-start gap-6 px-6 pb-6 pt-12 sm:flex-row sm:items-end"
        style={{
          background: `linear-gradient(180deg, ${playlist.dominant_color} 0%, rgba(18,18,18,0.6) 100%)`,
        }}
      >
        <div
          className="flex h-44 w-44 shrink-0 items-center justify-center overflow-hidden rounded-md shadow-[0_12px_36px_rgba(0,0,0,0.55)] sm:h-52 sm:w-52"
          style={{ background: `linear-gradient(135deg, ${playlist.dominant_color}, #181818)` }}
        >
          {playlist.cover_url ? (
            <img src={playlist.cover_url} alt={playlist.title} className="h-full w-full object-cover" />
          ) : (
            <Music2 className="h-16 w-16 text-white/75" />
          )}
        </div>

        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-widest text-white/90">
            {playlist.is_public ? 'Public Playlist' : 'Private Playlist'}
          </div>
          <h1
            onClick={() => isOwner && setEditOpen(true)}
            className={`mt-2 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl ${isOwner ? 'cursor-pointer hover:opacity-90' : ''}`}
          >
            {playlist.title}
          </h1>
          {playlist.description && <p className="mt-3 max-w-2xl text-sm text-white/80">{playlist.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm text-white/85">
            <span className="font-bold">{isOwner ? 'You' : 'Sonora'}</span>
            {playlist.saves_count > 0 && (
              <>
                <span className="text-white/50">·</span>
                <span>{formatPlays(playlist.saves_count)} saves</span>
              </>
            )}
            <span className="text-white/50">·</span>
            <span>{playlistTracks.length} {playlistTracks.length === 1 ? 'song' : 'songs'}{totalSeconds > 0 ? `, ${formatTotalDuration(totalSeconds)}` : ''}</span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 px-6 py-5"
        style={{
          background: `linear-gradient(180deg, ${playlist.dominant_color}40 0%, #121212 100%)`,
        }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={playlistTracks.length === 0}
            onClick={() => playTrack(playlistTracks[0], playlistTracks, { type: 'playlist', id: playlist.id, name: playlist.title })}
            aria-label={`Play ${playlist.title}`}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] shadow-xl transition hover:scale-105 hover:bg-[var(--accent-hover)] disabled:opacity-40"
          >
            {isPlPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 translate-x-[1px] fill-current" />}
          </button>

          <button
            type="button"
            disabled={playlistTracks.length === 0}
            onClick={() => {
              toggleShuffle();
              const pick = playlistTracks[Math.floor(Math.random() * playlistTracks.length)];
              playTrack(pick, playlistTracks, { type: 'playlist', id: playlist.id, name: playlist.title });
            }}
            aria-label="Shuffle play"
            className="rounded-full p-2 text-[#b3b3b3] transition hover:scale-105 hover:text-white disabled:opacity-40"
          >
            <Shuffle className="h-6 w-6" />
          </button>

          {!isOwner && (
            <button
              type="button"
              onClick={() => toggleSavePlaylist(playlist)}
              aria-label={isSaved ? 'Remove from Library' : 'Save to Library'}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition hover:scale-105 ${isSaved ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]' : 'border-white/40 text-[#b3b3b3] hover:border-white hover:text-white'}`}
            >
              {isSaved ? <Check className="h-5 w-5 stroke-[2.6]" /> : <Plus className="h-5 w-5" />}
            </button>
          )}

          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                aria-label="Edit playlist details"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-1.5 text-xs font-bold text-white transition hover:border-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={handleDelete}
                aria-label="Delete playlist"
                className="rounded-full p-2 text-[#b3b3b3] transition hover:bg-white/10 hover:text-[#f3727f]"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCompact((c) => !c)}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-[#b3b3b3] transition hover:text-white"
        >
          <span>{compact ? 'Compact' : 'List'}</span>
          {compact ? <AlignJustify className="h-4 w-4" /> : <List className="h-4 w-4" />}
        </button>
      </div>

      {/* Tracks */}
      <div className="px-4 sm:px-6">
        {playlistTracks.length > 0 ? (
          <>
            <div className="track-grid-playlist mb-2 border-b border-white/10 px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-[#b3b3b3]">
              <div className="text-center">#</div>
              <div>Title</div>
              <div className="col-plays text-right">Plays</div>
              <div className="col-album">Album</div>
              <div className="flex justify-end pr-8">
                <Clock className="h-4 w-4" />
              </div>
            </div>

            <div className="space-y-0.5">
              {playlistTracks.map((t, i) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  index={i}
                  variant="playlist"
                  compact={compact}
                  canEditPlaylist={isOwner}
                  isFirst={i === 0}
                  isLast={i === playlistTracks.length - 1}
                  draggable={isOwner}
                  onDragStart={() => setDragIdx(i)}
                  onDragOver={(e) => { if (isOwner) e.preventDefault(); }}
                  onDrop={(e) => handleDrop(e, i)}
                  onMoveUp={() => handleReorder(i, i - 1)}
                  onMoveDown={() => handleReorder(i, i + 1)}
                  onRemoveFromPlaylist={() => handleRemove(t.id)}
                  onPlay={() => playTrack(t, playlistTracks, { type: 'playlist', id: playlist.id, name: playlist.title })}
                />
              ))}
            </div>
            {isOwner && (
              <p className="mt-3 px-3 text-xs text-[#7c7c7c]">
                Tip: Drag tracks or use the &ldquo;…&rdquo; menu to reorder and remove songs.
              </p>
            )}
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-white/15 py-12 text-center">
            <Music2 className="mx-auto mb-2 h-8 w-8 text-[#7c7c7c]" />
            <p className="text-sm font-medium text-white">This playlist is empty</p>
            <p className="mt-1 text-xs text-[#9e9e9e]">
              {isOwner ? 'Add songs below to start building your mix.' : 'No tracks have been added yet.'}
            </p>
          </div>
        )}

        {/* Inline Add Songs Picker (owner only) */}
        {isOwner && (
          <section className="mt-10 border-t border-white/10 pt-8">
            <h2 className="mb-3 font-display text-xl font-bold text-white">Let&apos;s find something for your playlist</h2>
            <div className="relative mb-4 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e9e9e]" />
              <input
                type="search"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder="Search songs or artists…"
                className="h-10 w-full rounded-md bg-[#242424] pl-9 pr-3 text-sm text-white placeholder-[#9e9e9e] focus:outline-none focus:ring-1 focus:ring-white/40"
              />
            </div>

            <div className="space-y-1">
              {addableTracks.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-md p-2 transition hover:bg-white/10">
                  <div className="flex min-w-0 items-center gap-3">
                    <img src={t.album?.cover_url || '/artwork/neon-horizon.jpg'} alt="" className="h-10 w-10 rounded object-cover" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{t.title}</div>
                      <div className="truncate text-xs text-[#b3b3b3]">{t.artist?.name}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={addingIds.has(t.id)}
                    onClick={() => handleAddTrack(t)}
                    className="shrink-0 rounded-full border border-white/30 px-4 py-1 text-xs font-bold text-white transition hover:scale-105 hover:border-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingIds.has(t.id) ? 'Adding…' : 'Add'}
                  </button>
                </div>
              ))}
              {addableTracks.length === 0 && (
                <p className="text-xs text-[#9e9e9e]">All matching songs are already in this playlist.</p>
              )}
            </div>
          </section>
        )}
      </div>

      <PlaylistModal
        open={editOpen}
        mode="edit"
        initial={playlist}
        onClose={() => setEditOpen(false)}
        onSubmit={async (data) => {
          const updated = await updatePlaylist(playlist.id, data);
          if (updated) setPlaylist(updated);
        }}
      />
    </div>
  );
}
