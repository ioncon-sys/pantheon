import { addDays, type LocalDate } from '../date/civil';
import type { WeekState } from '../week/events';

export interface CheckInPoint {
  on: LocalDate;
  lb: number;
  /** Mean of the check-ins in the 7 days ending on this date (SPEC 9). */
  avg7: number;
}

/** Body-weight check-ins with a 7-day moving average, oldest first. */
export function checkInSeries(state: WeekState): CheckInPoint[] {
  const pts = [...state.checkins].map(([on, c]) => ({ on, lb: c.lb })).sort((a, b) => a.on.localeCompare(b.on));
  return pts.map((p) => {
    const from = addDays(p.on, -6);
    const window = pts.filter((q) => q.on >= from && q.on <= p.on);
    return { ...p, avg7: Math.round((window.reduce((s, q) => s + q.lb, 0) / window.length) * 10) / 10 };
  });
}
