import type { CSSProperties } from 'react';
import type { LocalDate } from '../date/civil';
import { fullDate } from '../date/format';
import type { YearWeek } from '../program/yearMap';
import type { Seed } from '../seed/schema';

/** What the year screens need to know to describe any week. */
export interface WeekFacts {
  currentWeek: number;
  deload: Seed['program']['deload'];
  reviewDate: LocalDate;
  /** Completion ratio for weeks that have started, by week number. */
  completion?: Map<number, number>;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** The share of a started week that is done, from 0 to 1. */
export const shareDone = (w: YearWeek, f: WeekFacts) => (w.number <= f.currentWeek ? f.completion?.get(w.number) : undefined);

/** A week in plain sentences: where it sits, how much is done, and what its plan holds. */
export function describeWeek(w: YearWeek, f: WeekFacts): string[] {
  const done = shareDone(w, f);
  return [
    w.number === f.currentWeek ? 'This week.' : '',
    done !== undefined ? `${Math.round(done * 100)}% done.` : '',
    w.isDeload ? `Deload: half the sets, loads at about ${pct(f.deload.load_multiplier)}.` : '',
    w.sprintBlock
      ? `Sprints: ${w.sprintBlock.reps} × ${w.sprintBlock.distance_m} m at ${w.sprintBlock.effort_pct.replace('-', '–')}${/\d$/.test(w.sprintBlock.effort_pct) ? '%' : ''}${w.isDeload ? ', reps halved' : ''}.`
      : '',
    w.isReviewWeek ? `Year review on ${fullDate(f.reviewDate)}.` : '',
  ].filter(Boolean);
}

/** The sentences for one week, with a small pie beside the share done. */
export function WeekLines({ week, facts, lead }: { week: YearWeek; facts: WeekFacts; lead?: string }) {
  return (
    <>
      {[...(lead ? [lead] : []), ...describeWeek(week, facts)].map((line) => (
        <p key={line} className="ym-detail-line">
          {line.endsWith('% done.') && <span className="ym-pie" style={{ '--share': shareDone(week, facts) ?? 0 } as CSSProperties} aria-hidden />}
          {line}
        </p>
      ))}
    </>
  );
}
