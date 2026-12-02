import { diffDays, type LocalDate } from '../date/civil';
import { shortWeekday, dayOfMonth } from '../date/format';
import { PROGRESSION as P } from '../config/progression';
import type { ItemTemplate } from '../seed/schema';
import type { Prescription } from '../seed/variants';
import { deloadTarget } from './deload';
import { loadAtOrBelow, loadOptions, maxLoad, nextLoad, type LoadScale } from './equipment';

export interface SetLog {
  load?: number;
  reps?: number;
  rir?: number;
  seconds?: number;
  distance_m?: number;
  /** Sprints: total running time for the block, in seconds. */
  time_sec?: number;
}

/** Progression ladder techniques for fixed loads (seed discrete_load_rules). */
export type Technique = 'tempo' | 'pause' | 'harder';

export interface LoggedSession {
  on: LocalDate;
  at: number;
  week: number;
  isDeload: boolean;
  sets: SetLog[];
  technique?: Technique;
}

export interface Override {
  at: number;
  on: LocalDate;
  load?: number;
  reps?: number;
}

/** How an item progresses: load (double progression), reps (bodyweight, then added load), timed, carry. */
export type Mode = 'load' | 'reps' | 'timed' | 'carry';

export type Flag = 'override' | 'deload' | 'returning' | 'jump' | 'confirm_jump' | 'after_jump' | 'hold' | 'reduce' | 'ceiling' | 'stall';

export interface Target {
  status: 'find_start' | 'set';
  sets: number;
  /** Per hand for dumbbells; added load for bodyweight work. */
  load?: number;
  reps?: number[];
  seconds?: number[];
  distance_m?: number;
  technique?: Technique;
  why: string;
  flags: Flag[];
}

export interface ProgressionInput {
  item: ItemTemplate;
  rx: Prescription;
  scale?: LoadScale;
  mode: Mode;
  /** This variant's logged sessions, oldest first. */
  history: LoggedSession[];
  override?: Override;
  isDeload: boolean;
  today: LocalDate;
  deload: { load_multiplier: number; fixed_load_rule: { min_ratio: number } };
  stallWeeks: number;
  /** An excuse (sick or hurt) was recorded for this item since its last session. */
  excusedSinceLast: boolean;
}

export const epley = (load: number, reps: number) => load * (1 + reps / 30);
const predictedReps = (e1rm: number, load: number) => Math.max(0, Math.floor(30 * (e1rm / load - 1) + 1e-9));
const repsWord = (n: number) => `${n} ${n === 1 ? 'rep' : 'reps'}`;
const lb = (x: number) => `${Math.round(x * 10) / 10} lb`;
const list = (xs: number[]) => xs.join(', ');
const when = (d: LocalDate) => `${shortWeekday(d)} ${dayOfMonth(d)}`;
const topLoad = (s: LoggedSession) => Math.max(0, ...s.sets.map((x) => x.load ?? 0));
const fill = (n: number, v: number) => Array.from({ length: n }, () => v);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const TECHNIQUE_TEXT: Record<Technique, string> = {
  tempo: 'a 3-second lowering',
  pause: 'a 1-second pause in the stretch',
  harder: 'the harder variation',
};

/** The target for the next session of one exercise variant, with the reason in plain English. */
export function nextTarget(input: ProgressionInput): Target {
  const { rx, mode, isDeload } = input;
  const baseSets = rx.sets ?? 1;
  const sets = isDeload ? Math.ceil(baseSets / 2) : baseSets;
  const working = input.history.filter((h) => !h.isDeload && h.sets.length > 0);
  const last = working.at(-1);

  if (input.override && (!last || input.override.at > last.at)) return fromOverride(input, sets, last);
  if (!last) return findStart(input, sets);

  const load = topLoad(last);
  if (isDeload) return deloadWeek(input, sets, load);
  if (input.excusedSinceLast && diffDays(last.on, input.today) > P.returnGapDays) return returning(input, sets, last, load);

  const t =
    mode === 'timed' ? timed(input, sets, last, load) : mode === 'carry' ? carry(input, sets, last, load) : reps(input, sets, working, last, load);
  return addStall(input, working, t);
}

function fromOverride(input: ProgressionInput, sets: number, last?: LoggedSession): Target {
  const o = input.override!;
  const reps = o.reps ?? input.rx.reps_min;
  const load = o.load ?? (last ? topLoad(last) : undefined);
  const what = [load !== undefined ? lb(load) : '', reps !== undefined ? `${reps} reps` : ''].filter(Boolean).join(' for ');
  return {
    status: 'set',
    sets,
    load,
    reps: reps !== undefined ? fill(sets, reps) : undefined,
    why: `You set ${what} on ${when(o.on)}. The next targets build from what you log.`,
    flags: ['override'],
  };
}

function findStart(input: ProgressionInput, sets: number): Target {
  const { rx, item, mode } = input;
  const range = `${rx.reps_min}–${rx.reps_max}`;
  const rir = item.rir ? ` with ${item.rir.replace('-', '–')} reps left in the tank` : '';
  const why =
    mode === 'reps'
      ? `First time on this one. Do as many good reps as you can${rir}. That session becomes your baseline.`
      : mode === 'timed'
        ? `First time on this one. Hold as long as you can with good form, aiming for ${item.seconds_min}–${item.seconds_max} s.`
        : mode === 'carry'
          ? `First time on this one. Pick a weight you can carry ${item.distance_m} m each side, standing tall.`
          : `First time on this variant. Find a weight you can lift for ${range} reps${rir}. That session becomes your baseline.`;
  return { status: 'find_start', sets, why, flags: [] };
}

function deloadWeek(input: ProgressionInput, sets: number, load: number): Target {
  const { scale, rx, deload } = input;
  if (input.mode === 'timed' || !scale || load === 0) {
    return {
      status: 'set',
      sets,
      load: load || undefined,
      reps: rx.reps_min !== undefined ? fill(sets, rx.reps_min) : undefined,
      why: 'Deload week: half the sets, and stop well short of failure.',
      flags: ['deload'],
    };
  }
  const d = deloadTarget(load, loadOptions(scale, load), deload.load_multiplier, deload.fixed_load_rule.min_ratio);
  return { status: 'set', sets, load: d.load, reps: rx.reps_min !== undefined ? fill(sets, rx.reps_min) : undefined, why: d.why, flags: ['deload'] };
}

function returning(input: ProgressionInput, sets: number, last: LoggedSession, load: number): Target {
  const days = diffDays(last.on, input.today);
  const lighter = input.scale && load > 0 ? (loadAtOrBelow(input.scale, load * P.returnRatio) ?? load) : load;
  return {
    status: 'set',
    sets,
    load: load > 0 ? lighter : undefined,
    reps: input.rx.reps_min !== undefined ? fill(sets, input.rx.reps_min) : undefined,
    why:
      lighter < load
        ? `Back after ${days} days off. About 10% lighter (${lb(lighter)}) for the first session, then pick up where you left off.`
        : `Back after ${days} days off. Start at the bottom of the range for the first session.`,
    flags: ['returning'],
  };
}

/** The lower bound of the item's RIR range, e.g. "1-3" -> 1. */
const rirFloor = (item: ItemTemplate) => Number(item.rir?.split('-')[0] ?? 0);

/** Double progression and, for fixed loads, the progression ladder. */
function reps(input: ProgressionInput, sets: number, working: LoggedSession[], last: LoggedSession, load: number): Target {
  const { item, rx, scale, mode } = input;
  const min = rx.reps_min!;
  const max = rx.reps_max!;
  const baseSets = rx.sets ?? 1;
  const got = last.sets.map((s) => s.reps ?? 0);
  const allAt = (n: number) => last.sets.length >= baseSets && got.every((r) => r >= n);
  const lastRir = last.sets.at(-1)?.rir;
  const rirOk = lastRir === undefined || lastRir >= rirFloor(item);
  const addRep = (cap: number) => got.slice(0, sets).concat(fill(Math.max(0, sets - got.length), min)).map((r) => clamp(r + 1, min, cap));
  const base = { status: 'set' as const, sets, load };

  // Hold and reduce rules. Misses right after a jump are expected and do not count.
  const misses = consecutiveMisses(working, min);
  const afterJump = isAfterJump(working, working.length - 1);
  if (misses >= P.reduceAfterMisses && scale && load > 0) {
    const lower = loadAtOrBelow(scale, load * P.reduceRatio);
    if (lower !== undefined && lower < load) {
      return { ...base, load: lower, reps: fill(sets, min), why: `Missed ${min} reps ${misses} sessions running at ${lb(load)}. Drop to ${lb(lower)} and build back up.`, flags: ['reduce'] };
    }
  }
  if (misses >= P.holdAfterMisses) {
    return { ...base, reps: addRep(max), technique: last.technique, why: `Missed the bottom of the range twice in a row. Hold ${lb(load)} and chase ${min}+ on every set.`, flags: ['hold'] };
  }
  if (afterJump && got.some((r) => r < min)) {
    return { ...base, reps: addRep(max), why: `New weight: ${lb(load)}. Fewer reps for a couple of sessions is normal. Add a rep where you can.`, flags: ['after_jump'] };
  }

  const next = scale ? nextLoad(scale, load) : undefined;
  const topHit = allAt(max) && rirOk;
  const fellShort = `Same ${lb(load)}. Add a rep to the sets that fell short last time (${list(got)}).`;

  // Fine steps (plates, stacks, added bodyweight load): classic double progression.
  if (!scale || scale.kind === 'step') {
    if (!topHit) return { ...base, reps: addRep(max), why: fellShort, flags: [] };
    if (next === undefined) return ceiling(input, sets, load, max);
    const how = mode === 'reps' ? `. Add ${lb(next - load)} with a belt or backpack.` : `, so +${lb(next - load)}.`;
    return { ...base, load: next, reps: fill(sets, min), why: `Hit ${max} reps on all ${baseSets} sets at ${lb(load)} last time${how}`, flags: ['jump'] };
  }

  // Fixed loads: jump only when ready, otherwise climb the ladder.
  const e1 = Math.max(...last.sets.map((s) => epley(s.load ?? 0, s.reps ?? 0)));
  const predicted = next !== undefined ? predictedReps(e1, next) : undefined;
  const ready = predicted !== undefined && predicted >= min - P.jumpSlack;
  const ext = max + (max > 15 ? P.extendedRepsHighRange : P.extendedReps);
  const mid = Math.round((min + max) / 2);
  const jump = (flags: Flag[], why: string): Target => ({ ...base, load: next, reps: fill(sets, min), why, flags });

  if (topHit && ready) {
    return jump(['jump'], `Top of the range on every set at ${lb(load)}. You should manage about ${predicted} reps with ${lb(next!)}, so move up. Fewer reps for a couple of sessions is normal.`);
  }
  const notYet = next !== undefined ? `${lb(next)} is still too big a jump: you would likely get ${predicted! > 0 ? `about ${repsWord(predicted!)}` : 'no clean reps'} there, and you need ${min - P.jumpSlack}` : `${lb(load)} is the heaviest you have here`;

  if (!last.technique) {
    if (allAt(ext)) {
      return { ...base, reps: fill(sets, mid), technique: 'tempo', why: `${ext} reps on every set at ${lb(load)}, but ${notYet}. Make it harder instead: lower for 3 slow seconds and reset to ${mid} reps.`, flags: [] };
    }
    if (allAt(max)) {
      return { ...base, reps: addRep(ext), why: `You hit the top of the range at ${lb(load)}, but ${notYet}. Stay at ${lb(load)} and build to ${ext} reps first.`, flags: [] };
    }
    return { ...base, reps: addRep(max), why: fellShort, flags: [] };
  }

  if (!allAt(max)) {
    return { ...base, reps: addRep(max), technique: last.technique, why: `Same ${lb(load)} with ${TECHNIQUE_TEXT[last.technique]}. Add a rep where you fell short (${list(got)}).`, flags: [] };
  }
  const step: Technique | 'done' =
    last.technique === 'tempo' ? 'pause' : last.technique === 'pause' && item.harder_variation ? 'harder' : 'done';
  if (step !== 'done') {
    const what = step === 'harder' ? `${item.harder_variation}` : TECHNIQUE_TEXT[step];
    return { ...base, reps: fill(sets, mid), technique: step, why: `Top of the range with ${TECHNIQUE_TEXT[last.technique]}, and ${notYet}. Next: ${what}, reset to ${mid} reps.`, flags: [] };
  }
  if (next !== undefined) {
    return jump(['confirm_jump'], `Ladder done at ${lb(load)}. Try ${lb(next)} (about ${repsWord(predicted!)} expected). If it's too heavy, stay and repeat the last step.`);
  }
  return ceiling(input, sets, load, max, last.technique);
}

function ceiling(input: ProgressionInput, sets: number, load: number, reps: number, technique?: Technique): Target {
  const options = [input.item.harder_variation ? `try ${input.item.harder_variation.toLowerCase()}` : '', 'do it at the office', 'or add micro-plates'].filter(Boolean);
  return {
    status: 'set',
    sets,
    load,
    reps: fill(sets, reps),
    technique,
    why: `Equipment ceiling: ${lb(input.scale ? (maxLoad(input.scale) ?? load) : load)} is the heaviest you have here and the ladder is used up. To keep progressing, ${options.join(', ')}.`,
    flags: ['ceiling'],
  };
}

function timed(input: ProgressionInput, sets: number, last: LoggedSession, load: number): Target {
  const secs = last.sets.map((s) => s.seconds ?? 0);
  const all = last.sets.length >= (input.rx.sets ?? 1) && secs.every((s) => s >= P.timedCapSec);
  if (all && input.scale) {
    const next = nextLoad(input.scale, load)!;
    return { status: 'set', sets, load: next, seconds: fill(sets, input.item.seconds_min ?? 30), why: `${P.timedCapSec} s on every hold. Add ${lb(next - load)} and start back at ${input.item.seconds_min} s.`, flags: ['jump'] };
  }
  const target = secs.slice(0, sets).concat(fill(Math.max(0, sets - secs.length), input.item.seconds_min ?? 0)).map((s) => Math.min(P.timedCapSec, s + P.timedStepSec));
  return { status: 'set', sets, load: load || undefined, seconds: target, why: `Add ${P.timedStepSec} s to each hold, up to ${P.timedCapSec} s (last time ${list(secs)} s).`, flags: [] };
}

function carry(input: ProgressionInput, sets: number, last: LoggedSession, load: number): Target {
  const dist = Math.max(...last.sets.map((s) => s.distance_m ?? 0), input.item.distance_m ?? 0);
  const complete = last.sets.length >= (input.rx.sets ?? 1) && last.sets.every((s) => (s.distance_m ?? dist) >= dist);
  if (!complete) return { status: 'set', sets, load, distance_m: dist, why: `Same ${lb(load)}. Finish all ${input.rx.sets} carries before adding weight.`, flags: [] };
  const next = input.scale ? nextLoad(input.scale, load) : undefined;
  if (next !== undefined) return { status: 'set', sets, load: next, distance_m: input.item.distance_m, why: `All carries done at ${lb(load)}, so ${lb(next)} next. Load first, then distance.`, flags: ['jump'] };
  const further = dist + P.carryDistanceStepM;
  return { status: 'set', sets, load, distance_m: further, why: `${lb(load)} is the heaviest you have, so carry it further: ${further} m.`, flags: [] };
}

const missedBottom = (s: LoggedSession, min: number) => s.sets.some((x) => (x.reps ?? 0) < min);

/** A session within the grace window after a load increase. */
function isAfterJump(working: LoggedSession[], i: number): boolean {
  for (let j = i; j > 0 && i - j < P.afterJumpGrace; j--) if (topLoad(working[j]!) > topLoad(working[j - 1]!)) return true;
  return false;
}

function consecutiveMisses(working: LoggedSession[], min: number): number {
  let n = 0;
  for (let i = working.length - 1; i >= 0; i--) {
    if (!missedBottom(working[i]!, min)) break;
    if (!isAfterJump(working, i)) n++;
  }
  return n;
}

const TECH_RANK: Record<Technique, number> = { tempo: 1, pause: 2, harder: 3 };
const score = (s: LoggedSession) => [topLoad(s), TECH_RANK[s.technique ?? 'tempo'] * (s.technique ? 1 : 0), s.sets.reduce((a, x) => a + (x.reps ?? 0) + (x.seconds ?? 0) + (x.distance_m ?? 0), 0)];
const better = (a: number[], b: number[]) => {
  for (let i = 0; i < a.length; i++) if (a[i]! !== b[i]!) return a[i]! > b[i]!;
  return false;
};

/** Stall flag: no progress in any measure across `stallWeeks` (SPEC 6). Never after an excuse. */
function addStall(input: ProgressionInput, working: LoggedSession[], t: Target): Target {
  if (input.excusedSinceLast || t.flags.length) return t;
  const last = working.at(-1)!;
  const window = input.stallWeeks * 7;
  const baseline = [...working].reverse().find((s) => diffDays(s.on, last.on) >= window);
  if (!baseline) return t;
  const since = working.filter((s) => s.at > baseline.at);
  if (since.some((s) => better(score(s), score(baseline)))) return t;
  return { ...t, why: `${t.why} No progress in ${input.stallWeeks} weeks: check sleep and food, try another variation, or deload early.`, flags: ['stall'] };
}
