import type { Flag, SetLog, Target, Technique } from '../engine/progression';
import type { VariantInfo } from '../week/targets';
import { sprintSummary } from '../week/sprintLog';

const TECH: Record<Technique, string> = { tempo: '3 s lowering', pause: '1 s pause', harder: 'Harder variation' };
export const techniqueLabel = (t: Technique) => TECH[t];

const n = (x: number) => String(Math.round(x * 10) / 10);
const sameOrList = (xs: number[]) => (xs.every((x) => x === xs[0]) ? n(xs[0]!) : xs.map(n).join(', '));

function loadPart(load: number | undefined, info: VariantInfo): string {
  if (info.mode === 'reps' || info.mode === 'timed') return load ? `Bodyweight + ${n(load)} lb` : '';
  return load !== undefined ? `${n(load)} lb` : '';
}

/** "135 lb × 6", "30 lb × 12, 11, 10", "Bodyweight + 2.5 lb × 6", "45, 40, 35 s", "40 lb · 30 m". */
export function targetLine(t: Target, info: VariantInfo): string {
  const load = loadPart(t.load, info);
  let body: string;
  if (t.seconds) body = `${sameOrList(t.seconds)} s`;
  else if (info.mode === 'carry') body = `${t.distance_m} m`;
  else body = t.reps?.length ? `× ${sameOrList(t.reps)}` : '';
  const main = info.mode === 'carry' ? [load, body].filter(Boolean).join(' · ') : [load || (info.mode === 'reps' ? 'Bodyweight' : ''), body].filter(Boolean).join(' ');
  return t.technique ? `${main} · ${TECH[t.technique]}` : main;
}

/** What was logged: "135 × 8, 8, 7", "45, 40 s", "6 × 40 m". */
export function loggedLine(sets: SetLog[], info: VariantInfo, sprint: boolean): string {
  if (sprint) {
    if (!sets.length) return '';
    const s = sprintSummary(sets);
    const time = s.times.length > 1 ? `: ${s.times.join(', ')} s` : s.times.length ? ` in ${s.times[0]} s` : s.total ? ` in ${s.total} s` : '';
    return `${s.runs} × ${s.distance_m ?? '?'} m${time}${s.rest ? `, ${s.rest} s rest` : ''}`;
  }
  if (info.mode === 'timed') return `${sets.map((s) => s.seconds ?? 0).join(', ')} s`;
  if (info.mode === 'carry') return `${n(sets[0]?.load ?? 0)} lb · ${sets.map((s) => s.distance_m ?? 0).join(', ')} m`;
  const loads = sets.map((s) => s.load ?? 0);
  const reps = sets.map((s) => s.reps ?? 0).join(', ');
  if (loads.every((l) => l === loads[0])) return loads[0] ? `${loadPart(loads[0], info)} × ${reps}` : `${reps} reps`;
  return sets.map((s) => `${n(s.load ?? 0)}×${s.reps ?? 0}`).join(', ');
}

/** Short tags for flags worth seeing at a glance. Ember is reserved for overdue, so none use it. */
export const FLAG_TAG: Partial<Record<Flag, string>> = {
  jump: 'Up',
  confirm_jump: 'Ready to try',
  deload: 'Deload',
  returning: 'Easing back',
  hold: 'Hold',
  reduce: 'Lighter',
  ceiling: 'Equipment ceiling',
  stall: 'Stalled',
  override: 'Your target',
};
