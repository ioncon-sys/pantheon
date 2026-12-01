import { describe, expect, it } from 'vitest';
import { addDays, diffDays, fromDayNumber, isLocalDate, isoWeekday, localDate as d, mondayOf, toDayNumber } from '../src/date/civil';

describe('civil date arithmetic', () => {
  it('round-trips day numbers for years 0001 to 9999', () => {
    for (let n = -719_162; n <= 2_932_896; n += 997) expect(toDayNumber(fromDayNumber(n))).toBe(n);
    expect(toDayNumber(d('1970-01-01'))).toBe(0);
  });

  it('knows weekdays (1 = Monday)', () => {
    expect(isoWeekday(d('2026-12-01'))).toBe(2);
    expect(isoWeekday(d('2026-11-30'))).toBe(1);
    expect(isoWeekday(d('2027-03-14'))).toBe(7);
    expect(isoWeekday(d('2027-12-01'))).toBe(3);
  });

  it('adds days across month, year and leap boundaries', () => {
    expect(addDays(d('2026-12-31'), 1)).toBe('2027-01-01');
    expect(addDays(d('2028-02-28'), 1)).toBe('2028-02-29');
    expect(addDays(d('2027-02-28'), 1)).toBe('2027-03-01');
    expect(diffDays(d('2026-12-01'), d('2027-12-01'))).toBe(365);
  });

  it('finds the Monday of a week, including from a Sunday', () => {
    expect(mondayOf(d('2026-12-06'))).toBe('2026-11-30');
    expect(mondayOf(d('2027-03-14'))).toBe('2027-03-08');
  });

  it('rejects invalid dates', () => {
    expect(isLocalDate('2027-02-29')).toBe(false);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('2026-1-01')).toBe(false);
    expect(() => d('nope')).toThrow();
  });
});
