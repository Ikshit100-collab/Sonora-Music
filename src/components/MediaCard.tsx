import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Pause, Music2 } from 'lucide-react';

interface MediaCardProps {
  to: string;
  imageUrl: string;
  title: string;
  subtitle: React.ReactNode;
  circular?: boolean;
  explicit?: boolean;
  dominantColor?: string;
  isPlaying?: boolean;
  onPlay: (e: React.MouseEvent) => void;
  className?: string;
}

export function MediaCard({
  to,
  imageUrl,
  title,
  subtitle,
  circular = false,
  explicit = false,
  dominantColor = '#1f1f1f',
  isPlaying = false,
  onPlay,
  className = '',
}: MediaCardProps) {
  const navigate = useNavigate();

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => navigate(to)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(to);
        }
      }}
      className={`media-card group relative flex w-[176px] shrink-0 cursor-pointer flex-col rounded-md p-3 transition-colors duration-200 hover:bg-[#1f1f1f] sm:w-[188px] ${className}`}
    >
      <div className="relative mb-3 aspect-square w-full overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.45)]" style={{ borderRadius: circular ? '9999px' : '6px', backgroundColor: dominantColor }}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            onError={(e) => {
              if (!e.currentTarget.dataset.fb) {
                e.currentTarget.dataset.fb = '1';
                e.currentTarget.src = '/artwork/neon-horizon.jpg';
              }
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-white/15 to-black/50">
            <Music2 className="h-12 w-12 text-white/75" />
          </div>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onPlay(e);
          }}
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          className={`play-fab absolute bottom-2 right-2 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] ${isPlaying ? 'is-playing' : ''}`}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="h-5 w-5 translate-x-[1px] fill-current" />
          )}
        </button>
      </div>
      <Link
        to={to}
        onClick={(e) => e.stopPropagation()}
        className="line-clamp-2 text-[15px] font-semibold leading-snug text-white hover:underline"
      >
        {title}
      </Link>
      <div className="mt-1 line-clamp-2 flex items-start gap-1.5 text-[13px] leading-snug text-[#b3b3b3]">
        {explicit && (
          <span
            className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] bg-[#b3b3b3]/85 text-[10px] font-bold text-black"
            title="Explicit"
          >
            E
          </span>
        )}
        <span className="line-clamp-2">{subtitle}</span>
      </div>
    </div>
  );
}
