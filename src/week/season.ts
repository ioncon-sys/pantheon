import { mondayOf, type LocalDate } from '../date/civil';
import type { Seed } from '../seed/schema';
import type { Since } from './events';

type Program = Pick<Seed['program'], 'start_date' | 'timezone'>;

/** Before the program's first day the app is a warm-up: week 1's plan, fresh each Monday, earning nothing. */
export const isWarmUp = (program: Program, today: LocalDate): boolean => today < program.start_date;

/**
 * The first day whose records count. From day 1 that is the start date, so anything logged earlier
 * only supplies the weights. In the warm-up it is this week's Monday, so each week starts clean.
 */
export function countingFrom(program: Program, today: LocalDate): Since {
  return { from: isWarmUp(program, today) ? mondayOf(today) : program.start_date, timeZone: program.timezone };
}
