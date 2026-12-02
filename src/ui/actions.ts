import type { LocalDate } from '../date/civil';
import type { SetLog, Target, Technique } from '../engine/progression';
import type { Location } from '../seed/schema';
import { seed } from '../seed/load';
import { db, record, recordAll } from '../store/db';
import type { EquipmentSettings, ExcuseReason, SkipReason } from '../week/events';
import type { ItemPlan } from '../week/plan';
import { readPref } from './hooks';

export const haptic = (ms: number | number[] = 8) => {
  // Browsers refuse vibration before the first tap; skip it rather than log an error.
  const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
  if (active && readPref('haptics', seed.program.haptics_default)) navigator.vibrate?.(ms);
};

/** Target as logged sets: what one-tap check records ("assumes prescribed"). */
export function setsFromTarget(t: Target): SetLog[] {
  return Array.from({ length: t.sets }, (_, i) => ({
    load: t.load,
    reps: t.reps?.[i],
    seconds: t.seconds?.[i],
    distance_m: t.distance_m,
  }));
}

/** One tap: logs the prescribed target when there is one, otherwise just marks the item done. */
export const check = (item: ItemPlan, today: LocalDate, variant: string, target?: Target) => {
  haptic();
  if (target?.status === 'set') {
    return record(db, { kind: 'sets', week: item.week, key: item.key, on: today, variant, sets: setsFromTarget(target), technique: target.technique });
  }
  return record(db, { kind: 'done', week: item.week, key: item.key, on: today });
};

export const logSets = (
  item: ItemPlan,
  today: LocalDate,
  variant: string,
  sets: SetLog[],
  extra: { technique?: Technique; effort?: number; notes?: string } = {},
) => {
  haptic([8, 40, 8]);
  return record(db, { kind: 'sets', week: item.week, key: item.key, on: today, variant, sets, ...extra });
};

export const setTarget = (item: ItemPlan, today: LocalDate, variant: string, load?: number, reps?: number) =>
  record(db, { kind: 'target', week: item.week, variant, on: today, load, reps });

export const reset = (item: ItemPlan, today: LocalDate) => record(db, { kind: 'reset', week: item.week, key: item.key, on: today });

export const skip = (item: ItemPlan, today: LocalDate, reason?: SkipReason) =>
  record(db, { kind: 'skip', week: item.week, key: item.key, on: today, reason });

/** Excuses every given item in one go (one item, or the pending rest of a session). */
export const excuse = (items: readonly ItemPlan[], today: LocalDate, reason: ExcuseReason) =>
  recordAll(db, items.map((i) => ({ kind: 'excuse' as const, week: i.week, key: i.key, on: today, reason })));

export const setLocation = (week: number, sessionId: string, location: Location) =>
  record(db, { kind: 'location', week, sessionId, location });

export const setHabit = (week: number, on: LocalDate, habitId: string, done: boolean) => {
  if (done) haptic();
  return record(db, { kind: 'habit', week, on, habitId, done });
};

export const substitute = (items: readonly ItemPlan[], today: LocalDate, s: { activity: string; minutes: number; effort?: number; notes?: string }) => {
  haptic([8, 40, 8]);
  return recordAll(db, items.map((i) => ({ kind: 'substitute' as const, week: i.week, key: i.key, on: today, ...s })));
};

export const checkIn = (week: number, on: LocalDate, lb: number) => {
  haptic();
  return record(db, { kind: 'checkin', week, on, bodyweight_lb: lb });
};

export const saveEquipment = (week: number, settings: EquipmentSettings) => record(db, { kind: 'equipment', week, ...settings });

export const saveProgram = (week: number, deloadEvery: number) => record(db, { kind: 'program', week, deloadEvery });

/** Start over (archived: true) or restore (false). Nothing is deleted either way. */
export const setArchived = (week: number, archived: boolean) => record(db, { kind: 'archive', week, archived });
