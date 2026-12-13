import { ESTIMATE } from '../config/estimates';
import { sprintBlockFor } from '../program/yearMap';
import type { ItemPlan, SessionPlan } from './plan';
import { setsFor } from './rx';

const mid = (v: number | string): number => {
  if (typeof v === 'number') return v;
  const nums = v.match(/\d+/g)?.map(Number) ?? [];
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
};

/** Relative time an item takes, in seconds. Only the ratio between items matters. */
export function itemWeight(item: ItemPlan, isDeload = false): number {
  const t = item.template;
  if (t.type === 'checklist_block') return ESTIMATE.checklistBlockMin * 60;
  if (t.type === 'sprint') {
    const block = sprintBlockFor(t.blocks ?? [], item.week);
    if (!block) return 0;
    return mid(block.reps) * (isDeload ? 0.5 : 1) * (mid(block.rest_sec_range.join('-')) + ESTIMATE.sprintSecPerRep);
  }
  const sets = setsFor(item, isDeload) ?? 1;
  const sides = item.rx.per_side ? 2 : 1;
  return sets * (ESTIMATE.workSecPerSet * sides + (item.rx.rest_sec ?? 0));
}

/**
 * The session's est_minutes, scaled by the share of its time the given items take (fewer sets on a deload).
 * est_minutes covers the original items, so ones added later (from_week) add their own time on top.
 */
export function minutesFor(session: SessionPlan, items: readonly ItemPlan[], isDeload = false): number {
  const total = session.items.filter((i) => !i.template.from_week).reduce((sum, i) => sum + itemWeight(i), 0);
  if (total === 0) return 0;
  const part = items.reduce((sum, i) => sum + itemWeight(i, isDeload), 0);
  return Math.round((session.template.est_minutes * part) / total);
}
