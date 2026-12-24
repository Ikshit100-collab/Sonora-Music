import React, { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Library, Plus, Heart, Music2, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { PlaylistModal } from './PlaylistModal';

type LibFilter = 'all' | 'playlists' | 'albums' | 'artists';

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();
  const {
    likedSongIds,
    userPlaylists,
    featuredPlaylists,
    savedPlaylistIds,
    albums,
    savedAlbumIds,
    artists,
    followedArtistIds,
    createPlaylist,
  } = useLibrary();

  const [width, setWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('sonora_sidebar_width'));
    return Number.isFinite(saved) && saved >= 220 && saved <= 420 ? saved : 300;
  });
  const [filter, setFilter] = useState<LibFilter>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const draggingRef = useRef(false);

  const onResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    draggingRef.current = true;
    const startX = e.clientX;
    const startW = width;
    const onMove = (ev: MouseEvent) => {
      if (!draggingRef.current) return;
      const next = Math.max(220, Math.min(420, startW + (ev.clientX - startX)));
      setWidth(next);
      localStorage.setItem('sonora_sidebar_width', String(next));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleOpenCreate = () => {
    if (!user) {
      openAuthModal('login', 'Sign in to create and organize your playlists.');
      return;
    }
    setCreateOpen(true);
  };

  const savedPlaylists = featuredPlaylists.filter((p) => savedPlaylistIds.has(p.id));
  const allLibraryPlaylists = [...userPlaylists, ...savedPlaylists];
  const savedAlbums = albums.filter((a) => savedAlbumIds.has(a.id));
  const followedArtists = artists.filter((a) => followedArtistIds.has(a.id));

  const showPlaylists = filter === 'all' || filter === 'playlists';
  const showAlbums = filter === 'all' || filter === 'albums';
  const showArtists = filter === 'all' || filter === 'artists';

  return (
    <>
      <aside
        className="relative hidden shrink-0 flex-col rounded-lg bg-[#121212] md:flex"
        style={{ width }}
        aria-label="Your Library sidebar"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <Link
            to="/library"
            className="flex items-center gap-2.5 text-[#b3b3b3] transition hover:text-white"
          >
            <Library className="h-5 w-5" />
            <span className="font-display text-[15px] font-bold">Your Library</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenCreate}
            aria-label="Create playlist"
            className="flex items-center gap-1.5 rounded-full bg-[#1f1f1f] px-3 py-1.5 text-xs font-bold text-[#e5e5e5] transition hover:bg-[#2a2a2a] hover:text-white"
          >
            <Plus className="h-4 w-4" />
            {width >= 260 && <span>Create</span>}
          </button>
        </div>

        {/* Filter Chips */}
        {user && (
          <div className="flex gap-1.5 overflow-x-auto px-3 pb-2 pt-1 scrollbar-none">
            {(['all', 'playlists', 'albums', 'artists'] as LibFilter[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize transition ${filter === key ? 'bg-white text-black' : 'bg-[#232323] text-white hover:bg-[#2e2e2e]'}`}
              >
                {key}
              </button>
            ))}
          </div>
        )}

        {/* Library Items */}
        <div className="sonora-scroll flex-1 space-y-1 px-2 pb-3">
          {user ? (
            <>
              {/* Liked Songs pinned card */}
              {(filter === 'all' || filter === 'playlists') && (
                <Link
                  to="/library?tab=liked"
                  className={`flex items-center gap-3 rounded-md p-2 transition hover:bg-[#1f1f1f] ${location.search.includes('liked') ? 'bg-[#232323]' : ''}`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gradient-to-br from-[#450af5] to-[#c4efd9]">
                    <Heart className="h-5 w-5 fill-white text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">Liked Songs</div>
                    <div className="truncate text-xs text-[#b3b3b3]">
                      Playlist · {likedSongIds.size} {likedSongIds.size === 1 ? 'song' : 'songs'}
                    </div>
                  </div>
                </Link>
              )}

              {showPlaylists && allLibraryPlaylists.map((pl) => (
                <Link
                  key={pl.id}
                  to={`/playlist/${pl.id}`}
                  className={`flex items-center gap-3 rounded-md p-2 transition hover:bg-[#1f1f1f] ${location.pathname === `/playlist/${pl.id}` ? 'bg-[#232323]' : ''}`}
                >
                  {pl.cover_url ? (
                    <img src={pl.cover_url} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                  ) : (
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded"
                      style={{ background: `linear-gradient(135deg, ${pl.dominant_color}, #181818)` }}
                    >
                      <Music2 className="h-5 w-5 text-white/75" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{pl.title}</div>
                    <div className="truncate text-xs text-[#b3b3b3]">
                      Playlist · {pl.owner_id === user.id ? 'You' : 'Sonora'}
                    </div>
                  </div>
                </Link>
              ))}

              {showAlbums && savedAlbums.map((al) => (
                <Link
                  key={al.id}
                  to={`/album/${al.slug}`}
                  className={`flex items-center gap-3 rounded-md p-2 transition hover:bg-[#1f1f1f] ${location.pathname === `/album/${al.slug}` ? 'bg-[#232323]' : ''}`}
                >
                  <img src={al.cover_url} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{al.title}</div>
                    <div className="truncate text-xs text-[#b3b3b3]">
                      Album · {al.artist?.name}
                    </div>
                  </div>
                </Link>
              ))}

              {showArtists && followedArtists.map((ar) => (
                <Link
                  key={ar.id}
                  to={`/artist/${ar.slug}`}
                  className={`flex items-center gap-3 rounded-md p-2 transition hover:bg-[#1f1f1f] ${location.pathname === `/artist/${ar.slug}` ? 'bg-[#232323]' : ''}`}
                >
                  <img src={ar.image_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{ar.name}</div>
                    <div className="truncate text-xs text-[#b3b3b3]">Artist</div>
                  </div>
                </Link>
              ))}

              {allLibraryPlaylists.length === 0 && savedAlbums.length === 0 && followedArtists.length === 0 && (
                <div className="mx-1 mt-3 rounded-lg bg-[#1f1f1f] p-4">
                  <div className="text-sm font-bold text-white">Build your collection</div>
                  <p className="mt-1 text-xs text-[#b3b3b3]">
                    Save albums, follow artists, or create your first playlist.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/search')}
                    className="mt-3 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black transition hover:scale-105"
                  >
                    Explore catalog
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4 px-1 pt-2">
              <div className="rounded-lg bg-[#1f1f1f] p-4">
                <div className="text-[15px] font-bold text-white">Create your first playlist</div>
                <p className="mt-1 text-xs text-[#e5e5e5]">It&apos;s easy, we&apos;ll help you</p>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="mt-4 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black transition hover:scale-105"
                >
                  Create playlist
                </button>
              </div>
              <div className="rounded-lg bg-[#1f1f1f] p-4">
                <div className="text-[15px] font-bold text-white">Explore genres &amp; moods</div>
                <p className="mt-1 text-xs text-[#e5e5e5]">Stream full demo tracks instantly — free.</p>
                <Link
                  to="/search"
                  className="mt-4 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black transition hover:scale-105"
                >
                  Browse music
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Footer Utility */}
        <div className="border-t border-white/5 px-4 py-3 text-[11px] text-[#7c7c7c]">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <Link to="/search" className="hover:text-white">Browse</Link>
            <Link to="/library" className="hover:text-white">Library</Link>
            <Link to="/settings" className="inline-flex items-center gap-1 hover:text-white">
              <Settings className="h-3 w-3" /> Settings
            </Link>
          </div>
          <p className="mt-2 text-[#5c5c5c]">Sonora · Original Web Audio Demo</p>
        </div>

        {/* Resize Handle */}
        <div
          role="slider"
          aria-label="Resize main navigation"
          aria-valuemin={220}
          aria-valuemax={420}
          aria-valuenow={width}
          onMouseDown={onResizeStart}
          className="absolute -right-1 top-2 bottom-2 z-20 w-2 cursor-col-resize rounded-full transition hover:bg-white/25"
        />
      </aside>

      <PlaylistModal
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSubmit={async (data) => {
          const created = await createPlaylist(data);
          if (created) navigate(`/playlist/${created.id}`);
        }}
      />
    </>
  );
}
