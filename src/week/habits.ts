import { addDays, isoWeekday, type LocalDate } from '../date/civil';
import type { Seed } from '../seed/schema';
import { habitKey, type WeekState } from './events';

export type Habit = Seed['daily_habits'][number];

/** Habits that apply on a date: daily ones always, rest-day ones on rest days (seed weekly_schedule). */
export function habitsOn(seed: Seed, date: LocalDate): Habit[] {
  const restDay = seed.weekly_schedule.find((d) => d.weekday === isoWeekday(date))?.session_id === null;
  return seed.daily_habits.filter((h) => h.frequency === 'daily' || (/rest day/i.test(h.frequency) && restDay));
}

/** Required habits are the ones not marked `required: false`. */
const required = (seed: Seed, date: LocalDate) => habitsOn(seed, date).filter((h) => h.required !== false);

/**
 * Days in a row with every required habit done. Today counts once done; until then the
 * streak runs to yesterday, so an unfinished morning never shows a broken streak.
 */
export function habitStreak(seed: Seed, state: WeekState, today: LocalDate, start: LocalDate): number {
  const allDone = (d: LocalDate) => required(seed, d).every((h) => state.habits.has(habitKey(d, h.id)));
  let day = allDone(today) ? today : addDays(today, -1);
  let n = 0;
  while (day >= start && allDone(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
