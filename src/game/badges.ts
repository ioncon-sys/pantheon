import type { LocalDate } from '../date/civil';
import type { LoggedSet } from './stats';
import type { GameState } from './xp';

export interface Badge {
  id: string;
  title: string;
  detail: string;
  earnedOn?: LocalDate;
  /** For badges not yet earned: how far along, as a fraction from 0 to 1. */
  progress?: number;
}

/** Round-number tonnage milestones, with a rough real-world equivalent (SPEC 10). */
const TONNAGE: [number, string][] = [
  [10_000, 'about two pickup trucks'],
  [50_000, 'about ten pickup trucks'],
  [100_000, 'about an empty Boeing 737'],
  [500_000, 'more than a blue whale'],
  [1_000_000, 'about a fully loaded Boeing 747'],
];
const STREAKS = [4, 8, 12, 26, 52];

/** A real-world comparison for a lifetime total: the biggest milestone passed, e.g. "more than ten pickup trucks". */
export function liftedLike(lb: number): string | undefined {
  const passed = TONNAGE.filter(([t]) => lb >= t).at(-1);
  return passed ? `More than ${passed[1].replace(/^about /, '').replace(/^more than /, '')}` : undefined;
}
const fmt = new Intl.NumberFormat('en-CA');

/** Every badge, earned or not, in display order. Only measurable badges are listed. */
export function badges(
  sets: LoggedSet[],
  game: GameState,
  sprints: { on: LocalDate; sec: number }[] = [],
  /** Exercise names by item id, from the program. */
  itemNames: ReadonlyMap<string, string> = new Map(),
): Badge[] {
  const out: Badge[] = [];

  let running = 0;
  const crossed = new Map<number, LocalDate>();
  for (const s of sets) {
    running += s.tonnage;
    for (const [t] of TONNAGE) if (running >= t && !crossed.has(t)) crossed.set(t, s.on);
  }
  for (const [t, like] of TONNAGE) out.push({ id: `tonnage-${t}`, title: `${fmt.format(t)} lb lifted`, detail: `That's ${like}.`, earnedOn: crossed.get(t), progress: Math.min(1, running / t) });

  const weekEnd = (week: number) => game.events.filter((e) => e.week === week && e.type === 'week')[0]?.on;
  const firstFull = game.weeks.find((w) => w.outcome === 'complete' || w.outcome === 'paused');
  out.push({ id: 'first-week', title: 'First full week', detail: 'Every item done, swapped or excused.', earnedOn: firstFull ? weekEnd(firstFull.week) : undefined });

  for (const n of STREAKS) {
    // A streak of n is reached in the week whose result takes it to n.
    const w = game.weeks.find((x) => x.outcome === 'complete' && x.streakBefore + 1 === n);
    out.push({ id: `streak-${n}`, title: `${n}-week streak`, detail: `${n} complete weeks in a row.`, earnedOn: w ? weekEnd(w.week) : undefined, progress: Math.min(1, game.streak / n) });
  }

  const sessions = game.events.filter((e) => e.type === 'session');
  out.push({ id: 'sessions-100', title: '100 sessions', detail: 'A hundred sessions finished.', earnedOn: sessions[99]?.on, progress: Math.min(1, sessions.length / 100) });

  const fast = sprints.find((s) => s.sec < 30);
  out.push({ id: 'sprint-sub-30', title: 'Sub-30-second sprint block', detail: 'All your sprint reps in under 30 seconds of running.', earnedOn: fast?.on });

  const pullUp = sets.find((s) => /pull-up/i.test(s.exercise) && s.reps >= 10);
  out.push({ id: 'pullups-10', title: '10 pull-ups', detail: 'Ten in one set.', earnedOn: pullUp?.on });

  const firstPr = new Map<string, LocalDate>();
  for (const p of [...game.prs].sort((a, b) => a.on.localeCompare(b.on))) {
    const item = p.variant.split('@')[0]!;
    if (!firstPr.has(item)) firstPr.set(item, p.on);
  }
  const short = (n: string) => n.split(/[,(]/)[0]!.trim();
  const names = new Map([...[...itemNames].map(([id, n]) => [id, short(n)] as const), ...sets.map((s) => [s.itemId, short(s.exercise)] as const)]);
  for (const [item, on] of firstPr) out.push({ id: `pr-${item}`, title: `First PR: ${names.get(item) ?? item}`, detail: 'Beat your own best.', earnedOn: on });

  return out;
}
