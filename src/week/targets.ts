import type { ProgramCalendar } from '../date/program';
import type { LocalDate } from '../date/civil';
import { equipmentOf, loadScale, type Equipment, type LoadScale } from '../engine/equipment';
import { nextTarget, type LoggedSession, type Mode, type Target } from '../engine/progression';
import type { Seed } from '../seed/schema';
import type { WeekState } from './events';
import type { ItemPlan, SessionPlan } from './plan';

export interface VariantInfo {
  /** "itemId@location": the unit progression is tracked by. */
  variant: string;
  equipment: Equipment;
  scale?: LoadScale;
  mode: Mode | 'none';
}

export function variantInfo(item: ItemPlan, session: SessionPlan, seed: Seed): VariantInfo {
  const t = item.template;
  const equipment = equipmentOf(t, item.rx, session.location, session.template.location);
  const mode: VariantInfo['mode'] =
    t.type === 'sprint' || t.type === 'checklist_block' ? 'none' : t.type === 'timed' ? 'timed' : t.type === 'distance' ? 'carry' : equipment === 'bodyweight' ? 'reps' : 'load';
  return { variant: `${t.id}@${session.location}`, equipment, scale: loadScale(equipment, session.location, seed), mode };
}

/**
 * Logged sessions for a variant before a given week, oldest first. Sessions carried over a reset
 * come first as week 0: the progression builds on them, and nothing else counts them.
 */
export function historyFor(state: WeekState, variant: string, beforeWeek: number, calendar: ProgramCalendar): LoggedSession[] {
  const out: LoggedSession[] = (state.carried.get(variant) ?? []).map((c) => ({ on: c.on, at: c.at, week: 0, isDeload: calendar.isDeload(Math.max(1, c.week)), sets: c.sets, technique: c.technique }));
  for (const [key, r] of state.items) {
    if (r.status !== 'done' || !r.log || r.log.variant !== variant || !r.completedOn) continue;
    const week = Number(key.slice(1, key.indexOf(':')));
    if (week >= beforeWeek) continue;
    out.push({ on: r.completedOn, at: r.at ?? 0, week, isDeload: calendar.isDeload(week), sets: r.log.sets, technique: r.log.technique });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The engine's target for one item in its week, or undefined for items with no numbers (warm-up, sprints). */
export function targetFor(item: ItemPlan, info: VariantInfo, state: WeekState, seed: Seed, calendar: ProgramCalendar, today: LocalDate): Target | undefined {
  if (info.mode === 'none') return undefined;
  const history = historyFor(state, info.variant, item.week, calendar);
  const lastAt = history.at(-1)?.at ?? 0;
  const itemId = item.template.id;
  const excusedSinceLast = [...state.items].some(([k, r]) => k.endsWith(`:${itemId}`) && r.status === 'excused' && (r.at ?? 0) > lastAt);
  return nextTarget({
    item: item.template,
    rx: item.rx,
    scale: info.scale,
    mode: info.mode,
    history,
    override: state.overrides.get(info.variant),
    isDeload: calendar.isDeload(item.week),
    today,
    deload: seed.program.deload,
    stallWeeks: seed.progression.stall_flag_weeks,
    excusedSinceLast,
  });
}
