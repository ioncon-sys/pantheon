import type { LocalDate } from '../date/civil';
import type { Location } from '../seed/schema';
import { db, record, recordAll } from '../store/db';
import type { ExcuseReason, SkipReason } from '../week/events';
import type { ItemPlan } from '../week/plan';

const tap = () => navigator.vibrate?.(8);

export const check = (item: ItemPlan, today: LocalDate) => {
  tap();
  return record(db, { kind: 'done', week: item.week, key: item.key, on: today });
};

export const reset = (item: ItemPlan, today: LocalDate) => record(db, { kind: 'reset', week: item.week, key: item.key, on: today });

export const skip = (item: ItemPlan, today: LocalDate, reason?: SkipReason) =>
  record(db, { kind: 'skip', week: item.week, key: item.key, on: today, reason });

/** Excuses every given item in one go (one item, or the pending rest of a session). */
export const excuse = (items: readonly ItemPlan[], today: LocalDate, reason: ExcuseReason) =>
  recordAll(db, items.map((i) => ({ kind: 'excuse' as const, week: i.week, key: i.key, on: today, reason })));

export const setLocation = (week: number, sessionId: string, location: Location) =>
  record(db, { kind: 'location', week, sessionId, location });
