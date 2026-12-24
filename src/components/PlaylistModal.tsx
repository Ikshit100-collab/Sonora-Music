import React, { useEffect, useState } from 'react';
import { X, Music2 } from 'lucide-react';
import { PLAYLIST_COLORS } from '../context/LibraryContext';
import type { Playlist } from '../types/music';

interface PlaylistModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: Playlist | null;
  onClose: () => void;
  onSubmit: (data: { title: string; description: string; dominant_color: string; is_public: boolean }) => Promise<void>;
}

export function PlaylistModal({ open, mode, initial, onClose, onSubmit }: PlaylistModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PLAYLIST_COLORS[0]);
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? '');
    setDescription(initial?.description ?? '');
    setColor(initial?.dominant_color ?? PLAYLIST_COLORS[0]);
    setIsPublic(initial?.is_public ?? true);
    setError(null);
  }, [open, initial]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a playlist name.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ title: title.trim(), description: description.trim(), dominant_color: color, is_public: isPublic });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[1100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-lg rounded-xl border border-white/10 bg-[#242424] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="playlist-modal-title" className="font-display text-xl font-bold text-white">
            {mode === 'create' ? 'Create playlist' : 'Edit details'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-[#b3b3b3] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div
              className="flex h-36 w-36 shrink-0 items-center justify-center rounded-lg shadow-xl transition-colors"
              style={{ background: `linear-gradient(135deg, ${color}, #121212)` }}
            >
              <Music2 className="h-14 w-14 text-white/75" />
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#b3b3b3]">Name</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  placeholder="My late-night mix"
                  className="w-full rounded-md border border-white/10 bg-[#3a3a3a] px-3 py-2 text-sm text-white placeholder-[#9a9a9a] focus:border-white/40 focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#b3b3b3]">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Add an optional description"
                  className="w-full resize-none rounded-md border border-white/10 bg-[#3a3a3a] px-3 py-2 text-sm text-white placeholder-[#9a9a9a] focus:border-white/40 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#b3b3b3]">Accent backdrop</span>
              <div className="flex items-center gap-2">
                {PLAYLIST_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`Select color ${c}`}
                    className={`h-6 w-6 rounded-full transition hover:scale-110 ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#242424]' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-white">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Public playlist
            </label>
          </div>

          {error && <p className="text-sm text-[#f3727f]">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-5 py-2.5 text-sm font-bold text-[#b3b3b3] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-white px-7 py-2.5 text-sm font-bold text-black transition hover:scale-105 disabled:opacity-50"
            >
              {submitting ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
