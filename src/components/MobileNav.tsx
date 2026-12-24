import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Search,
  Library,
  Settings,
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { formatDuration, getArtistLine } from '../lib/format';

export function MobileNav() {
  const location = useLocation();
  const nav = [
    { to: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
    { to: '/search', label: 'Search', icon: Search, match: (p: string) => p.startsWith('/search') || p.startsWith('/genre') },
    { to: '/library', label: 'Library', icon: Library, match: (p: string) => p.startsWith('/library') || p.startsWith('/playlist') },
    { to: '/settings', label: 'Settings', icon: Settings, match: (p: string) => p.startsWith('/settings') },
  ];

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex h-[60px] items-center justify-around border-t border-white/10 bg-black/95 backdrop-blur-md md:hidden"
      >
        {nav.map((item) => {
          const Icon = item.icon;
          const active = item.match(location.pathname);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-medium transition ${active ? 'text-white' : 'text-[#9e9e9e]'}`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <MobilePlayerSheet />
    </>
  );
}

function MobilePlayerSheet() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeat,
    mobileSheetOpen,
    setMobileSheetOpen,
    togglePlay,
    next,
    previous,
    seek,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();
  const { likedSongIds, toggleLikeTrack } = useLibrary();

  if (!mobileSheetOpen || !currentTrack) return null;

  const isLiked = likedSongIds.has(currentTrack.id);
  const effDur = duration || currentTrack.duration_seconds || 1;
  const pct = Math.min(100, (currentTime / effDur) * 100);

  return (
    <div
      className="animate-slide-up fixed inset-0 z-[1050] flex flex-col justify-between p-6 md:hidden"
      style={{
        background: `linear-gradient(180deg, ${currentTrack.album?.dominant_color || '#1f3a2e'} 0%, #121212 72%, #000000 100%)`,
      }}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(false)}
          aria-label="Minimize player"
          className="rounded-full p-2 text-white hover:bg-white/10"
        >
          <ChevronDown className="h-6 w-6" />
        </button>
        <div className="text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">Playing from album</div>
          <div className="text-xs font-semibold text-white">{currentTrack.album?.title}</div>
        </div>
        <div className="w-10" />
      </div>

      <div className="my-6 flex items-center justify-center">
        <img
          src={currentTrack.album?.cover_url || '/artwork/neon-horizon.jpg'}
          alt={currentTrack.title}
          className="aspect-square w-full max-w-[340px] rounded-xl object-cover shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
        />
      </div>

      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate font-display text-2xl font-extrabold text-white">{currentTrack.title}</div>
            <div className="truncate text-sm text-white/75">{getArtistLine(currentTrack.artist?.name, currentTrack.featuring)}</div>
          </div>
          <button
            type="button"
            onClick={() => toggleLikeTrack(currentTrack)}
            className={`p-2 ${isLiked ? 'text-[var(--accent)]' : 'text-white/80'}`}
          >
            <Heart className={`h-6 w-6 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="slider-wrap space-y-1.5">
          <input
            type="range"
            min={0}
            max={effDur}
            step={0.1}
            value={Math.min(currentTime, effDur)}
            onChange={(e) => seek(Number(e.target.value))}
            className="sonora-slider"
            style={{ background: `linear-gradient(to right, #fff ${pct}%, rgba(255,255,255,0.28) ${pct}%)` }}
          />
          <div className="flex justify-between font-mono text-xs text-white/70 tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(effDur)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between px-2">
          <button type="button" onClick={toggleShuffle} className={shuffle ? 'text-[var(--accent)]' : 'text-white/80'}>
            <Shuffle className="h-5 w-5" />
          </button>
          <button type="button" onClick={previous} className="text-white">
            <SkipBack className="h-8 w-8 fill-current" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-black shadow-xl"
          >
            {isPlaying ? <Pause className="h-7 w-7 fill-current" /> : <Play className="h-7 w-7 translate-x-[1px] fill-current" />}
          </button>
          <button type="button" onClick={next} className="text-white">
            <SkipForward className="h-8 w-8 fill-current" />
          </button>
          <button type="button" onClick={cycleRepeat} className={repeat !== 'off' ? 'text-[var(--accent)]' : 'text-white/80'}>
            {repeat === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
