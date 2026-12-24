import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  Volume1,
  VolumeX,
  Heart,
  ListMusic,
  PanelRightOpen,
  Loader2,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { formatDuration, getArtistLine } from '../lib/format';

export function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    rightPanelTab,
    manualQueue,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    setRightPanelTab,
    setMobileSheetOpen,
  } = usePlayer();
  const { likedSongIds, toggleLikeTrack } = useLibrary();

  const isExternal = currentTrack?.source === 'bhariya' || currentTrack?.source === 'audius' || currentTrack?.source === 'jamendo';
  const isLiked = currentTrack && !isExternal ? likedSongIds.has(currentTrack.id) : false;
  const effectiveDuration = duration || currentTrack?.duration_seconds || 0;
  const progressPct = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;

  return (
    <>
      {/* Desktop Persistent Player Bar */}
      <footer
        className="hidden h-[78px] shrink-0 items-center justify-between gap-4 bg-black px-4 md:flex"
        aria-label="Music player"
      >
        {/* Left: Current Track Info */}
        <div className="flex w-[30%] min-w-[180px] items-center gap-3">
          {currentTrack ? (
            <>
              {isExternal ? (
                <div className="shrink-0">
                  <img
                    src={currentTrack.album?.cover_url || '/artwork/neon-horizon.jpg'}
                    alt={currentTrack.title}
                    className="h-14 w-14 rounded object-cover shadow-lg"
                  />
                </div>
              ) : (
                <Link to={`/album/${currentTrack.album?.slug || ''}`} className="shrink-0">
                  <img
                    src={currentTrack.album?.cover_url || '/artwork/neon-horizon.jpg'}
                    alt={currentTrack.title}
                    className="h-14 w-14 rounded object-cover shadow-lg"
                  />
                </Link>
              )}
              <div className="min-w-0">
                {isExternal ? (
                  <>
                    <div className="block truncate text-sm font-medium text-white">{currentTrack.title}</div>
                    <div className="block truncate text-xs text-[#b3b3b3]">
                      {currentTrack.artist?.name} · <span className="text-[var(--accent)]">Live MP3</span>
                    </div>
                  </>
                ) : (
                  <>
                    <Link
                      to={`/album/${currentTrack.album?.slug || ''}`}
                      className="block truncate text-sm font-medium text-white hover:underline"
                    >
                      {currentTrack.title}
                    </Link>
                    <Link
                      to={`/artist/${currentTrack.artist?.slug || ''}`}
                      className="block truncate text-xs text-[#b3b3b3] hover:text-white hover:underline"
                    >
                      {getArtistLine(currentTrack.artist?.name, currentTrack.featuring)}
                    </Link>
                  </>
                )}
              </div>
              {!isExternal && (
                <button
                  type="button"
                  onClick={() => toggleLikeTrack(currentTrack)}
                  aria-label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                  className={`ml-1 rounded-full p-1.5 transition hover:scale-110 ${isLiked ? 'text-[var(--accent)]' : 'text-[#b3b3b3] hover:text-white'}`}
                >
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              )}
            </>
          ) : (
            <div className="text-xs text-[#7c7c7c]">Pick any song to start streaming</div>
          )}
        </div>

        {/* Center: Transport + Progress Seek Bar */}
        <div className="flex w-[40%] max-w-[640px] flex-col items-center gap-1.5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              aria-pressed={shuffle}
              className={`relative rounded-full p-1 transition hover:text-white ${shuffle ? 'text-[var(--accent)]' : 'text-[#b3b3b3]'}`}
            >
              <Shuffle className="h-4 w-4" />
              {shuffle && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--accent)]" />}
            </button>

            <button
              type="button"
              onClick={previous}
              disabled={!currentTrack}
              aria-label="Previous track"
              className="rounded-full p-1 text-[#b3b3b3] transition hover:text-white disabled:opacity-35"
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={!currentTrack}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition hover:scale-105 disabled:opacity-40"
            >
              {isBuffering ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={next}
              disabled={!currentTrack}
              aria-label="Next track"
              className="rounded-full p-1 text-[#b3b3b3] transition hover:text-white disabled:opacity-35"
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`relative rounded-full p-1 transition hover:text-white ${repeat !== 'off' ? 'text-[var(--accent)]' : 'text-[#b3b3b3]'}`}
            >
              {repeat === 'one' ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
              {repeat !== 'off' && <span className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--accent)]" />}
            </button>
          </div>

          <div className="slider-wrap flex w-full items-center gap-2.5">
            <span className="w-9 text-right font-mono text-[11px] text-[#b3b3b3] tabular-nums">
              {currentTrack ? formatDuration(currentTime) : '-:--'}
            </span>
            <input
              type="range"
              min={0}
              max={effectiveDuration || 1}
              step={0.1}
              value={Math.min(currentTime, effectiveDuration || 1)}
              disabled={!currentTrack}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek progress"
              className="sonora-slider flex-1 disabled:opacity-40"
              style={{
                background: `linear-gradient(to right, var(--accent) ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
              }}
            />
            <span className="w-9 font-mono text-[11px] text-[#b3b3b3] tabular-nums">
              {currentTrack ? formatDuration(effectiveDuration) : '-:--'}
            </span>
          </div>
        </div>

        {/* Right: Now Playing + Queue + Volume */}
        <div className="flex w-[30%] min-w-[180px] items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setRightPanelTab(rightPanelTab === 'now-playing' ? null : 'now-playing')}
            aria-label="Toggle Now Playing panel"
            title="Now Playing"
            className={`rounded-full p-1.5 transition hover:text-white ${rightPanelTab === 'now-playing' ? 'text-[var(--accent)]' : 'text-[#b3b3b3]'}`}
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setRightPanelTab(rightPanelTab === 'queue' ? null : 'queue')}
            aria-label="Toggle queue"
            title="Queue"
            className={`relative rounded-full p-1.5 transition hover:text-white ${rightPanelTab === 'queue' ? 'text-[var(--accent)]' : 'text-[#b3b3b3]'}`}
          >
            <ListMusic className="h-4 w-4" />
            {manualQueue.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[var(--accent)] px-0.5 text-[9px] font-bold text-black">
                {manualQueue.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="rounded-full p-1.5 text-[#b3b3b3] transition hover:text-white"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : volume < 0.5 ? (
              <Volume1 className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <div className="slider-wrap w-24">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="sonora-slider"
              style={{
                background: `linear-gradient(to right, var(--accent) ${volPct}%, rgba(255,255,255,0.22) ${volPct}%)`,
              }}
            />
          </div>
        </div>
      </footer>

      {/* Mobile Floating Mini-Player (above MobileNav) */}
      {currentTrack && (
        <div
          onClick={() => setMobileSheetOpen(true)}
          className="fixed bottom-[64px] left-2 right-2 z-40 flex items-center gap-3 overflow-hidden rounded-lg border border-white/10 px-2.5 py-2 shadow-2xl md:hidden"
          style={{
            background: `linear-gradient(90deg, ${currentTrack.album?.dominant_color || '#1f1f1f'}, #1a1a1a)`,
          }}
        >
          <img
            src={currentTrack.album?.cover_url || '/artwork/neon-horizon.jpg'}
            alt=""
            className="h-10 w-10 shrink-0 rounded object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-white">{currentTrack.title}</div>
            <div className="truncate text-xs text-white/75">{currentTrack.artist?.name}</div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleLikeTrack(currentTrack);
            }}
            aria-label="Like track"
            className={`p-1.5 ${isLiked ? 'text-[var(--accent)]' : 'text-white/80'}`}
          >
            <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-[1px] fill-current" />}
          </button>
          <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/15">
            <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}
    </>
  );
}
