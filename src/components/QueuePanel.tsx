import { Link } from 'react-router-dom';
import { X, Play, Trash2, Heart } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { formatDuration, getArtistLine } from '../lib/format';

export function QueuePanel() {
  const {
    currentTrack,
    context,
    queue,
    manualQueue,
    rightPanelTab,
    setRightPanelTab,
    playTrack,
    removeFromManualQueue,
    clearManualQueue,
  } = usePlayer();
  const { likedSongIds, toggleLikeTrack } = useLibrary();

  if (!rightPanelTab) return null;

  const currentIdx = currentTrack ? queue.findIndex((t) => t.id === currentTrack.id) : -1;
  const upNext = currentIdx >= 0 ? queue.slice(currentIdx + 1) : queue.filter((t) => t.id !== currentTrack?.id);

  return (
    <aside
      className="hidden w-[320px] shrink-0 flex-col rounded-lg bg-[#121212] lg:flex"
      aria-label={rightPanelTab === 'queue' ? 'Queue' : 'Now Playing'}
    >
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setRightPanelTab('now-playing')}
            className={`text-sm font-bold transition ${rightPanelTab === 'now-playing' ? 'text-white' : 'text-[#b3b3b3] hover:text-white'}`}
          >
            Now playing
          </button>
          <button
            type="button"
            onClick={() => setRightPanelTab('queue')}
            className={`text-sm font-bold transition ${rightPanelTab === 'queue' ? 'text-white' : 'text-[#b3b3b3] hover:text-white'}`}
          >
            Queue
          </button>
        </div>
        <button
          type="button"
          onClick={() => setRightPanelTab(null)}
          aria-label="Close panel"
          className="rounded-full p-1 text-[#b3b3b3] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="sonora-scroll flex-1 p-4">
        {rightPanelTab === 'now-playing' ? (
          currentTrack ? (
            <div className="space-y-4">
              <img
                src={currentTrack.album?.cover_url || '/artwork/neon-horizon.jpg'}
                alt={currentTrack.title}
                className="aspect-square w-full rounded-lg object-cover shadow-2xl"
              />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/album/${currentTrack.album?.slug || ''}`}
                    className="block truncate font-display text-xl font-bold text-white hover:underline"
                  >
                    {currentTrack.title}
                  </Link>
                  <Link
                    to={`/artist/${currentTrack.artist?.slug || ''}`}
                    className="block truncate text-sm text-[#b3b3b3] hover:text-white hover:underline"
                  >
                    {getArtistLine(currentTrack.artist?.name, currentTrack.featuring)}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLikeTrack(currentTrack)}
                  aria-label="Like track"
                  className={`mt-1 p-1 transition hover:scale-110 ${likedSongIds.has(currentTrack.id) ? 'text-[var(--accent)]' : 'text-[#b3b3b3] hover:text-white'}`}
                >
                  <Heart className={`h-5 w-5 ${likedSongIds.has(currentTrack.id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              {currentTrack.artist && (
                <div className="rounded-lg bg-[#1f1f1f] p-3.5">
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#b3b3b3]">About the artist</div>
                  <div className="flex items-center gap-3">
                    <img
                      src={currentTrack.artist.image_url || '/artwork/neon-horizon.jpg'}
                      alt=""
                      onError={(e) => {
                        if (!e.currentTarget.dataset.fb) {
                          e.currentTarget.dataset.fb = '1';
                          e.currentTarget.src = '/artwork/neon-horizon.jpg';
                        }
                      }}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <Link to={`/artist/${currentTrack.artist.slug}`} className="font-bold text-white hover:underline">
                        {currentTrack.artist.name}
                      </Link>
                      <div className="text-xs text-[#b3b3b3]">
                        {currentTrack.artist.monthly_listeners.toLocaleString()} monthly listeners
                      </div>
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#b3b3b3]">
                    {currentTrack.artist.bio}
                  </p>
                </div>
              )}

              <div className="rounded-lg bg-[#1f1f1f] p-3.5 text-xs text-[#b3b3b3]">
                <div className="mb-1.5 font-bold uppercase tracking-wider">Audio Source</div>
                {currentTrack.source === 'jamendo' ? (
                  <>
                    <div className="flex justify-between"><span>Provider</span><span className="font-mono text-[var(--accent)]">Jamendo Live MP3</span></div>
                    <div className="mt-1 flex justify-between"><span>Album</span><span className="truncate pl-3 font-mono text-white">{currentTrack.album?.title}</span></div>
                    <div className="mt-1 flex justify-between"><span>Duration</span><span className="font-mono text-white">{formatDuration(currentTrack.duration_seconds)}</span></div>
                    <div className="mt-1 flex justify-between"><span>Genre</span><span className="font-mono text-white">{currentTrack.musical_key}</span></div>
                    {currentTrack.permalink && (
                      <div className="mt-2.5">
                        <a
                          href={currentTrack.permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                        >
                          Open on Jamendo
                        </a>
                      </div>
                    )}
                  </>
                ) : currentTrack.source === 'audius' ? (
                  <>
                    <div className="flex justify-between"><span>Provider</span><span className="font-mono text-[var(--accent)]">Audius Live MP3</span></div>
                    <div className="mt-1 flex justify-between"><span>Duration</span><span className="font-mono text-white">{formatDuration(currentTrack.duration_seconds)}</span></div>
                    <div className="mt-1 flex justify-between"><span>Genre</span><span className="font-mono text-white">{currentTrack.musical_key}</span></div>
                    {currentTrack.permalink && (
                      <div className="mt-2.5">
                        <a
                          href={currentTrack.permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                        >
                          Open on Audius
                        </a>
                      </div>
                    )}
                  </>
                ) : currentTrack.source === 'bhariya' ? (
                  <>
                    <div className="flex justify-between"><span>Provider</span><span className="font-mono text-[var(--accent)]">BhariyaMusic API</span></div>
                    <div className="mt-1 flex justify-between"><span>Duration</span><span className="font-mono text-white">{formatDuration(currentTrack.duration_seconds)}</span></div>
                    {(currentTrack.youtube_id || currentTrack.spotify_id) && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {currentTrack.youtube_id && (
                          <a
                            href={`https://youtube.com/watch?v=${currentTrack.youtube_id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                          >
                            Open YouTube
                          </a>
                        )}
                        {currentTrack.spotify_id && (
                          <a
                            href={`https://open.spotify.com/track/${currentTrack.spotify_id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                          >
                            Open Spotify
                          </a>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex justify-between"><span>Key</span><span className="font-mono text-white">{currentTrack.musical_key}</span></div>
                    <div className="mt-1 flex justify-between"><span>Tempo</span><span className="font-mono text-white">{currentTrack.bpm} BPM</span></div>
                    <div className="mt-1 flex justify-between"><span>Engine</span><span className="font-mono text-[var(--accent)]">HTML5 Audio WAV</span></div>
                  </>
                )}
              </div>

              {currentTrack.lyrics && (
                <div className="rounded-lg bg-[#1f1f1f] p-3.5 text-xs text-[#e5e5e5]">
                  <div className="mb-2 font-bold uppercase tracking-wider text-[#b3b3b3]">Lyrics</div>
                  <p className="max-h-56 overflow-y-auto whitespace-pre-wrap leading-relaxed">{currentTrack.lyrics}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#7c7c7c]">Nothing is playing right now.</p>
          )
        ) : (
          <div className="space-y-5">
            {currentTrack && (
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#b3b3b3]">Now playing</h3>
                <div className="flex items-center gap-3 rounded-md bg-white/[0.06] p-2">
                  <img src={currentTrack.album?.cover_url || '/artwork/neon-horizon.jpg'} alt="" className="h-10 w-10 rounded object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--accent)]">{currentTrack.title}</div>
                    <div className="truncate text-xs text-[#b3b3b3]">{currentTrack.artist?.name}</div>
                  </div>
                </div>
              </div>
            )}

            {manualQueue.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#b3b3b3]">Next in queue</h3>
                  <button
                    type="button"
                    onClick={clearManualQueue}
                    className="text-xs font-semibold text-[#b3b3b3] hover:text-white"
                  >
                    Clear queue
                  </button>
                </div>
                <div className="space-y-1">
                  {manualQueue.map((t, i) => (
                    <div key={`${t.id}-${i}`} className="group flex items-center gap-3 rounded-md p-2 hover:bg-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          removeFromManualQueue(i);
                          playTrack(t, queue, context ?? undefined);
                        }}
                        className="relative h-10 w-10 shrink-0 overflow-hidden rounded"
                      >
                        <img src={t.album?.cover_url || '/artwork/neon-horizon.jpg'} alt="" className="h-full w-full object-cover" />
                        <span className="absolute inset-0 hidden items-center justify-center bg-black/50 group-hover:flex">
                          <Play className="h-4 w-4 fill-white text-white" />
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-white">{t.title}</div>
                        <div className="truncate text-xs text-[#b3b3b3]">{t.artist?.name}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromManualQueue(i)}
                        aria-label={`Remove ${t.title} from queue`}
                        className="p-1 text-[#7c7c7c] opacity-0 hover:text-[#f3727f] group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#b3b3b3]">
                Next from {context?.name || 'your selection'}
              </h3>
              {upNext.length === 0 ? (
                <p className="text-xs text-[#7c7c7c]">No upcoming tracks queued.</p>
              ) : (
                <div className="space-y-1">
                  {upNext.slice(0, 15).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => playTrack(t, queue, context ?? undefined)}
                      className="group flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-white/10"
                    >
                      <img src={t.album?.cover_url || '/artwork/neon-horizon.jpg'} alt="" className="h-10 w-10 shrink-0 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-white">{t.title}</div>
                        <div className="truncate text-xs text-[#b3b3b3]">{t.artist?.name}</div>
                      </div>
                      <span className="font-mono text-xs text-[#7c7c7c] tabular-nums">{formatDuration(t.duration_seconds)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
