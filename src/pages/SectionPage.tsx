import { useParams } from 'react-router-dom';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { MediaCard } from '../components/MediaCard';
import { getArtistLine } from '../lib/format';
import { supabase } from '../lib/supabase';

export function SectionPage() {
  const { kind } = useParams<{ kind: string }>();
  const { tracks, albums, artists, featuredPlaylists } = useLibrary();
  const { playTrack, currentTrack, isPlaying, context } = usePlayer();

  const playPlaylist = async (id: string, title: string) => {
    const { data } = await supabase
      .from('playlist_tracks')
      .select('track_id, position')
      .eq('playlist_id', id)
      .order('position', { ascending: true });
    const list = (data ?? []).map((r) => tracks.find((t) => t.id === r.track_id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
    if (list.length) playTrack(list[0], list, { type: 'playlist', id, name: title });
  };

  const title =
    kind === 'playlists'
      ? 'Featured playlists'
      : kind === 'albums'
        ? 'Recommended albums'
        : kind === 'artists'
          ? 'Popular artists'
          : 'Trending tracks';

  return (
    <div className="px-4 pb-16 pt-5 sm:px-6">
      <h1 className="mb-5 font-display text-3xl font-extrabold text-white">{title}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {kind === 'playlists' &&
          featuredPlaylists.map((pl) => (
            <MediaCard
              key={pl.id}
              to={`/playlist/${pl.id}`}
              imageUrl={pl.cover_url}
              title={pl.title}
              subtitle={pl.description || 'Curated playlist'}
              dominantColor={pl.dominant_color}
              isPlaying={context?.id === pl.id && isPlaying}
              onPlay={() => playPlaylist(pl.id, pl.title)}
              className="!w-full"
            />
          ))}
        {kind === 'albums' &&
          albums.map((al) => {
            const list = tracks.filter((t) => t.album_id === al.id);
            return (
              <MediaCard
                key={al.id}
                to={`/album/${al.slug}`}
                imageUrl={al.cover_url}
                title={al.title}
                subtitle={`${al.release_date.slice(0, 4)} · ${al.artist?.name ?? ''}`}
                dominantColor={al.dominant_color}
                isPlaying={context?.id === al.id && isPlaying}
                onPlay={() => list.length && playTrack(list[0], list, { type: 'album', id: al.id, name: al.title })}
                className="!w-full"
              />
            );
          })}
        {kind === 'artists' &&
          artists.map((ar) => {
            const list = tracks.filter((t) => t.artist_id === ar.id);
            return (
              <MediaCard
                key={ar.id}
                to={`/artist/${ar.slug}`}
                imageUrl={ar.image_url}
                title={ar.name}
                subtitle="Artist"
                circular
                dominantColor={ar.dominant_color}
                isPlaying={context?.id === ar.id && isPlaying}
                onPlay={() => list.length && playTrack(list[0], list, { type: 'artist', id: ar.id, name: ar.name })}
                className="!w-full"
              />
            );
          })}
        {(!kind || kind === 'trending') &&
          [...tracks]
            .sort((a, b) => b.play_count - a.play_count)
            .map((t) => (
              <MediaCard
                key={t.id}
                to={`/album/${t.album?.slug || ''}`}
                imageUrl={t.album?.cover_url || '/artwork/neon-horizon.jpg'}
                title={t.title}
                subtitle={getArtistLine(t.artist?.name, t.featuring)}
                explicit={t.explicit}
                dominantColor={t.album?.dominant_color}
                isPlaying={currentTrack?.id === t.id && isPlaying}
                onPlay={() => playTrack(t, tracks, { type: 'home', id: 'trending', name: 'Trending Tracks' })}
                className="!w-full"
              />
            ))}
      </div>
    </div>
  );
}
