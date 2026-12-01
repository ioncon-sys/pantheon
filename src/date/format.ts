import type { LocalDate } from './civil';

/** Formats a LocalDate for display. The date is pinned to UTC so no zone can shift the day. */
const fmt = (opts: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' });
  return (date: LocalDate) => f.format(new Date(`${date}T00:00:00Z`));
};

export const shortWeekday = fmt({ weekday: 'short' });
export const longWeekday = fmt({ weekday: 'long' });
export const dayOfMonth = (date: LocalDate) => String(Number(date.slice(8, 10)));
export const shortMonth = fmt({ month: 'short' });

/** "1–6 Dec", or "28 Dec – 3 Jan" across months. */
export function dateRange(start: LocalDate, end: LocalDate): string {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return sameMonth
    ? `${dayOfMonth(start)}–${dayOfMonth(end)} ${shortMonth(end)}`
    : `${dayOfMonth(start)} ${shortMonth(start)} – ${dayOfMonth(end)} ${shortMonth(end)}`;
}

export const fullDate = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
