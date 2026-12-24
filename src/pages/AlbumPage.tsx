import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, Pause, Shuffle, Plus, Check, Clock, List, AlignJustify, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { TrackRow } from '../components/TrackRow';
import { formatLongDate, formatReleaseYear, formatTotalDuration } from '../lib/format';

export function AlbumPage() {
  const { slug } = useParams<{ slug: string }>();
  const { albums, tracks, savedAlbumIds, toggleSaveAlbum } = useLibrary();
  const { playTrack, context, isPlaying, toggleShuffle } = usePlayer();
  const { compactMode } = useAuth();

  const [compact, setCompact] = useState(compactMode);
  const [artModal, setArtModal] = useState(false);

  const album = albums.find((al) => al.slug === slug || al.id === slug);
  if (!album) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Album not found</h1>
        <Link to="/" className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-bold text-black">Back home</Link>
      </div>
    );
  }

  const albumTracks = tracks
    .filter((t) => t.album_id === album.id)
    .sort((a, b) => a.track_number - b.track_number);

  const totalDuration = albumTracks.reduce((acc, t) => acc + t.duration_seconds, 0);
  const isSaved = savedAlbumIds.has(album.id);
  const isAlbumPlaying = context?.type === 'album' && context.id === album.id && isPlaying;
  const titleClass = album.title.length > 18 ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-5xl sm:text-6xl lg:text-7xl';

  return (
    <div className="pb-16">
      {/* Dynamic Dominant-Color Header */}
      <div
        className="flex flex-col items-start gap-6 px-6 pb-6 pt-12 sm:flex-row sm:items-end"
        style={{
          background: `linear-gradient(180deg, ${album.dominant_color} 0%, rgba(18,18,18,0.6) 100%)`,
        }}
      >
        <button
          type="button"
          onClick={() => setArtModal(true)}
          aria-label="View album artwork"
          className="h-44 w-44 shrink-0 overflow-hidden rounded-md shadow-[0_12px_36px_rgba(0,0,0,0.55)] transition hover:scale-[1.02] sm:h-52 sm:w-52"
        >
          <img src={album.cover_url} alt={album.title} className="h-full w-full object-cover" />
        </button>

        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-widest text-white/90">{album.album_type}</div>
          <h1 className={`mt-2 font-display font-extrabold tracking-tight text-white ${titleClass}`}>
            {album.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-1.5 text-sm text-white/90">
            {album.artist && (
              <>
                <img src={album.artist.image_url} alt="" className="h-6 w-6 rounded-full object-cover" />
                <Link to={`/artist/${album.artist.slug}`} className="font-bold hover:underline">
                  {album.artist.name}
                </Link>
                <span className="text-white/60">·</span>
              </>
            )}
            <span>{formatReleaseYear(album.release_date)}</span>
            <span className="text-white/60">·</span>
            <span>{albumTracks.length} {albumTracks.length === 1 ? 'song' : 'songs'},</span>
            <span className="text-white/70">{formatTotalDuration(totalDuration)}</span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 px-6 py-5"
        style={{
          background: `linear-gradient(180deg, ${album.dominant_color}40 0%, #121212 100%)`,
        }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (albumTracks.length) {
                playTrack(albumTracks[0], albumTracks, { type: 'album', id: album.id, name: album.title });
              }
            }}
            aria-label={`Play ${album.title}`}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] shadow-xl transition hover:scale-105 hover:bg-[var(--accent-hover)]"
          >
            {isAlbumPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 translate-x-[1px] fill-current" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (albumTracks.length) {
                toggleShuffle();
                const pick = albumTracks[Math.floor(Math.random() * albumTracks.length)];
                playTrack(pick, albumTracks, { type: 'album', id: album.id, name: album.title });
              }
            }}
            aria-label="Shuffle play"
            className="rounded-full p-2 text-[#b3b3b3] transition hover:scale-105 hover:text-white"
          >
            <Shuffle className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={() => toggleSaveAlbum(album)}
            aria-label={isSaved ? 'Remove album from Library' : 'Save album to Library'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition hover:scale-105 ${isSaved ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]' : 'border-white/40 text-[#b3b3b3] hover:border-white hover:text-white'}`}
          >
            {isSaved ? <Check className="h-5 w-5 stroke-[2.6]" /> : <Plus className="h-5 w-5" />}
          </button>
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

      {/* Tracklist Table */}
      <div className="px-4 sm:px-6">
        <div className="track-grid-album mb-2 border-b border-white/10 px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-[#b3b3b3]">
          <div className="text-center">#</div>
          <div>Title</div>
          <div className="flex justify-end pr-8">
            <Clock className="h-4 w-4" />
          </div>
        </div>

        <div className="space-y-0.5">
          {albumTracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              index={i}
              variant="album"
              showArt={false}
              compact={compact}
              onPlay={() => playTrack(t, albumTracks, { type: 'album', id: album.id, name: album.title })}
            />
          ))}
        </div>

        {/* Release & Copyright Footer */}
        <div className="mt-10 border-t border-white/5 pt-5 text-xs text-[#9e9e9e]">
          <div className="font-medium text-white/80">{formatLongDate(album.release_date)}</div>
          <div className="mt-1">{album.label}</div>
          <div className="mt-0.5">{album.copyright_text}</div>
        </div>
      </div>

      {/* Full Artwork Modal */}
      {artModal && (
        <div
          className="animate-fade-in fixed inset-0 z-[1100] flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
          onClick={() => setArtModal(false)}
        >
          <div className="relative max-w-lg" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setArtModal(false)}
              aria-label="Close artwork"
              className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#242424] text-white hover:bg-[#333]"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={album.cover_url} alt={album.title} className="w-full rounded-xl shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}
