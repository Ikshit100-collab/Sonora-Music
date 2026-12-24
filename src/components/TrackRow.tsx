import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  Heart,
  MoreHorizontal,
  ListPlus,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Disc3,
  User,
  GripVertical,
} from 'lucide-react';
import type { Track } from '../types/music';
import { formatDuration, formatPlays, getArtistLine } from '../lib/format';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';

export type TrackRowVariant = 'playlist' | 'album' | 'popular';

interface TrackRowProps {
  track: Track;
  index: number;
  variant?: TrackRowVariant;
  compact?: boolean;
  onPlay: () => void;
  showArt?: boolean;
  canEditPlaylist?: boolean;
  onRemoveFromPlaylist?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
}

export function TrackRow({
  track,
  index,
  variant = 'playlist',
  compact = false,
  onPlay,
  showArt = true,
  canEditPlaylist = false,
  onRemoveFromPlaylist,
  onMoveUp,
  onMoveDown,
  isFirst = false,
  isLast = false,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
}: TrackRowProps) {
  const { currentTrack, isPlaying, addToQueue } = usePlayer();
  const { likedSongIds, toggleLikeTrack, userPlaylists, addTrackToPlaylist } = useLibrary();

  const [menuOpen, setMenuOpen] = useState(false);
  const [playlistSubOpen, setPlaylistSubOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isCurrent = currentTrack?.id === track.id;
  const isCurrentPlaying = isCurrent && isPlaying;
  const isLiked = likedSongIds.has(track.id);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setPlaylistSubOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setPlaylistSubOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const gridClass =
    variant === 'album'
      ? 'track-grid-album'
      : variant === 'popular'
        ? 'track-grid-popular'
        : 'track-grid-playlist';

  return (
    <div
      role="row"
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDoubleClick={onPlay}
      className={`${gridClass} group relative rounded px-3 transition-colors duration-150 hover:bg-white/10 ${compact ? 'h-10' : 'h-14'} ${isCurrent ? 'bg-white/[0.06]' : ''}`}
    >
      {/* Index / Play Toggle / Equalizer */}
      <div className="flex items-center justify-center text-sm text-[#b3b3b3] tabular-nums">
        {isCurrentPlaying ? (
          <button
            type="button"
            onClick={onPlay}
            aria-label={`Pause ${track.title}`}
            className="flex h-6 w-6 items-center justify-center"
          >
            <span className="flex h-3.5 items-end gap-[2px] group-hover:hidden">
              <span className="eq-bar" />
              <span className="eq-bar" />
              <span className="eq-bar" />
            </span>
            <Pause className="hidden h-4 w-4 fill-white text-white group-hover:block" />
          </button>
        ) : (
          <>
            <span className={`group-hover:hidden flex items-center gap-0.5 ${isCurrent ? 'font-semibold text-[var(--accent)]' : ''}`}>
              {draggable && <GripVertical className="hidden h-3 w-3 text-[#7c7c7c] sm:inline" />}
              {index + 1}
            </span>
            <button
              type="button"
              onClick={onPlay}
              aria-label={`Play ${track.title}`}
              className="hidden h-6 w-6 items-center justify-center text-white group-hover:flex"
            >
              <Play className="h-4 w-4 translate-x-[1px] fill-current" />
            </button>
          </>
        )}
      </div>

      {/* Title + Art + Artist */}
      <div className="flex min-w-0 items-center gap-3">
        {showArt && !compact && (
          <img
            src={track.album?.cover_url || '/artwork/neon-horizon.jpg'}
            alt={track.album?.title || track.title}
            onError={(e) => {
              if (!e.currentTarget.dataset.fb) {
                e.currentTarget.dataset.fb = '1';
                e.currentTarget.src = '/artwork/neon-horizon.jpg';
              }
            }}
            className="h-10 w-10 shrink-0 rounded object-cover"
          />
        )}
        <div className="min-w-0">
          <div className={`truncate text-[15px] font-medium ${isCurrent ? 'text-[var(--accent)]' : 'text-white'}`}>
            {track.title}
          </div>
          {!compact && (
            <div className="flex items-center gap-1.5 truncate text-[13px] text-[#b3b3b3] group-hover:text-white/85">
              {track.explicit && (
                <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] bg-[#b3b3b3]/85 text-[9px] font-bold text-black">
                  E
                </span>
              )}
              {track.source === 'audius' || track.source === 'bhariya' || track.source === 'jamendo' ? (
                <span className="truncate">{getArtistLine(track.artist?.name, track.featuring)}</span>
              ) : track.artist ? (
                <Link
                  to={`/artist/${track.artist.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="truncate hover:underline"
                >
                  {getArtistLine(track.artist.name, track.featuring)}
                </Link>
              ) : (
                <span className="truncate">{getArtistLine(undefined, track.featuring)}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Plays column */}
      {(variant === 'playlist' || variant === 'popular') && (
        <div className="col-plays truncate text-right text-sm text-[#b3b3b3] tabular-nums group-hover:text-white">
          {track.play_count > 0 ? formatPlays(track.play_count) : '—'}
        </div>
      )}

      {/* Album column */}
      {variant === 'playlist' && (
        <div className="col-album truncate text-sm text-[#b3b3b3] group-hover:text-white">
          {track.album ? (
            <Link
              to={`/album/${track.album.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="hover:underline"
            >
              {track.album.title}
            </Link>
          ) : (
            '—'
          )}
        </div>
      )}

      {/* Right Actions: Like + Duration + More menu */}
      <div className="relative flex items-center justify-end gap-2.5" ref={menuRef}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleLikeTrack(track);
          }}
          aria-label={isLiked ? `Remove ${track.title} from Liked Songs` : `Save ${track.title} to Liked Songs`}
          className={`rounded-full p-1 transition ${isLiked ? 'text-[var(--accent)] opacity-100' : 'text-[#b3b3b3] opacity-0 hover:text-white group-hover:opacity-100 focus:opacity-100'}`}
        >
          <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
        </button>

        <span className="w-10 text-right font-mono text-xs text-[#b3b3b3] tabular-nums">
          {formatDuration(track.duration_seconds)}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((o) => !o);
            setPlaylistSubOpen(false);
          }}
          aria-label={`More options for ${track.title}`}
          className={`rounded-full p-1 text-[#b3b3b3] transition hover:text-white ${menuOpen ? 'opacity-100 text-white' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'}`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="animate-pop-in absolute right-0 top-10 z-50 w-56 rounded-md border border-white/10 bg-[#282828] p-1 text-sm text-[#e5e5e5] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              role="menuitem"
              onClick={() => { addToQueue(track); setMenuOpen(false); }}
              className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left hover:bg-white/10"
            >
              <ListPlus className="h-4 w-4 text-[#b3b3b3]" />
              Add to queue
            </button>

            <button
              role="menuitem"
              onClick={() => { toggleLikeTrack(track); setMenuOpen(false); }}
              className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left hover:bg-white/10"
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[#b3b3b3]'}`} />
              {isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            </button>

            <div className="relative">
              <button
                role="menuitem"
                onClick={() => setPlaylistSubOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2.5 rounded px-2.5 py-2 text-left hover:bg-white/10"
              >
                <span className="flex items-center gap-2.5">
                  <Plus className="h-4 w-4 text-[#b3b3b3]" />
                  Add to playlist
                </span>
                <span className="text-xs text-[#7c7c7c]">▸</span>
              </button>
              {playlistSubOpen && (
                <div className="mt-1 max-h-44 overflow-y-auto rounded border border-white/10 bg-[#1f1f1f] p-1">
                  {userPlaylists.length === 0 ? (
                    <div className="px-2.5 py-2 text-xs text-[#999]">Create a playlist first</div>
                  ) : (
                    userPlaylists.map((pl) => (
                      <button
                        key={pl.id}
                        onClick={async () => {
                          await addTrackToPlaylist(pl.id, track.id);
                          setMenuOpen(false);
                          setPlaylistSubOpen(false);
                        }}
                        className="flex w-full truncate rounded px-2.5 py-1.5 text-left text-xs text-white hover:bg-white/10"
                      >
                        {pl.title}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {track.source !== 'audius' && track.source !== 'bhariya' && track.source !== 'jamendo' && track.artist && (
              <Link
                role="menuitem"
                to={`/artist/${track.artist.slug}`}
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 hover:bg-white/10"
              >
                <User className="h-4 w-4 text-[#b3b3b3]" />
                Go to artist
              </Link>
            )}

            {track.source !== 'audius' && track.source !== 'bhariya' && track.source !== 'jamendo' && track.album && (
              <Link
                role="menuitem"
                to={`/album/${track.album.slug}`}
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 hover:bg-white/10"
              >
                <Disc3 className="h-4 w-4 text-[#b3b3b3]" />
                Go to album
              </Link>
            )}

            {canEditPlaylist && (
              <>
                <div className="my-1 border-t border-white/10" />
                {onMoveUp && !isFirst && (
                  <button
                    role="menuitem"
                    onClick={() => { onMoveUp(); setMenuOpen(false); }}
                    className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left hover:bg-white/10"
                  >
                    <ArrowUp className="h-4 w-4 text-[#b3b3b3]" />
                    Move up
                  </button>
                )}
                {onMoveDown && !isLast && (
                  <button
                    role="menuitem"
                    onClick={() => { onMoveDown(); setMenuOpen(false); }}
                    className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left hover:bg-white/10"
                  >
                    <ArrowDown className="h-4 w-4 text-[#b3b3b3]" />
                    Move down
                  </button>
                )}
                {onRemoveFromPlaylist && (
                  <button
                    role="menuitem"
                    onClick={() => { onRemoveFromPlaylist(); setMenuOpen(false); }}
                    className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[#f3727f] hover:bg-white/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove from playlist
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
