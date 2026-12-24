import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, Pause, Shuffle, BadgeCheck } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import { TrackRow } from '../components/TrackRow';
import { MediaCard } from '../components/MediaCard';
import { formatPlays, formatReleaseYear } from '../lib/format';

type DiscoFilter = 'all' | 'album' | 'ep' | 'single';

export function ArtistPage() {
  const { slug } = useParams<{ slug: string }>();
  const { artists, albums, tracks, followedArtistIds, toggleFollowArtist } = useLibrary();
  const { playTrack, context, isPlaying, toggleShuffle } = usePlayer();
  const { compactMode } = useAuth();

  const [showAllTracks, setShowAllTracks] = useState(false);
  const [discoFilter, setDiscoFilter] = useState<DiscoFilter>('all');

  const artist = artists.find((a) => a.slug === slug || a.id === slug);
  if (!artist) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center p-8 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Artist not found</h1>
        <Link to="/" className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-bold text-black">Back home</Link>
      </div>
    );
  }

  const artistTracks = tracks.filter((t) => t.artist_id === artist.id).sort((a, b) => b.play_count - a.play_count);
  const artistAlbums = albums.filter((al) => al.artist_id === artist.id);
  const filteredAlbums = discoFilter === 'all' ? artistAlbums : artistAlbums.filter((al) => al.album_type === discoFilter);
  const relatedArtists = artists.filter((a) => a.id !== artist.id).slice(0, 6);
  const isFollowing = followedArtistIds.has(artist.id);
  const isArtistPlaying = context?.type === 'artist' && context.id === artist.id && isPlaying;

  return (
    <div className="pb-16">
      {/* Full-Bleed Hero Banner (matches report) */}
      <div
        className="relative flex min-h-[300px] flex-col justify-end bg-cover bg-center px-6 pb-7 pt-20 sm:min-h-[340px]"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(18,18,18,0.88) 100%), url(${artist.banner_url || artist.image_url})`,
        }}
      >
        {artist.verified && (
          <div className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-white">
            <BadgeCheck className="h-5 w-5 fill-[#3d91f4] text-white" />
            Verified Artist
          </div>
        )}
        <h1 className="font-display text-5xl font-extrabold tracking-tight text-white sm:text-7xl lg:text-8xl">
          {artist.name}
        </h1>
        <p className="mt-3 text-sm font-medium text-white/90 sm:text-base">
          {formatPlays(artist.monthly_listeners)} monthly listeners
        </p>
      </div>

      {/* Action Bar */}
      <div
        className="flex flex-wrap items-center gap-5 px-6 py-5"
        style={{
          background: `linear-gradient(180deg, ${artist.dominant_color}55 0%, #121212 100%)`,
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (artistTracks.length) {
              playTrack(artistTracks[0], artistTracks, { type: 'artist', id: artist.id, name: artist.name });
            }
          }}
          aria-label={`Play ${artist.name}`}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] shadow-xl transition hover:scale-105 hover:bg-[var(--accent-hover)]"
        >
          {isArtistPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 translate-x-[1px] fill-current" />}
        </button>

        <button
          type="button"
          onClick={() => {
            if (artistTracks.length) {
              toggleShuffle();
              const pick = artistTracks[Math.floor(Math.random() * artistTracks.length)];
              playTrack(pick, artistTracks, { type: 'artist', id: artist.id, name: artist.name });
            }
          }}
          aria-label="Shuffle play"
          className="rounded-full p-2 text-[#b3b3b3] transition hover:scale-105 hover:text-white"
        >
          <Shuffle className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => toggleFollowArtist(artist)}
          className={`rounded-full border px-5 py-1.5 text-sm font-bold transition hover:scale-105 ${isFollowing ? 'border-white bg-white text-black' : 'border-white/40 text-white hover:border-white'}`}
        >
          {isFollowing ? 'Following' : 'Follow'}
        </button>
      </div>

      <div className="space-y-10 px-4 sm:px-6">
        {/* Popular Tracks */}
        <section>
          <h2 className="mb-3 font-display text-2xl font-bold text-white">Popular</h2>
          <div className="space-y-0.5">
            {(showAllTracks ? artistTracks : artistTracks.slice(0, 5)).map((t, i) => (
              <TrackRow
                key={t.id}
                track={t}
                index={i}
                variant="popular"
                compact={compactMode}
                onPlay={() => playTrack(t, artistTracks, { type: 'artist', id: artist.id, name: artist.name })}
              />
            ))}
          </div>
          {artistTracks.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllTracks((v) => !v)}
              className="mt-3 px-3 text-xs font-bold uppercase tracking-wider text-[#b3b3b3] hover:text-white"
            >
              {showAllTracks ? 'Show less' : 'See more'}
            </button>
          )}
        </section>

        {/* Discography */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-white">Discography</h2>
            <div className="flex gap-2">
              {(['all', 'album', 'ep', 'single'] as DiscoFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDiscoFilter(f)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition ${discoFilter === f ? 'bg-white text-black' : 'bg-[#232323] text-white hover:bg-[#303030]'}`}
                >
                  {f === 'all' ? 'Popular releases' : `${f}s`}
                </button>
              ))}
            </div>
          </div>
          {filteredAlbums.length === 0 ? (
            <p className="text-sm text-[#b3b3b3]">No releases in this category.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filteredAlbums.map((al) => {
                const list = tracks.filter((t) => t.album_id === al.id);
                return (
                  <MediaCard
                    key={al.id}
                    to={`/album/${al.slug}`}
                    imageUrl={al.cover_url}
                    title={al.title}
                    subtitle={`${formatReleaseYear(al.release_date)} · ${al.album_type.toUpperCase()}`}
                    dominantColor={al.dominant_color}
                    onPlay={() => list.length && playTrack(list[0], list, { type: 'album', id: al.id, name: al.title })}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* About Card */}
        <section>
          <h2 className="mb-3 font-display text-2xl font-bold text-white">About</h2>
          <div
            className="relative flex min-h-[220px] max-w-2xl flex-col justify-end overflow-hidden rounded-xl bg-cover bg-center p-6"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.88) 100%), url(${artist.image_url})`,
            }}
          >
            <div className="text-sm font-bold text-white">{formatPlays(artist.monthly_listeners)} monthly listeners</div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/90">{artist.bio}</p>
          </div>
        </section>

        {/* Fans also like */}
        <section>
          <h2 className="mb-3 font-display text-2xl font-bold text-white">Fans also like</h2>
          <div className="flex flex-wrap gap-2">
            {relatedArtists.map((ar) => (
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
      </div>
    </div>
  );
}
