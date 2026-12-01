import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { isLateDone, itemTiming } from '../src/date/timing';

const lowerB = { scheduledDate: d('2026-12-01'), weekEnd: d('2026-12-06') };

describe('item timing', () => {
  it('case 2: unchecked Lower B is overdue on Wed 2 Dec and missed on Mon 7 Dec', () => {
    const item = { ...lowerB, status: 'pending' as const };
    expect(itemTiming(item, d('2026-12-01'))).toEqual({ kind: 'due', scheduledToday: true });
    expect(itemTiming(item, d('2026-12-02'))).toEqual({ kind: 'overdue', daysLate: 1 });
    expect(itemTiming(item, d('2026-12-06'))).toEqual({ kind: 'overdue', daysLate: 5 });
    expect(itemTiming(item, d('2026-12-07'))).toEqual({ kind: 'missed' });
  });

  it('case 3: completed Thu 3 Dec for Tue 1 Dec is late-done; scheduled date is unchanged', () => {
    const item = { ...lowerB, status: 'done' as const, completedOn: d('2026-12-03') };
    const t = itemTiming(item, d('2026-12-10'));
    expect(t).toEqual({ kind: 'done', daysLate: 2 });
    expect(isLateDone(t)).toBe(true);
    expect(item.scheduledDate).toBe('2026-12-01');
  });

  it('done early or on time is not late; a finished item is never missed', () => {
    const early = itemTiming({ ...lowerB, status: 'done', completedOn: d('2026-11-30') }, d('2026-12-20'));
    expect(early).toEqual({ kind: 'done', daysLate: 0 });
    expect(isLateDone(early)).toBe(false);
  });

  it('a session before its day is upcoming', () => {
    const upperA = { scheduledDate: d('2026-12-04'), weekEnd: d('2026-12-06'), status: 'pending' as const };
    expect(itemTiming(upperA, d('2026-12-02'))).toEqual({ kind: 'upcoming', scheduledToday: false });
  });

  it('skipped, excused and substituted are never overdue or missed', () => {
    for (const status of ['skipped', 'excused', 'substituted'] as const) {
      expect(itemTiming({ ...lowerB, status }, d('2026-12-09')).kind).toBe(status);
    }
  });
});
