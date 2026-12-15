import { addDays, diffDays, type LocalDate } from './civil';
import type { Seed } from '../seed/schema';

export interface ProgramWeek {
  number: number;
  /** First day of the week that belongs to the program (week 1 starts on start_date, not Monday). */
  start: LocalDate;
  /** Monday of the week's seven scheduled days. A long first week opens before it. */
  monday: LocalDate;
  /** Sunday, the last day of the week. */
  end: LocalDate;
  isDeload: boolean;
}

export interface ProgramCalendar {
  start: LocalDate;
  review: LocalDate;
  timeZone: string;
  week(number: number): ProgramWeek;
  /** Week number containing `date`, or null before the program starts. */
  weekNumberOf(date: LocalDate): number | null;
  isDeload(weekNumber: number): boolean;
  /** Suggested date for a session in a given week (applies week_1_overrides). */
  scheduledDate(sessionId: string, weekNumber: number): LocalDate;
  isYearReviewUnlocked(today: LocalDate): boolean;
  daysUntilReview(today: LocalDate): number;
}

export function createCalendar(seed: Seed): ProgramCalendar {
  const { program } = seed;
  const start = program.start_date;
  // OPEN: Q14 the ten-day first week (Fri 1 Jan to Sun 10 Jan 2027) is the default until Casey confirms it.
  // Week 1 ends on the seed's first_week_end_date. After a late-week start that is the second Sunday,
  // so week 1 is long: the days before its Monday are a head start and no session is squeezed in.
  const firstMonday = addDays(program.first_week_end_date, -6);
  const deloadEvery = program.deload.every_n_weeks;
  const weekdayOf = new Map(seed.sessions.map((s) => [s.id, s.scheduled_weekday]));
  const overrides = new Map(program.week_1_overrides.map((o) => [o.session_id, o.scheduled_date]));

  const assertWeek = (n: number) => {
    if (!Number.isInteger(n) || n < 1) throw new RangeError(`Week number must be a positive integer, got ${n}`);
  };
  const isDeload = (n: number) => {
    assertWeek(n);
    return n % deloadEvery === 0;
  };

  return {
    start,
    review: program.review_date,
    timeZone: program.timezone,
    isDeload,
    week(n) {
      assertWeek(n);
      const monday = addDays(firstMonday, 7 * (n - 1));
      return { number: n, monday, start: n === 1 ? start : monday, end: addDays(monday, 6), isDeload: isDeload(n) };
    },
    weekNumberOf(date) {
      if (date < start) return null;
      return Math.max(1, Math.floor(diffDays(firstMonday, date) / 7) + 1);
    },
    scheduledDate(sessionId, n) {
      assertWeek(n);
      const weekday = weekdayOf.get(sessionId);
      if (weekday === undefined) throw new Error(`Unknown session "${sessionId}"`);
      const override = n === 1 ? overrides.get(sessionId) : undefined;
      return override ?? addDays(firstMonday, 7 * (n - 1) + weekday - 1);
    },
    isYearReviewUnlocked: (today) => today >= program.review_date,
    daysUntilReview: (today) => Math.max(0, diffDays(today, program.review_date)),
  };
}
