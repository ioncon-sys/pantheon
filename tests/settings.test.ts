import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { withProgram } from '../src/seed/equipment';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';

let n = 0;
const ev = (e: NewEvent): PantheonEvent => ({ ...e, id: `z${++n}`, at: ++n }) as PantheonEvent;

describe('deload rhythm', () => {
  it('every 5 weeks makes weeks 5 and 10 deloads instead of 6 and 12', () => {
    const cal = createCalendar(withProgram(seed, { deloadEvery: 5 }));
    expect([5, 6, 10, 12].map(cal.isDeload)).toEqual([true, false, true, false]);
  });
  it('the latest setting wins and survives a fold', () => {
    const st = foldEvents([ev({ kind: 'program', week: 1, deloadEvery: 4 }), ev({ kind: 'program', week: 1, deloadEvery: 8 })]);
    expect(st.program).toEqual({ deloadEvery: 8 });
  });
});

describe('start over', () => {
  const done = ev({ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') });
  const eq = ev({ kind: 'equipment', week: 1, homeMicroPlates: [2.5] });
  const archive = ev({ kind: 'archive', week: 1, archived: true });
  const after = ev({ kind: 'done', week: 1, key: 'w1:lb_2a', on: d('2026-12-02') });

  it('hides everything before the marker but keeps settings', () => {
    const st = foldEvents([done, eq, archive, after]);
    expect(st.items.has('w1:lb_1')).toBe(false);
    expect(st.items.has('w1:lb_2a')).toBe(true);
    expect(st.equipment).toEqual({ homeMicroPlates: [2.5] });
    expect(st.archivedAt).toBe(archive.at);
  });

  it('restoring brings the history back; nothing was ever deleted', () => {
    const st = foldEvents([done, eq, archive, after, ev({ kind: 'archive', week: 1, archived: false })]);
    expect(st.items.has('w1:lb_1')).toBe(true);
    expect(st.items.has('w1:lb_2a')).toBe(true);
    expect(st.archivedAt).toBeUndefined();
  });
});
