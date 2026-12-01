import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { localDateAt } from '../src/date/zone';
import { seed } from '../src/seed/load';

const cal = createCalendar(seed);

describe('program calendar', () => {
  it('case 1: 1 Dec 2026 is a Tuesday, program day 1, Lower B day, in week 1', () => {
    expect(cal.weekNumberOf(d('2026-12-01'))).toBe(1);
    expect(cal.weekNumberOf(d('2026-11-30'))).toBeNull();
    expect(cal.scheduledDate('lower_b', 1)).toBe('2026-12-01');
    expect(cal.week(1)).toMatchObject({ start: '2026-12-01', monday: '2026-11-30', end: '2026-12-06' });
  });

  it('case 4: weeks 6 and 12 are deloads; neighbours are not', () => {
    expect(cal.isDeload(6)).toBe(true);
    expect(cal.isDeload(12)).toBe(true);
    expect(cal.isDeload(18)).toBe(true);
    expect([1, 5, 7, 11, 13].map(cal.isDeload)).toEqual([false, false, false, false, false]);
    expect(cal.week(6)).toMatchObject({ monday: '2027-01-04', end: '2027-01-10', isDeload: true });
  });

  it('case 5: weeks stay Monday to Sunday across DST on 14 March 2027', () => {
    const n = cal.weekNumberOf(d('2027-03-14'))!;
    expect(cal.weekNumberOf(d('2027-03-08'))).toBe(n);
    expect(cal.weekNumberOf(d('2027-03-15'))).toBe(n + 1);
    expect(cal.week(n)).toMatchObject({ monday: '2027-03-08', end: '2027-03-14' });
    expect(cal.week(n + 1)).toMatchObject({ monday: '2027-03-15', end: '2027-03-21' });
    // From real instants: one second either side of local midnight in PDT.
    expect(cal.weekNumberOf(localDateAt(new Date('2027-03-15T06:59:59Z'), cal.timeZone))).toBe(n);
    expect(cal.weekNumberOf(localDateAt(new Date('2027-03-15T07:00:00Z'), cal.timeZone))).toBe(n + 1);
  });

  it('every week of the year is exactly 7 days and contiguous', () => {
    for (let n = 2; n <= 53; n++) {
      const w = cal.week(n);
      expect(cal.weekNumberOf(w.monday)).toBe(n);
      expect(cal.weekNumberOf(w.end)).toBe(n);
      expect(cal.week(n - 1).end < w.monday).toBe(true);
    }
  });

  it('case 6: the year review unlocks on Wed 1 Dec 2027, not before', () => {
    expect(cal.isYearReviewUnlocked(d('2027-11-30'))).toBe(false);
    expect(cal.isYearReviewUnlocked(d('2027-12-01'))).toBe(true);
    expect(cal.daysUntilReview(d('2026-12-01'))).toBe(365);
    expect(cal.daysUntilReview(d('2027-11-30'))).toBe(1);
  });

  it('case 8: Upper A is on Fri 4 Dec in week 1, then on Mondays', () => {
    expect(cal.scheduledDate('upper_a', 1)).toBe('2026-12-04');
    expect(cal.scheduledDate('upper_a', 2)).toBe('2026-12-07');
    expect(cal.scheduledDate('upper_a', 3)).toBe('2026-12-14');
  });

  it('schedules the rest of week 1 on their normal weekdays', () => {
    expect(cal.scheduledDate('upper_b', 1)).toBe('2026-12-02');
    expect(cal.scheduledDate('lower_a', 1)).toBe('2026-12-03');
    expect(cal.scheduledDate('sprints_core', 1)).toBe('2026-12-05');
  });

  it('rejects bad input', () => {
    expect(() => cal.week(0)).toThrow(RangeError);
    expect(() => cal.scheduledDate('nope', 2)).toThrow();
  });
});
