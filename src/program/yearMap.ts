import type { ProgramCalendar, ProgramWeek } from '../date/program';
import type { ItemTemplate } from '../seed/schema';

type SprintBlock = NonNullable<ItemTemplate['blocks']>[number];

/** The sprint block whose `weeks` range ("1-2", "5+") contains the week. */
export function sprintBlockFor(blocks: readonly SprintBlock[], week: number): SprintBlock | undefined {
  return blocks.find((b) => {
    const [lo, hi] = b.weeks.split(/[-+]/).map(Number);
    return b.weeks.endsWith('+') ? week >= lo! : week >= lo! && week <= hi!;
  });
}

export interface YearWeek extends ProgramWeek {
  sprintBlock?: SprintBlock;
  isReviewWeek: boolean;
}

/** Every program week from week 1 to the week holding the review date. */
export function yearMap(calendar: ProgramCalendar, sprintBlocks: readonly SprintBlock[]): YearWeek[] {
  const last = calendar.weekNumberOf(calendar.review)!;
  return Array.from({ length: last }, (_, i) => {
    const week = calendar.week(i + 1);
    return { ...week, sprintBlock: sprintBlockFor(sprintBlocks, week.number), isReviewWeek: week.number === last };
  });
}
