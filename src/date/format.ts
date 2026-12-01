import type { LocalDate } from './civil';

/** Formats a LocalDate for display. The date is pinned to UTC so no zone can shift the day. */
const fmt = (opts: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-CA', { ...opts, timeZone: 'UTC' });
  return (date: LocalDate) => f.format(new Date(`${date}T00:00:00Z`));
};

export const shortWeekday = fmt({ weekday: 'short' });
export const longWeekday = fmt({ weekday: 'long' });
export const dayOfMonth = (date: LocalDate) => String(Number(date.slice(8, 10)));
export const shortMonth = fmt({ month: 'short' });
