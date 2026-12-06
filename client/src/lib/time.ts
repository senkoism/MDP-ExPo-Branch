import { UI_STRINGS } from './constants';

const compactFormatter = new Intl.NumberFormat('id-ID', { notation: 'compact' });

export function formatCompactCount(count: number): string {
  return compactFormatter.format(count);
}

export function formatFullDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatJoinedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return UI_STRINGS.time.justNow;
  if (diffMin < 60) return UI_STRINGS.time.minutesAgo(diffMin);

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return UI_STRINGS.time.hoursAgo(diffHours);

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return UI_STRINGS.time.daysAgo(diffDays);

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}
