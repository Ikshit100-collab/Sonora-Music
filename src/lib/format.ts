export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTotalDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return `${hrs} hr ${remMins} min`;
  const remSecs = totalSeconds % 60;
  return `${mins} min ${remSecs} sec`;
}

export function formatPlays(count: number): string {
  return count.toLocaleString('en-US');
}

export function formatCompactNumber(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(count);
}

export function formatReleaseYear(isoDate: string): string {
  return isoDate ? isoDate.slice(0, 4) : '';
}

export function formatLongDate(isoDate: string): string {
  if (!isoDate) return '';
  const d = new Date(isoDate + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function getArtistLine(primaryName: string | undefined, featuring: string[] = []): string {
  const names = [primaryName, ...featuring].filter(Boolean);
  return names.join(', ');
}
