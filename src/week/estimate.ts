import { ESTIMATE } from '../config/estimates';
import { sprintBlockFor } from '../program/yearMap';
import type { ItemPlan, SessionPlan } from './plan';

const mid = (v: number | string): number => {
  if (typeof v === 'number') return v;
  const nums = v.match(/\d+/g)?.map(Number) ?? [];
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
};

/** Relative time an item takes, in seconds. Only the ratio between items matters. */
export function itemWeight(item: ItemPlan): number {
  const t = item.template;
  if (t.type === 'checklist_block') return ESTIMATE.checklistBlockMin * 60;
  if (t.type === 'sprint') {
    const block = sprintBlockFor(t.blocks ?? [], item.week);
    if (!block) return 0;
    return mid(block.reps) * (mid(block.rest_sec_range.join('-')) + ESTIMATE.sprintSecPerRep);
  }
  const sets = item.rx.sets ?? 1;
  const sides = item.rx.per_side ? 2 : 1;
  return sets * (ESTIMATE.workSecPerSet * sides + (item.rx.rest_sec ?? 0));
}

/** The session's est_minutes, scaled by the share of its time the given items take. */
export function minutesFor(session: SessionPlan, items: readonly ItemPlan[]): number {
  const total = session.items.reduce((sum, i) => sum + itemWeight(i), 0);
  if (total === 0) return 0;
  const part = items.reduce((sum, i) => sum + itemWeight(i), 0);
  return Math.round((session.template.est_minutes * part) / total);
}
