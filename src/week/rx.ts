import { sprintBlockFor } from '../program/yearMap';
import type { ItemPlan } from './plan';

const range = (lo?: number, hi?: number) => (lo === undefined ? '' : lo === hi || hi === undefined ? `${lo}` : `${lo}–${hi}`);
const dash = (s: string) => s.replace(/-/g, '–');
/** Sprint reps on a deload week: halved, rounded up ("6-8" -> "3-4"). */
export const halveReps = (reps: number | string) =>
  typeof reps === 'number' ? `${Math.ceil(reps / 2)}` : reps.replace(/\d+/g, (n) => String(Math.ceil(Number(n) / 2)));

/** Sets for the week: halved (rounded up) on a deload week. SPEC 6. */
export function setsFor(item: ItemPlan, isDeload: boolean): number | undefined {
  const sets = item.rx.sets;
  return sets !== undefined && isDeload ? Math.ceil(sets / 2) : sets;
}

/** The prescription as one short line, e.g. "4 × 6–10 · 1–3 left in the tank". */
export function formatRx(item: ItemPlan, isDeload: boolean): string {
  const t = item.template;
  const side = item.rx.per_side ? ' each side' : '';
  const sets = setsFor(item, isDeload);
  switch (t.type) {
    case 'checklist_block':
      return 'Warm-up checklist';
    case 'sprint': {
      const b = sprintBlockFor(t.blocks ?? [], item.week);
      if (!b) return 'Sprints';
      const reps = isDeload ? halveReps(b.reps) : String(b.reps);
      const effort = /\d$/.test(b.effort_pct) ? `${dash(b.effort_pct)}%` : b.effort_pct;
      return `${dash(reps)} × ${dash(String(b.distance_m))} m · ${effort}`;
    }
    case 'timed':
      return `${sets} × ${range(t.seconds_min, t.seconds_max)} s`;
    case 'distance':
      return `${sets} × ${t.distance_m} m${side}`;
    case undefined: {
      const rir = t.rir ? ` · ${dash(t.rir)} left in the tank` : '';
      return `${sets} × ${range(item.rx.reps_min, item.rx.reps_max)}${side}${rir}`;
    }
  }
}
