import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, Plus, Play, Clock, Disc3, Users, ListMusic, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { MediaCard } from '../components/MediaCard';
import { TrackRow } from '../components/TrackRow';
import { PlaylistModal } from '../components/PlaylistModal';

type LibTab = 'all' | 'liked' | 'playlists' | 'albums' | 'artists' | 'recent';

export function LibraryPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, openAuthModal, compactMode } = useAuth();
  const {
    tracks,
    albums,
    artists,
    featuredPlaylists,
    likedSongIds,
    savedAlbumIds,
    savedPlaylistIds,
    followedArtistIds,
    userPlaylists,
    recentlyPlayed,
    createPlaylist,
  } = useLibrary();
  const { playTrack } = usePlayer();

  const tab = (params.get('tab') as LibTab) || 'all';
  const [filterQuery, setFilterQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const setTab = (next: LibTab) => setParams(next === 'all' ? {} : { tab: next });

  const q = filterQuery.trim().toLowerCase();
  const likedTracks = tracks.filter((t) => likedSongIds.has(t.id) && (!q || t.title.toLowerCase().includes(q) || t.artist?.name.toLowerCase().includes(q)));
  const savedAlbums = albums.filter((a) => savedAlbumIds.has(a.id) && (!q || a.title.toLowerCase().includes(q)));
  const followedArtists = artists.filter((a) => followedArtistIds.has(a.id) && (!q || a.name.toLowerCase().includes(q)));
  const myPlaylists = userPlaylists.filter((p) => !q || p.title.toLowerCase().includes(q));
  const savedFeatured = featuredPlaylists.filter((p) => savedPlaylistIds.has(p.id) && (!q || p.title.toLowerCase().includes(q)));
  const allPlaylists = [...myPlaylists, ...savedFeatured];
  const recentTracks = recentlyPlayed
    .map((rp) => tracks.find((t) => t.id === rp.track_id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .filter((t) => !q || t.title.toLowerCase().includes(q));

  if (!user) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#1f1f1f]">
          <Lock className="h-7 w-7 text-[var(--accent)]" />
        </div>
        <h1 className="font-display text-3xl font-extrabold text-white">Your Library awaits</h1>
        <p className="mt-2 max-w-md text-sm text-[#b3b3b3]">
          Sign in or create a free Sonora account to save liked songs, albums, followed artists, and custom playlists to the cloud.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('signup', 'Create a free account to build your library.')}
            className="rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-bold text-[var(--accent-contrast)] transition hover:scale-105"
          >
            Sign up free
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="rounded-full border border-white/25 px-7 py-3 text-sm font-bold text-white transition hover:border-white"
          >
            Log in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pb-16 pt-5 sm:px-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">Your Library</h1>
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter your library…"
            className="h-9 w-48 rounded-full bg-[#1f1f1f] px-4 text-xs text-white placeholder-[#888] focus:bg-[#2a2a2a] focus:outline-none sm:w-56"
          />
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-contrast)] transition hover:scale-105"
          >
            <Plus className="h-4 w-4" />
            New playlist
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {([
          { id: 'all', label: 'All', icon: ListMusic },
          { id: 'liked', label: `Liked Songs (${likedSongIds.size})`, icon: Heart },
          { id: 'playlists', label: `Playlists (${allPlaylists.length})`, icon: ListMusic },
          { id: 'albums', label: `Albums (${savedAlbumIds.size})`, icon: Disc3 },
          { id: 'artists', label: `Artists (${followedArtistIds.size})`, icon: Users },
          { id: 'recent', label: 'Recently Played', icon: Clock },
        ] as { id: LibTab; label: string; icon: typeof Heart }[]).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${tab === item.id ? 'bg-white text-black' : 'bg-[#232323] text-white hover:bg-[#2f2f2f]'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Liked Songs Hero */}
      {(tab === 'all' || tab === 'liked') && (
        <section className="mb-8">
          <div className="mb-4 flex flex-col justify-between gap-4 rounded-xl bg-gradient-to-br from-[#450af5] via-[#2b1f7a] to-[#121212] p-6 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-white/80">Collection</span>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">Liked Songs</h2>
              <p className="mt-1 text-sm text-white/80">{likedTracks.length} {likedTracks.length === 1 ? 'track' : 'tracks'}</p>
            </div>
            {likedTracks.length > 0 && (
              <button
                type="button"
                onClick={() => playTrack(likedTracks[0], likedTracks, { type: 'liked', id: 'liked', name: 'Liked Songs' })}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] shadow-xl transition hover:scale-105"
                aria-label="Play Liked Songs"
              >
                <Play className="h-5 w-5 translate-x-[1px] fill-current" />
              </button>
            )}
          </div>

          {likedTracks.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">Hit the heart icon on any track to save it here.</p>
          ) : (
            <div className="space-y-0.5">
              {(tab === 'liked' ? likedTracks : likedTracks.slice(0, 6)).map((t, i) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  index={i}
                  variant="playlist"
                  compact={compactMode}
                  onPlay={() => playTrack(t, likedTracks, { type: 'liked', id: 'liked', name: 'Liked Songs' })}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Playlists */}
      {(tab === 'all' || tab === 'playlists') && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl font-bold text-white">Playlists</h2>
          {allPlaylists.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">No playlists yet. Click &ldquo;New playlist&rdquo; to create your first one.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {allPlaylists.map((pl) => (
                <MediaCard
                  key={pl.id}
                  to={`/playlist/${pl.id}`}
                  imageUrl={pl.cover_url}
                  title={pl.title}
                  subtitle={pl.owner_id === user.id ? 'Created by you' : 'Saved playlist'}
                  dominantColor={pl.dominant_color}
                  onPlay={() => navigate(`/playlist/${pl.id}`)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Saved Albums */}
      {(tab === 'all' || tab === 'albums') && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl font-bold text-white">Saved albums</h2>
          {savedAlbums.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">Save albums from any album page to find them here.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {savedAlbums.map((al) => {
                const list = tracks.filter((t) => t.album_id === al.id);
                return (
                  <MediaCard
                    key={al.id}
                    to={`/album/${al.slug}`}
                    imageUrl={al.cover_url}
                    title={al.title}
                    subtitle={al.artist?.name ?? ''}
                    onPlay={() => list.length && playTrack(list[0], list, { type: 'album', id: al.id, name: al.title })}
                  />
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Followed Artists */}
      {(tab === 'all' || tab === 'artists') && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl font-bold text-white">Followed artists</h2>
          {followedArtists.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">Follow your favorite artists to keep them pinned here.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {followedArtists.map((ar) => (
                <MediaCard
                  key={ar.id}
                  to={`/artist/${ar.slug}`}
                  imageUrl={ar.image_url}
                  title={ar.name}
                  subtitle="Artist"
                  circular
                  onPlay={() => {
                    const list = tracks.filter((t) => t.artist_id === ar.id);
                    if (list.length) playTrack(list[0], list, { type: 'artist', id: ar.id, name: ar.name });
                  }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Recently Played */}
      {tab === 'recent' && (
        <section>
          <h2 className="mb-3 font-display text-xl font-bold text-white">Recently played</h2>
          {recentTracks.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">Start listening to build your history.</p>
          ) : (
            <div className="space-y-0.5">
              {recentTracks.map((t, i) => (
                <TrackRow
                  key={`${t.id}-${i}`}
                  track={t}
                  index={i}
                  variant="playlist"
                  compact={compactMode}
                  onPlay={() => playTrack(t, recentTracks, { type: 'home', id: 'recent', name: 'Recently Played' })}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <PlaylistModal
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSubmit={async (data) => {
          const created = await createPlaylist(data);
          if (created) navigate(`/playlist/${created.id}`);
        }}
      />
    </div>
  );
}
