import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Pause, Loader2 } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { ShelfCarousel } from '../components/ShelfCarousel';
import { MediaCard } from '../components/MediaCard';
import { getArtistLine } from '../lib/format';
import { supabase } from '../lib/supabase';
import { getJamendoTrending, isJamendoConfigured } from '../lib/jamendoApi';
import { getAudiusTrending } from '../lib/audiusApi';
import type { Track } from '../types/music';

export function HomePage() {
  const { user, profile } = useAuth();
  const { tracks, albums, artists, featuredPlaylists, recentlyPlayed, catalogLoading, catalogError, refreshCatalog } = useLibrary();
  const { currentTrack, isPlaying, playTrack, context } = usePlayer();
  const [liveTrending, setLiveTrending] = useState<Track[]>([]);

  useEffect(() => {
    let active = true;
    const loader = isJamendoConfigured()
      ? getJamendoTrending(12).catch(() => getAudiusTrending(10))
      : getAudiusTrending(10);
    loader
      .then((list) => { if (active) setLiveTrending(list); })
      .catch(() => { /* silently fall back to catalog shelves if offline */ });
    return () => { active = false; };
  }, []);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  const recentTracks = recentlyPlayed
    .map((rp) => tracks.find((t) => t.id === rp.track_id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .slice(0, 6);

  const quickPickTracks = recentTracks.length >= 4 ? recentTracks : tracks.slice(0, 6);
  const trendingTracks = [...tracks].sort((a, b) => b.play_count - a.play_count).slice(0, 10);

  const playPlaylistFirst = async (playlistId: string, title: string) => {
    const { data } = await supabase
      .from('playlist_tracks')
      .select('track_id, position')
      .eq('playlist_id', playlistId)
      .order('position', { ascending: true });
    const list = (data ?? [])
      .map((r) => tracks.find((t) => t.id === r.track_id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    if (list.length > 0) {
      playTrack(list[0], list, { type: 'playlist', id: playlistId, name: title });
    }
  };

  if (catalogLoading) {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (catalogError) {
    return (
      <div className="flex h-full min-h-[400px] flex-col items-center justify-center gap-4 px-6 text-center">
        <h2 className="font-display text-xl font-bold text-white">Couldn&apos;t load music catalog</h2>
        <p className="max-w-md text-sm text-[#b3b3b3]">{catalogError}</p>
        <button
          type="button"
          onClick={refreshCatalog}
          className="rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--accent-contrast)] hover:scale-105"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div
      className="pb-16"
      style={{
        background: 'linear-gradient(180deg, rgba(30, 82, 58, 0.35) 0%, rgba(18, 18, 18, 1) 280px)',
      }}
    >
      {/* Greeting & Quick Pick Grid */}
      <div className="px-4 pb-6 pt-5 sm:px-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {greeting}{user && profile?.display_name ? `, ${profile.display_name}` : ''}
        </h1>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {quickPickTracks.map((t) => {
            const active = currentTrack?.id === t.id && isPlaying;
            return (
              <div
                key={t.id}
                onClick={() => playTrack(t, quickPickTracks, { type: 'home', id: 'quick-picks', name: 'Quick Picks' })}
                className="group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-md bg-white/[0.07] pr-3 transition hover:bg-white/[0.14]"
              >
                <img
                  src={t.album?.cover_url || '/artwork/neon-horizon.jpg'}
                  alt={t.title}
                  className="h-14 w-14 shrink-0 object-cover sm:h-16 sm:w-16"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-white">{t.title}</div>
                  <div className="truncate text-xs text-[#b3b3b3]">{t.artist?.name}</div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playTrack(t, quickPickTracks, { type: 'home', id: 'quick-picks', name: 'Quick Picks' });
                  }}
                  aria-label={active ? `Pause ${t.title}` : `Play ${t.title}`}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] shadow-lg transition hover:scale-105 ${active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                >
                  {active ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-[1px] fill-current" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recently Played */}
      {recentTracks.length > 0 && (
        <ShelfCarousel title="Recently played" showAllTo="/library?tab=recent">
          {recentTracks.map((t) => (
            <MediaCard
              key={t.id}
              to={`/album/${t.album?.slug || ''}`}
              imageUrl={t.album?.cover_url || '/artwork/neon-horizon.jpg'}
              title={t.title}
              subtitle={getArtistLine(t.artist?.name, t.featuring)}
              explicit={t.explicit}
              dominantColor={t.album?.dominant_color}
              isPlaying={currentTrack?.id === t.id && isPlaying}
              onPlay={() => playTrack(t, recentTracks, { type: 'home', id: 'recent', name: 'Recently Played' })}
            />
          ))}
        </ShelfCarousel>
      )}

      {/* Live Streaming: Trending Worldwide (Audius Public API) */}
      {liveTrending.length > 0 && (
        <ShelfCarousel title="Trending worldwide">
          {liveTrending.map((t) => (
            <MediaCard
              key={t.id}
              to={`/search/${encodeURIComponent(t.title)}`}
              imageUrl={t.album?.cover_url || '/artwork/neon-horizon.jpg'}
              title={t.title}
              subtitle={`${t.artist?.name ?? 'Artist'}${t.musical_key && t.musical_key !== '—' ? ` · ${t.musical_key}` : ''}`}
              dominantColor="#1b3b2f"
              isPlaying={currentTrack?.id === t.id && isPlaying}
              onPlay={() => playTrack(t, liveTrending, { type: 'home', id: 'audius-trending', name: 'Trending Worldwide' })}
            />
          ))}
        </ShelfCarousel>
      )}

      {/* Featured Playlists */}
      <ShelfCarousel title="Featured playlists" showAllTo="/section/playlists">
        {featuredPlaylists.map((pl) => (
          <MediaCard
            key={pl.id}
            to={`/playlist/${pl.id}`}
            imageUrl={pl.cover_url}
            title={pl.title}
            subtitle={pl.description || 'Curated by Sonora'}
            dominantColor={pl.dominant_color}
            isPlaying={context?.type === 'playlist' && context.id === pl.id && isPlaying}
            onPlay={() => playPlaylistFirst(pl.id, pl.title)}
          />
        ))}
      </ShelfCarousel>

      {/* Trending Tracks */}
      <ShelfCarousel title="Trending tracks" showAllTo="/section/trending">
        {trendingTracks.map((t) => (
          <MediaCard
            key={t.id}
            to={`/album/${t.album?.slug || ''}`}
            imageUrl={t.album?.cover_url || '/artwork/neon-horizon.jpg'}
            title={t.title}
            subtitle={
              t.artist ? (
                <Link
                  to={`/artist/${t.artist.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="hover:underline"
                >
                  {getArtistLine(t.artist.name, t.featuring)}
                </Link>
              ) : (
                getArtistLine(undefined, t.featuring)
              )
            }
            explicit={t.explicit}
            dominantColor={t.album?.dominant_color}
            isPlaying={currentTrack?.id === t.id && isPlaying}
            onPlay={() => playTrack(t, trendingTracks, { type: 'home', id: 'trending', name: 'Trending Tracks' })}
          />
        ))}
      </ShelfCarousel>

      {/* Recommended Albums */}
      <ShelfCarousel title="Recommended albums" showAllTo="/section/albums">
        {albums.map((al) => {
          const albumTracks = tracks.filter((t) => t.album_id === al.id).sort((a, b) => a.track_number - b.track_number);
          return (
            <MediaCard
              key={al.id}
              to={`/album/${al.slug}`}
              imageUrl={al.cover_url}
              title={al.title}
              subtitle={`${al.release_date.slice(0, 4)} · ${al.artist?.name ?? ''}`}
              dominantColor={al.dominant_color}
              isPlaying={context?.type === 'album' && context.id === al.id && isPlaying}
              onPlay={() => {
                if (albumTracks.length > 0) {
                  playTrack(albumTracks[0], albumTracks, { type: 'album', id: al.id, name: al.title });
                }
              }}
            />
          );
        })}
      </ShelfCarousel>

      {/* Popular Artists */}
      <ShelfCarousel title="Popular artists" showAllTo="/section/artists">
        {artists.map((ar) => {
          const artistTracks = tracks.filter((t) => t.artist_id === ar.id).sort((a, b) => b.play_count - a.play_count);
          return (
            <MediaCard
              key={ar.id}
              to={`/artist/${ar.slug}`}
              imageUrl={ar.image_url}
              title={ar.name}
              subtitle="Artist"
              circular
              dominantColor={ar.dominant_color}
              isPlaying={context?.type === 'artist' && context.id === ar.id && isPlaying}
              onPlay={() => {
                if (artistTracks.length > 0) {
                  playTrack(artistTracks[0], artistTracks, { type: 'artist', id: ar.id, name: ar.name });
                }
              }}
            />
          );
        })}
      </ShelfCarousel>

      {/* Clean Original Footer */}
      <footer className="mt-10 border-t border-white/10 px-6 pt-8 text-xs text-[#7c7c7c]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-6">
            <Link to="/search" className="hover:text-white">Browse Genres</Link>
            <Link to="/library" className="hover:text-white">Your Library</Link>
            <Link to="/settings" className="hover:text-white">Audio Settings</Link>
          </div>
          <span>© 2026 Sonora Music · Original Demo Catalog &amp; HTML5 Web Audio Engine</span>
        </div>
      </footer>
    </div>
  );
}
