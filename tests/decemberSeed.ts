import raw from '../data/program.seed.json';
import { parseSeed } from '../src/seed/load';

/**
 * The program on its first calendar: a Tuesday start (1 Dec 2026) with Monday's session moved by an override.
 * The live seed starts on 1 January 2027; these dates keep the mid-week-start rules under test.
 */
export const seed = parseSeed({
  ...raw,
  program: {
    ...raw.program,
    start_date: '2026-12-01',
    review_date: '2027-12-01',
    first_week_end_date: '2026-12-06',
    week_1_overrides: [{ session_id: 'upper_a', scheduled_date: '2026-12-04', reason: 'Program starts on a Tuesday, so Monday\'s Upper A is moved to Friday of week 1.' }],
  },
});
