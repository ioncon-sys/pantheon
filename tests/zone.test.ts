import { describe, expect, it } from 'vitest';
import { localDateAt } from '../src/date/zone';

const at = (iso: string, tz: string) => localDateAt(new Date(iso), tz);

/**
 * DST mechanics are proven on America/Los_Angeles, which still changes clocks on
 * 14 March 2027 and 7 November 2027 (the rules Vancouver used until 2026).
 */
describe('local date across a DST change (America/Los_Angeles)', () => {
  const LA = 'America/Los_Angeles';

  it('uses UTC-8 before the change on Sunday 14 March 2027', () => {
    expect(at('2027-03-14T07:59:00Z', LA)).toBe('2027-03-13');
    expect(at('2027-03-14T08:00:00Z', LA)).toBe('2027-03-14');
  });

  it('uses UTC-7 after it: Sunday ends at 06:59Z, where a fixed -8h offset would be an hour off', () => {
    expect(at('2027-03-15T06:59:59Z', LA)).toBe('2027-03-14');
    expect(at('2027-03-15T07:00:00Z', LA)).toBe('2027-03-15');
  });

  it('handles the change back on 7 November 2027', () => {
    expect(at('2027-11-07T06:59:00Z', LA)).toBe('2027-11-06');
    expect(at('2027-11-08T07:59:00Z', LA)).toBe('2027-11-07');
    expect(at('2027-11-08T08:00:00Z', LA)).toBe('2027-11-08');
  });
});

/**
 * Records the tz database this app is built against. IANA tzdata now has British
 * Columbia on permanent UTC-7 from 8 March 2026 (no change in November 2026 or
 * March 2027). If this test fails, the tz rules changed: check SPEC section 2.
 * OPEN: raised with Casey; SPEC assumes a DST change on 14 March 2027.
 */
describe('America/Vancouver under current tzdata', () => {
  const VAN = 'America/Vancouver';

  it('is on UTC-7 all through the program year', () => {
    for (const day of ['2026-12-01', '2027-01-15', '2027-03-14', '2027-03-15', '2027-07-01', '2027-11-08', '2027-12-01']) {
      expect(at(`${day}T06:59:59Z`, VAN)).not.toBe(day); // 23:59:59 the previous evening
      expect(at(`${day}T07:00:00Z`, VAN)).toBe(day); // local midnight
    }
  });
});
