import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Compass,
  ChevronLeft,
  ChevronRight,
  Settings,
  LogOut,
  Library,
  X,
  User as UserIcon,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { isJamendoConfigured, searchJamendoTracks } from '../lib/jamendoApi';
import { searchAudiusTracks } from '../lib/audiusApi';
import type { Track } from '../types/music';

export function TopBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, openAuthModal, signOut } = useAuth();
  const { tracks, artists, albums } = useLibrary();
  const { playTrack } = usePlayer();

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [liveSuggestions, setLiveSuggestions] = useState<Track[]>([]);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Debounced live suggestions from Jamendo (with Audius fallback)
  useEffect(() => {
    const trimmed = query.trim();
    if (!focused || trimmed.length < 2) {
      setLiveSuggestions([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const loader = isJamendoConfigured()
        ? searchJamendoTracks(trimmed, 4).catch(() => searchAudiusTracks(trimmed, 3))
        : searchAudiusTracks(trimmed, 3);
      loader
        .then((res) => { if (!cancelled) setLiveSuggestions(res); })
        .catch(() => { if (!cancelled) setLiveSuggestions([]); });
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [query, focused]);

  // Sync input with /search/:query route
  useEffect(() => {
    const m = location.pathname.match(/^\/search\/([^/]+)/);
    if (m) {
      setQuery(decodeURIComponent(m[1]));
    } else if (location.pathname === '/search') {
      setQuery('');
    }
  }, [location.pathname]);

  // Close popovers on outside click
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const q = query.trim().toLowerCase();
  const suggestedTracks = q ? tracks.filter((t) => t.title.toLowerCase().includes(q) || t.artist?.name.toLowerCase().includes(q)).slice(0, 3) : [];
  const suggestedArtists = q ? artists.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 2) : [];
  const suggestedAlbums = q ? albums.filter((al) => al.title.toLowerCase().includes(q)).slice(0, 2) : [];
  const hasSuggestions = q.length > 0 && (liveSuggestions.length > 0 || suggestedTracks.length > 0 || suggestedArtists.length > 0 || suggestedAlbums.length > 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFocused(false);
    if (query.trim()) {
      navigate(`/search/${encodeURIComponent(query.trim())}`);
    } else {
      navigate('/search');
    }
  };

  const resolvedName =
    profile?.display_name ||
    (typeof user?.user_metadata?.display_name === 'string' && user.user_metadata.display_name) ||
    user?.email?.split('@')[0] ||
    'Listener';
  const initials = resolvedName.slice(0, 1).toUpperCase();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 bg-black px-2 sm:px-3">
      {/* Left: Brand + History + Home */}
      <div className="flex items-center gap-2 shrink-0">
        <Link to="/" aria-label="Sonora Home" className="flex items-center px-1.5">
          <BrandLogo className="h-8 w-8" />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#121212] text-[#b3b3b3] transition hover:bg-[#1f1f1f] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label="Go forward"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#121212] text-[#b3b3b3] transition hover:bg-[#1f1f1f] hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <Link
          to="/"
          aria-label="Home"
          className={`hidden h-12 w-12 items-center justify-center rounded-full transition md:flex ${location.pathname === '/' ? 'bg-[#242424] text-white' : 'bg-[#1f1f1f] text-[#b3b3b3] hover:scale-105 hover:text-white'}`}
        >
          <Home className="h-5 w-5" />
        </Link>
      </div>

      {/* Center: Global Search Pill */}
      <div className="relative flex-1 max-w-[480px]" ref={searchWrapRef}>
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-5 w-5 text-[#b3b3b3]" />
          <input
            type="search"
            role="combobox"
            aria-expanded={focused && hasSuggestions}
            aria-label="What do you want to play?"
            value={query}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              setFocused(true);
            }}
            placeholder="Search music…"
            className="h-11 w-full rounded-full bg-[#1f1f1f] pl-10 pr-12 text-sm text-white placeholder-[#9e9e9e] transition hover:bg-[#2a2a2a] focus:bg-[#242424] focus:outline-none focus:ring-2 focus:ring-white/80 sm:h-12 sm:pl-11 sm:pr-20"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                navigate('/search');
              }}
              aria-label="Clear search"
              className="absolute right-10 rounded-full p-1 text-[#b3b3b3] hover:text-white sm:right-12"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <div className="pointer-events-none absolute right-10 hidden h-6 w-px bg-white/15 sm:block" />
          <Link
            to="/search"
            aria-label="Browse genres"
            title="Browse"
            className={`absolute right-2.5 flex h-7 w-7 items-center justify-center rounded-full transition hover:text-white ${location.pathname === '/search' ? 'text-[var(--accent)]' : 'text-[#b3b3b3]'}`}
          >
            <Compass className="h-5 w-5" />
          </Link>
        </form>

        {/* Live Search Suggestions Dropdown */}
        {focused && q.length > 0 && (
          <div className="animate-pop-in absolute left-0 right-0 top-[54px] z-[900] overflow-hidden rounded-xl border border-white/10 bg-[#222222] p-2 shadow-2xl">
            {hasSuggestions ? (
              <div className="space-y-1">
                {liveSuggestions.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playTrack(t, liveSuggestions, { type: 'search', id: `audius:${q}`, name: `Live: ${query}` });
                      setFocused(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-white/10"
                  >
                    <img src={t.album?.cover_url || '/artwork/neon-horizon.jpg'} alt="" className="h-9 w-9 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">{t.title}</div>
                      <div className="truncate text-xs text-[#b3b3b3]">
                        <span className="text-[var(--accent)]">Live MP3</span> · {t.artist?.name}
                      </div>
                    </div>
                  </button>
                ))}
                {suggestedTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playTrack(t, tracks, { type: 'search', id: q, name: `Search: ${query}` });
                      setFocused(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-white/10"
                  >
                    <img src={t.album?.cover_url || '/artwork/neon-horizon.jpg'} alt="" className="h-9 w-9 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">{t.title}</div>
                      <div className="truncate text-xs text-[#b3b3b3]">Song · {t.artist?.name}</div>
                    </div>
                  </button>
                ))}
                {suggestedArtists.map((a) => (
                  <Link
                    key={a.id}
                    to={`/artist/${a.slug}`}
                    onClick={() => setFocused(false)}
                    className="flex items-center gap-3 rounded-lg px-2.5 py-2 transition hover:bg-white/10"
                  >
                    <img src={a.image_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">{a.name}</div>
                      <div className="truncate text-xs text-[#b3b3b3]">Artist</div>
                    </div>
                  </Link>
                ))}
                {suggestedAlbums.map((al) => (
                  <Link
                    key={al.id}
                    to={`/album/${al.slug}`}
                    onClick={() => setFocused(false)}
                    className="flex items-center gap-3 rounded-lg px-2.5 py-2 transition hover:bg-white/10"
                  >
                    <img src={al.cover_url} alt="" className="h-9 w-9 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">{al.title}</div>
                      <div className="truncate text-xs text-[#b3b3b3]">Album · {al.artist?.name}</div>
                    </div>
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="mt-1 flex w-full items-center justify-center rounded-lg border-t border-white/10 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-white/5"
                >
                  See all results for &ldquo;{query}&rdquo;
                </button>
              </div>
            ) : (
              <div className="px-3 py-4 text-center text-sm text-[#b3b3b3]">
                No instant matches for &ldquo;{query}&rdquo;. Press Enter to browse.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Auth / Profile Menu */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {user ? (
          <div className="relative flex items-center gap-2" ref={profileRef}>
            <Link
              to="/settings"
              aria-label="Settings"
              className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#1f1f1f] text-[#b3b3b3] transition hover:bg-[#2a2a2a] hover:text-white sm:flex"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-label="Account menu"
              className="flex h-10 items-center gap-2 rounded-full bg-[#1f1f1f] p-1 pr-3 text-sm font-semibold text-white transition hover:bg-[#2a2a2a]"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold text-black"
                style={{ backgroundColor: profile?.avatar_color || 'var(--accent)' }}
              >
                {initials}
              </span>
              <span className="hidden max-w-[110px] truncate md:inline">
                {resolvedName}
              </span>
            </button>
            {profileMenuOpen && (
              <div
                role="menu"
                className="animate-pop-in absolute right-0 top-12 z-[950] w-52 rounded-md border border-white/10 bg-[#282828] p-1 text-sm text-[#e5e5e5] shadow-2xl"
              >
                <div className="border-b border-white/10 px-3 py-2">
                  <div className="truncate font-semibold text-white">{profile?.display_name || 'Listener'}</div>
                  <div className="truncate text-xs text-[#9e9e9e]">{user.email}</div>
                </div>
                <Link
                  to="/library"
                  onClick={() => setProfileMenuOpen(false)}
                  className="mt-1 flex items-center gap-2.5 rounded px-3 py-2 hover:bg-white/10"
                >
                  <Library className="h-4 w-4 text-[#b3b3b3]" />
                  Your Library
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded px-3 py-2 hover:bg-white/10"
                >
                  <UserIcon className="h-4 w-4 text-[#b3b3b3]" />
                  Profile &amp; Settings
                </Link>
                <div className="my-1 border-t border-white/10" />
                <button
                  type="button"
                  onClick={async () => {
                    setProfileMenuOpen(false);
                    await signOut();
                    navigate('/');
                  }}
                  className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-[#f3727f] hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="hidden rounded-full px-4 py-2 text-sm font-bold text-[#b3b3b3] transition hover:scale-105 hover:text-white sm:inline-flex"
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black transition hover:scale-105 hover:bg-white/90 sm:px-7"
            >
              Log in
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
