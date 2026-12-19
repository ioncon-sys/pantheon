/**
 * Calibration (SPEC 10, M3): a near-perfect year reaches Zeus (level 35) partway through, around August, and
 * ends in the mid 40s, so the Zeus stories and his children's stories run to the end of the year (Casey, 19 Dec 2026).
 * Run with `npm run calibrate` to print the table. The year is played through the real engine:
 * every item and habit done, every target met exactly, deloads taken.
 */
import { describe, expect, it } from 'vitest';
import { addDays, isoWeekday, type LocalDate } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { godForLevel, levelForXp, xpForLevel } from '../src/config/game';
import { LAST_MYTH_LEVEL } from '../src/config/myths';
import type { SetLog, Target } from '../src/engine/progression';
import { computeGame, type XpEvent } from '../src/game/xp';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { targetFor, variantInfo, type VariantInfo } from '../src/week/targets';

const cal = createCalendar(seed);

/** The program week in which running XP first reaches `xp`, or undefined. */
function weekReaching(events: readonly XpEvent[], xp: number): number | undefined {
  const byWeek = new Map<number, number>();
  for (const e of events) byWeek.set(e.week, (byWeek.get(e.week) ?? 0) + e.amount);
  let total = 0;
  for (const w of [...byWeek.keys()].sort((a, b) => a - b)) {
    total += byWeek.get(w)!;
    if (total >= xp) return w;
  }
  return undefined;
}

function baseline(info: VariantInfo, t: Target, repsMin = 8): SetLog[] {
  const s = info.scale;
  const load = !s ? undefined : s.kind === 'discrete' ? s.loads[1] : info.mode === 'load' ? s.min + s.step * 8 : undefined;
  return Array.from({ length: t.sets }, () => ({ load, reps: info.mode === 'timed' ? undefined : repsMin + 1, seconds: info.mode === 'timed' ? 30 : undefined, distance_m: info.mode === 'carry' ? 30 : undefined }));
}

export function simulateYear({ weeks = 52, breakEvery = 0 } = {}) {
  const events: PantheonEvent[] = [];
  let clock = 0;
  const add = (e: NewEvent) => events.push({ ...e, id: `c${++clock}`, at: clock } as PantheonEvent);

  for (let w = 1; w <= weeks; w++) {
    const state = foldEvents(events);
    const plan = planWeek(seed, cal, w);
    for (const session of plan.sessions) {
      for (const item of session.items) {
        // An imperfect year: one optional item skipped every `breakEvery` weeks breaks that week.
        if (breakEvery && w % breakEvery === 0 && item.template.priority === 3) continue;
        const info = variantInfo(item, session, seed);
        const t = targetFor(item, info, state, seed, cal, session.scheduledDate);
        const base = { week: w, key: item.key, on: session.scheduledDate };
        if (!t) add({ kind: 'done', ...base });
        else if (t.status === 'find_start') add({ kind: 'sets', ...base, variant: info.variant, sets: baseline(info, t, item.rx.reps_min) });
        else {
          const sets: SetLog[] = Array.from({ length: t.sets }, (_, i) => ({ load: t.load, reps: t.reps?.[i], seconds: t.seconds?.[i], distance_m: t.distance_m }));
          add({ kind: 'sets', ...base, variant: info.variant, sets, technique: t.technique });
        }
      }
    }
    for (let day = 0; day < 7; day++) {
      const on: LocalDate = addDays(plan.week.monday, day);
      if (on < cal.start) continue;
      add({ kind: 'habit', week: w, on, habitId: 'mobility_morning', done: true });
      add({ kind: 'habit', week: w, on, habitId: 'mobility_evening', done: true });
      if (isoWeekday(on) === 5 || isoWeekday(on) === 7) add({ kind: 'habit', week: w, on, habitId: 'walk', done: true });
    }
  }
  const game = computeGame(seed, cal, foldEvents(events), cal.review);
  const level = levelForXp(game.total);
  return { game, level, god: godForLevel(level).name };
}

describe('calibration', () => {
  it('a near-perfect year reaches Zeus in late summer and ends in the mid 40s', () => {
    const { game, level, god } = simulateYear();
    const byType = Object.fromEntries(['set', 'exercise', 'session', 'week', 'pr', 'habit', 'lifted', 'lost'].map((t) => [t, game.events.filter((e) => e.type === t).reduce((s, e) => s + e.amount, 0)]));
    const zeusWeek = weekReaching(game.events, xpForLevel(35));
    console.table({ total: game.total, level, god, zeusWeek, streak: game.streak, prs: game.prs.length, ...byType });
    expect(level).toBeGreaterThanOrEqual(44);
    expect(level).toBeLessThanOrEqual(LAST_MYTH_LEVEL);
    expect(zeusWeek).toBeGreaterThanOrEqual(28);
    expect(zeusWeek).toBeLessThanOrEqual(38);
    // Casey: PRs make up about a third of all XP.
    expect(byType.pr! / game.total).toBeGreaterThan(0.3);
    expect(byType.pr! / game.total).toBeLessThan(0.37);
  });

  it('missing a few items every fifth week still reaches Zeus, but late in the year', () => {
    const { level, game } = simulateYear({ breakEvery: 5 });
    const lostXp = game.events.filter((e) => e.type === 'lost').reduce((t, e) => t + e.amount, 0);
    const zeusWeek = weekReaching(game.events, xpForLevel(35));
    console.table({ total: game.total, level, zeusWeek, longestStreak: game.longestStreak, lostLb: game.lost.reduce((t, l) => t + l.lb, 0), lostXp });
    expect(lostXp).toBeLessThan(0);
    expect(level).toBeGreaterThanOrEqual(35);
    expect(zeusWeek).toBeGreaterThan(40);
  });
});
