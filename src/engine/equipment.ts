import type { ItemTemplate, Location, Seed } from '../seed/schema';
import type { Prescription } from '../seed/variants';
import { PROGRESSION } from '../config/progression';

export type Equipment = 'dumbbell' | 'smith' | 'machine' | 'barbell' | 'bodyweight' | 'none';

/** Load options for a piece of equipment: a fixed list (home dumbbells) or a fine step. */
export type LoadScale =
  | { kind: 'discrete'; loads: readonly number[] }
  | { kind: 'step'; step: number; min: number; max?: number };

/**
 * The seed names equipment in prose ("Smith Romanian deadlift"), so the first equipment
 * word in the variant's name decides, unless the variant states its kit. Covered for every variant in tests.
 */
const KEYWORDS: [RegExp, Equipment][] = [
  [/\bsmith\b/, 'smith'],
  [/\bcable\b|\bmachine\b|\bpulldown\b|\bpec-deck\b/, 'machine'],
  [/\bbarbell\b|\bez bar\b/, 'barbell'],
  [/\bdb\b|\bdbs\b|\bdumbbells?\b|\bkettlebell\b/, 'dumbbell'],
  [/\broman chair\b|\bpush-up\b|\bpull-up\b|\bhanging\b|\bab wheel\b|\bdead bug\b|\bband\b/, 'bodyweight'],
];

export function equipmentOf(item: ItemTemplate, rx: Pick<Prescription, 'exercise' | 'kit'>, location: Location, sessionLocation: Location): Equipment {
  if (item.type === 'sprint' || item.type === 'checklist_block') return 'none';
  if (item.progression === 'bodyweight' || item.type === 'timed') return 'bodyweight';
  if (rx.kit) return rx.kit;
  // The item's equipment field describes the default location's exercise (or both, without variants).
  const extra = location === sessionLocation || !item.variants ? (item.equipment ?? '') : '';
  const text = `${rx.exercise} ${extra}`.toLowerCase();
  let best: { at: number; eq: Equipment } | undefined;
  for (const [re, eq] of KEYWORDS) {
    const m = re.exec(text);
    if (m && (!best || m.index < best.at)) best = { at: m.index, eq };
  }
  // At home the only loadable kit is dumbbells.
  return best?.eq ?? (location === 'home' ? 'dumbbell' : 'none');
}

/**
 * Loads for this equipment. Every load goes up in plain 5 lb steps with no ceiling, home dumbbells included
 * (Casey, 19 Dec 2026: his home pairs go up in 10s and he adjusts for that himself). Only the Smith machine
 * starts at its empty bar (seed equipment_profiles).
 */
export function loadScale(equipment: Equipment, _location: Location, seed: Seed): LoadScale | undefined {
  const step = PROGRESSION.loadStepLb;
  switch (equipment) {
    case 'dumbbell':
    case 'machine':
    case 'barbell':
      return { kind: 'step', step, min: step };
    case 'smith':
      return { kind: 'step', step, min: seed.progression.equipment_profiles.office.smith_machine.empty_bar_lb };
    case 'bodyweight':
      return { kind: 'step', step, min: 0 };
    case 'none':
      return undefined;
  }
}

export const maxLoad = (s: LoadScale): number | undefined => (s.kind === 'discrete' ? s.loads.at(-1) : s.max);

export function nextLoad(s: LoadScale, load: number): number | undefined {
  if (s.kind === 'discrete') return s.loads.find((l) => l > load);
  const next = Math.max(s.min, load + s.step);
  return s.max !== undefined && next > s.max ? undefined : next;
}

/** Heaviest available load at or below `limit`. */
export function loadAtOrBelow(s: LoadScale, limit: number): number | undefined {
  if (s.kind === 'discrete') return [...s.loads].reverse().find((l) => l <= limit + 1e-9);
  if (limit < s.min) return undefined;
  return s.min + Math.floor((limit - s.min) / s.step + 1e-9) * s.step;
}

/** Every pickable load, for steppers. Step scales list up to a sensible cap. */
export function loadOptions(s: LoadScale, around = 0): number[] {
  if (s.kind === 'discrete') return [...s.loads];
  const top = s.max ?? Math.max(s.min + s.step * 40, around * 2);
  const out: number[] = [];
  for (let l = s.min; l <= top + 1e-9; l += s.step) out.push(Math.round(l * 10) / 10);
  return out;
}
