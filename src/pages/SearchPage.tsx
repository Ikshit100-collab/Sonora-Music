import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, Pause, Loader2, ListPlus, Radio, ExternalLink, RefreshCw } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { MediaCard } from '../components/MediaCard';
import { TrackRow } from '../components/TrackRow';
import { supabase } from '../lib/supabase';
import { isJamendoConfigured, searchJamendoTracks } from '../lib/jamendoApi';
import { searchAudiusTracks } from '../lib/audiusApi';
import { BhariyaApiError, searchAndPrepareTrack } from '../lib/bhariyaApi';
import { formatDuration } from '../lib/format';
import type { Track } from '../types/music';

type SearchTab = 'all' | 'live' | 'songs' | 'artists' | 'albums' | 'playlists';

export function SearchPage() {
  const { query: rawQuery, slug: genreSlug } = useParams<{ query?: string; slug?: string }>();
  const { genres, artists, albums, tracks, featuredPlaylists } = useLibrary();
  const { currentTrack, isPlaying, playTrack, context, addToQueue } = usePlayer();
  const { compactMode } = useAuth();
  const [activeTab, setActiveTab] = useState<SearchTab>('all');

  // Primary live streaming search (Audius public API — zero setup, real MP3s)
  const [liveTracks, setLiveTracks] = useState<Track[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveProvider, setLiveProvider] = useState<'Jamendo' | 'Audius'>('Jamendo');

  // Optional BhariyaMusic backend (shown cleanly only when online or user explicitly retries)
  const [bhariyaTrack, setBhariyaTrack] = useState<Track | null>(null);

  const query = rawQuery ? decodeURIComponent(rawQuery).trim() : '';

  const runLiveSearch = useCallback(async (qStr: string) => {
    if (!qStr) {
      setLiveTracks([]);
      setLiveError(null);
      setLiveLoading(false);
      return;
    }
    setLiveLoading(true);
    setLiveError(null);
    try {
      if (isJamendoConfigured()) {
        const results = await searchJamendoTracks(qStr, 16);
        setLiveProvider('Jamendo');
        setLiveTracks(results);
      } else {
        const results = await searchAudiusTracks(qStr, 16);
        setLiveProvider('Audius');
        setLiveTracks(results);
      }
    } catch (err) {
      // Automatic fallback to Audius if Jamendo fails transiently
      try {
        const fallback = await searchAudiusTracks(qStr, 16);
        setLiveProvider('Audius');
        setLiveTracks(fallback);
      } catch {
        setLiveError(err instanceof Error ? err.message : 'Unable to search live music.');
      }
    } finally {
      setLiveLoading(false);
    }
  }, []);

  useEffect(() => {
    if (genreSlug || !query) {
      setLiveTracks([]);
      setLiveError(null);
      setLiveLoading(false);
      setBhariyaTrack(null);
      return;
    }
    runLiveSearch(query);

    // Opportunistically query BhariyaMusic if user has started their local server (silent if offline)
    let cancelled = false;
    setBhariyaTrack(null);
    searchAndPrepareTrack(query)
      .then((t) => { if (!cancelled) setBhariyaTrack(t); })
      .catch((err) => {
        if (!cancelled && err instanceof BhariyaApiError && err.kind === 'offline') {
          setBhariyaTrack(null);
        }
      });
    return () => { cancelled = true; };
  }, [genreSlug, query, runLiveSearch]);

  const playPlaylist = async (id: string, title: string) => {
    const { data } = await supabase
      .from('playlist_tracks')
      .select('track_id, position')
      .eq('playlist_id', id)
      .order('position', { ascending: true });
    const list = (data ?? []).map((r) => tracks.find((t) => t.id === r.track_id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
    if (list.length) playTrack(list[0], list, { type: 'playlist', id, name: title });
  };

  // Genre browse view: /genre/:slug
  if (genreSlug) {
    const genre = genres.find((g) => g.slug === genreSlug);
    const genreTracks = genre ? tracks.filter((t) => t.genre_id === genre.id) : [];
    const genreArtists = genre ? artists.filter((a) => a.primary_genre_id === genre.id) : [];
    return (
      <div className="pb-16">
        <div
          className="px-6 pb-8 pt-16"
          style={{
            background: `linear-gradient(180deg, ${genre?.color_hex || '#1f3a2e'} 0%, #121212 100%)`,
          }}
        >
          <span className="text-xs font-bold uppercase tracking-widest text-white/80">Genre</span>
          <h1 className="mt-2 font-display text-4xl font-extrabold text-white sm:text-6xl">
            {genre?.name || 'Genre'}
          </h1>
          {genre?.description && <p className="mt-3 max-w-2xl text-sm text-white/80">{genre.description}</p>}
        </div>

        <div className="px-4 sm:px-6">
          <h2 className="mb-3 font-display text-xl font-bold text-white">Tracks</h2>
          {genreTracks.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">No tracks found in this genre yet.</p>
          ) : (
            <div className="space-y-0.5">
              {genreTracks.map((t, i) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  index={i}
                  variant="playlist"
                  compact={compactMode}
                  onPlay={() => playTrack(t, genreTracks, { type: 'search', id: genreSlug, name: genre?.name || genreSlug })}
                />
              ))}
            </div>
          )}

          {genreArtists.length > 0 && (
            <div className="mt-10">
              <h2 className="mb-3 font-display text-xl font-bold text-white">Artists</h2>
              <div className="flex flex-wrap gap-2">
                {genreArtists.map((ar) => (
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
            </div>
          )}
        </div>
      </div>
    );
  }

  // Empty search: Browse all genre tiles (25deg rotated art)
  if (!query) {
    return (
      <div className="px-4 pb-16 pt-5 sm:px-6">
        <h1 className="mb-5 font-display text-2xl font-extrabold text-white sm:text-3xl">Browse all</h1>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {genres.map((g) => (
            <Link
              key={g.id}
              to={`/genre/${g.slug}`}
              className="group relative h-40 overflow-hidden rounded-lg p-4 transition-transform duration-200 hover:scale-[1.02]"
              style={{ backgroundColor: g.color_hex }}
            >
              <h2 className="relative z-10 font-display text-2xl font-extrabold text-white">{g.name}</h2>
              <p className="relative z-10 mt-1 max-w-[65%] line-clamp-2 text-xs text-white/80">{g.description}</p>
              <img
                src={g.cover_url || '/artwork/neon-horizon.jpg'}
                alt=""
                className="pointer-events-none absolute -bottom-3 -right-4 h-28 w-28 rounded-md object-cover shadow-[0_6px_16px_rgba(0,0,0,0.35)] transition-transform duration-300 group-hover:scale-105"
                style={{ transform: 'rotate(25deg)' }}
              />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // Local catalog matches
  const q = query.toLowerCase();
  const matchedTracks = tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(q) ||
      t.artist?.name.toLowerCase().includes(q) ||
      t.album?.title.toLowerCase().includes(q) ||
      t.genre?.name.toLowerCase().includes(q)
  );
  const matchedArtists = artists.filter((a) => a.name.toLowerCase().includes(q) || a.bio.toLowerCase().includes(q));
  const matchedAlbums = albums.filter((al) => al.title.toLowerCase().includes(q) || al.artist?.name.toLowerCase().includes(q));
  const matchedPlaylists = featuredPlaylists.filter((p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));

  const topLive = liveTracks[0];
  const topArtist = matchedArtists[0];
  const topCatalogTrack = matchedTracks[0];
  const totalAny = liveTracks.length + matchedTracks.length + matchedArtists.length + matchedAlbums.length + matchedPlaylists.length + (bhariyaTrack ? 1 : 0);

  return (
    <div className="px-4 pb-16 pt-4 sm:px-6">
      {/* Filter Chip Bar */}
      <div className="mb-6 flex flex-wrap gap-2">
        {([
          { id: 'all', label: 'All' },
          { id: 'live', label: `Live Streams (${liveTracks.length})` },
          { id: 'songs', label: `Catalog (${matchedTracks.length})` },
          { id: 'artists', label: `Artists (${matchedArtists.length})` },
          { id: 'albums', label: `Albums (${matchedAlbums.length})` },
          { id: 'playlists', label: `Playlists (${matchedPlaylists.length})` },
        ] as { id: SearchTab; label: string }[]).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setActiveTab(chip.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${activeTab === chip.id ? 'bg-white text-black' : 'bg-[#232323] text-white hover:bg-[#2f2f2f]'}`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Optional BhariyaMusic Match (only rendered when backend is online and found a song) */}
      {bhariyaTrack && (
        <section className="mb-7 rounded-xl border border-[var(--accent)]/30 bg-[#181818] p-4" aria-label="BhariyaMusic live result">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            <Radio className="h-4 w-4" />
            <span>BhariyaMusic Backend Match</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <img src={bhariyaTrack.album?.cover_url || '/artwork/neon-horizon.jpg'} alt={bhariyaTrack.title} className="h-14 w-14 rounded-md object-cover" />
              <div className="min-w-0">
                <div className="truncate font-display text-base font-bold text-white">{bhariyaTrack.title}</div>
                <div className="truncate text-xs text-[#b3b3b3]">{bhariyaTrack.artist?.name} · {formatDuration(bhariyaTrack.duration_seconds)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => addToQueue(bhariyaTrack)} className="inline-flex items-center gap-1 rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-bold text-white hover:border-white">
                <ListPlus className="h-3.5 w-3.5" /> Queue
              </button>
              <button
                type="button"
                onClick={() => playTrack(bhariyaTrack, [bhariyaTrack], { type: 'search', id: `bhariya:${query}`, name: `BhariyaMusic: ${query}` })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-contrast)] hover:scale-105"
              >
                {currentTrack?.id === bhariyaTrack.id && isPlaying ? <><Pause className="h-3.5 w-3.5 fill-current" /> Pause</> : <><Play className="h-3.5 w-3.5 fill-current" /> Play</>}
              </button>
            </div>
          </div>
        </section>
      )}

      {liveLoading && liveTracks.length === 0 && (
        <div className="mb-8 flex items-center gap-3 rounded-xl bg-[#181818] px-5 py-4 text-sm text-[#e5e5e5]">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span>Searching live streaming tracks for &ldquo;{query}&rdquo;…</span>
        </div>
      )}

      {liveError && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-[#ffa42b]/30 bg-[#181818] px-4 py-3 text-xs text-[#b3b3b3]">
          <span><strong className="text-[#ffa42b]">Live search error:</strong> {liveError}</span>
          <button type="button" onClick={() => runLiveSearch(query)} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-bold text-white hover:bg-white/20">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      {!liveLoading && totalAny === 0 ? (
        <div className="py-20 text-center">
          <h2 className="font-display text-2xl font-bold text-white">No results found for &ldquo;{query}&rdquo;</h2>
          <p className="mt-2 text-sm text-[#b3b3b3]">Try searching for another artist, song title, or genre.</p>
          <Link to="/search" className="mt-5 inline-block rounded-full bg-white px-6 py-2.5 text-sm font-bold text-black">
            Browse all genres
          </Link>
        </div>
      ) : (
        <div className="space-y-9">
          {/* Top Result + Live Songs 2-column split */}
          {activeTab === 'all' && (topLive || topArtist || topCatalogTrack) && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <h2 className="mb-3 font-display text-2xl font-bold text-white">Top result</h2>
                {topLive ? (
                  <div
                    onClick={() => playTrack(topLive, liveTracks, { type: 'search', id: `audius:${query}`, name: `Search: ${query}` })}
                    className="media-card group relative cursor-pointer rounded-lg bg-[#181818] p-5 transition hover:bg-[#242424]"
                  >
                    <img
                      src={topLive.album?.cover_url || '/artwork/neon-horizon.jpg'}
                      alt={topLive.title}
                      className="mb-4 h-24 w-24 rounded-md object-cover shadow-xl"
                    />
                    <div className="line-clamp-2 font-display text-2xl font-extrabold text-white sm:text-3xl">{topLive.title}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#b3b3b3]">
                      <span className="rounded-full bg-black/50 px-3 py-1 text-xs font-bold text-[var(--accent)]">Live MP3</span>
                      <span className="truncate">{topLive.artist?.name}</span>
                      <span className="font-mono text-xs">{formatDuration(topLive.duration_seconds)}</span>
                    </div>
                    {topLive.permalink && (
                      <a
                        href={topLive.permalink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-3 inline-flex items-center gap-1 text-xs text-[#9e9e9e] hover:text-white"
                      >
                        {liveProvider} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label={currentTrack?.id === topLive.id && isPlaying ? `Pause ${topLive.title}` : `Play ${topLive.title}`}
                      className={`play-fab absolute bottom-5 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] ${currentTrack?.id === topLive.id && isPlaying ? 'is-playing' : ''}`}
                    >
                      {currentTrack?.id === topLive.id && isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 translate-x-[1px] fill-current" />}
                    </button>
                  </div>
                ) : topArtist ? (
                  <Link to={`/artist/${topArtist.slug}`} className="media-card group relative block rounded-lg bg-[#181818] p-5 transition hover:bg-[#242424]">
                    <img src={topArtist.image_url} alt={topArtist.name} className="mb-4 h-24 w-24 rounded-full object-cover shadow-xl" />
                    <div className="font-display text-3xl font-extrabold text-white">{topArtist.name}</div>
                    <span className="mt-2 inline-block rounded-full bg-black/50 px-3 py-1 text-xs font-bold text-white">Artist</span>
                  </Link>
                ) : null}
              </div>

              <div className="lg:col-span-3">
                <h2 className="mb-3 font-display text-2xl font-bold text-white">
                  {liveTracks.length > 0 ? 'Songs (Live Stream)' : 'Songs'}
                </h2>
                <div className="space-y-0.5">
                  {(liveTracks.length > 0 ? liveTracks : matchedTracks).slice(0, 5).map((t, i) => (
                    <TrackRow
                      key={t.id}
                      track={t}
                      index={i}
                      variant="album"
                      compact={compactMode}
                      onPlay={() =>
                        playTrack(t, liveTracks.length > 0 ? liveTracks : matchedTracks, {
                          type: 'search',
                          id: query,
                          name: `Search: ${query}`,
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Full Live Streams Tab or More Live Results */}
          {(activeTab === 'live' || (activeTab === 'all' && liveTracks.length > 5)) && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">
                  {activeTab === 'live' ? `Live streaming results (${liveTracks.length})` : 'More live songs'}
                </h2>
                <span className="text-xs text-[#9e9e9e]">Powered by {liveProvider} API</span>
              </div>
              <div className="space-y-0.5">
                {(activeTab === 'live' ? liveTracks : liveTracks.slice(5)).map((t, i) => (
                  <TrackRow
                    key={t.id}
                    track={t}
                    index={activeTab === 'live' ? i : i + 5}
                    variant="popular"
                    compact={compactMode}
                    onPlay={() => playTrack(t, liveTracks, { type: 'search', id: `audius:${query}`, name: `Search: ${query}` })}
                  />
                ))}
              </div>
            </section>
          )}

          {activeTab === 'songs' && (
            <div className="space-y-0.5">
              {matchedTracks.map((t, i) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  index={i}
                  variant="playlist"
                  compact={compactMode}
                  onPlay={() => playTrack(t, matchedTracks, { type: 'search', id: q, name: `Search: ${query}` })}
                />
              ))}
              {matchedTracks.length === 0 && <p className="text-sm text-[#b3b3b3]">No local catalog matches. Switch to Live Streams above to play online tracks.</p>}
            </div>
          )}

          {(activeTab === 'all' || activeTab === 'artists') && matchedArtists.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-2xl font-bold text-white">Artists</h2>
              <div className="flex flex-wrap gap-2">
                {matchedArtists.map((ar) => (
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
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'albums') && matchedAlbums.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-2xl font-bold text-white">Albums</h2>
              <div className="flex flex-wrap gap-2">
                {matchedAlbums.map((al) => {
                  const list = tracks.filter((t) => t.album_id === al.id);
                  return (
                    <MediaCard
                      key={al.id}
                      to={`/album/${al.slug}`}
                      imageUrl={al.cover_url}
                      title={al.title}
                      subtitle={`${al.release_date.slice(0, 4)} · ${al.artist?.name ?? ''}`}
                      onPlay={() => list.length && playTrack(list[0], list, { type: 'album', id: al.id, name: al.title })}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'playlists') && matchedPlaylists.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-2xl font-bold text-white">Playlists</h2>
              <div className="flex flex-wrap gap-2">
                {matchedPlaylists.map((pl) => (
                  <MediaCard
                    key={pl.id}
                    to={`/playlist/${pl.id}`}
                    imageUrl={pl.cover_url}
                    title={pl.title}
                    subtitle={pl.description || 'Curated playlist'}
                    dominantColor={pl.dominant_color}
                    onPlay={() => playPlaylist(pl.id, pl.title)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
