import { mondayOf, type LocalDate } from '../date/civil';
import { localDateAt } from '../date/zone';
import type { StoredItemStatus } from '../date/timing';
import type { SetLog, Technique } from '../engine/progression';
import type { Area, Location } from '../seed/schema';

export type SkipReason = 'time' | 'equipment' | 'travel' | 'other';
export type ExcuseReason = 'sick' | 'injury_or_pain';

interface Base {
  id: string;
  /** Client timestamp (ms). Events replay in this order. */
  at: number;
  week: number;
}

/** An event about one exercise. `area` is stamped when it is stored (week/area.ts). */
interface ItemBase extends Base {
  area?: Area;
}

/**
 * The log is append-only: nothing is edited or deleted. Un-checking is a `reset` event.
 * This keeps every change and lets two devices merge without overwriting each other.
 */
export type PantheonEvent =
  | (ItemBase & { kind: 'done'; key: string; on: LocalDate })
  | (ItemBase & { kind: 'skip'; key: string; on: LocalDate; reason?: SkipReason })
  | (ItemBase & { kind: 'excuse'; key: string; on: LocalDate; reason: ExcuseReason })
  | (ItemBase & { kind: 'reset'; key: string; on: LocalDate })
  | (Base & { kind: 'location'; sessionId: string; location: Location })
  /** A logged session for one item. Also marks it done. `variant` is "itemId@location". */
  | (ItemBase & { kind: 'sets'; key: string; on: LocalDate; variant: string; sets: SetLog[]; technique?: Technique; effort?: number; notes?: string })
  /** Casey's own target for a variant. It sticks until the next logged session. */
  | (Base & { kind: 'target'; variant: string; on: LocalDate; load?: number; reps?: number })
  /** Sprints (or their warm-up) replaced with other cardio. Counts as done. */
  | (ItemBase & { kind: 'substitute'; key: string; on: LocalDate; activity: string; minutes: number; effort?: number; notes?: string })
  /** Casey's equipment, from Settings (SPEC 6.6). The latest wins; omitted fields keep the seed's value. */
  | (Base & { kind: 'equipment'; homeDumbbells?: number[]; homeMicroPlates?: number[]; officeDumbbellStep?: number; officeDumbbellMax?: number; smithEmptyBar?: number; machineStep?: number })
  /** Program settings from Settings. The latest wins. */
  | (Base & { kind: 'program'; deloadEvery?: number })
  /**
   * Start over: everything recorded before this is set aside (hidden, never deleted; exports keep it).
   * The weights survive it: logged sessions still feed the next target, and so do his own targets and
   * body-weight check-ins. archived: false restores the rest. Settings (equipment, program) are never archived.
   */
  | (Base & { kind: 'archive'; archived: boolean })
  /** A body-weight check-in (SPEC 9). */
  | (Base & { kind: 'checkin'; on: LocalDate; bodyweight_lb: number })
  /** A daily habit ticked or unticked for a date. */
  | (Base & { kind: 'habit'; on: LocalDate; habitId: string; done: boolean });

export type NewEvent = PantheonEvent extends infer E ? (E extends PantheonEvent ? Omit<E, 'id' | 'at'> : never) : never;

export interface SessionLog {
  variant: string;
  sets: SetLog[];
  technique?: Technique;
  effort?: number;
  notes?: string;
}

export interface ItemRecord {
  status: StoredItemStatus;
  /** When the current state was recorded. */
  at?: number;
  log?: SessionLog;
  substitution?: { activity: string; minutes: number; effort?: number; notes?: string };
  completedOn?: LocalDate;
  skipReason?: SkipReason;
  excuseReason?: ExcuseReason;
  /** The day the excuse was recorded. */
  excusedOn?: LocalDate;
}

/** A session logged before a reset. It earns nothing and shows nowhere, but the next target builds on it. */
export interface CarriedSession {
  on: LocalDate;
  at: number;
  /** The week it was recorded under. */
  week: number;
  sets: SetLog[];
  technique?: Technique;
}

/** Where the year's count begins. Records dated earlier are set aside like an archive. */
export interface Since {
  from: LocalDate;
  /** Dates the records that carry no date of their own. */
  timeZone: string;
}

export interface TargetOverride {
  at: number;
  on: LocalDate;
  load?: number;
  reps?: number;
}

export interface WeekState {
  items: Map<string, ItemRecord>;
  /** Keyed by locationKey(week, sessionId). */
  locations: Map<string, Location>;
  /** Latest manual target per variant. */
  overrides: Map<string, TargetOverride>;
  /** Latest equipment settings, if any. */
  equipment?: EquipmentSettings;
  /** Latest program settings, if any. */
  program?: { deloadEvery?: number };
  /** When the log was last archived (Start over), if it still is. */
  archivedAt?: number;
  /** Sessions from before a reset, per variant, oldest first: the weights that were kept. */
  carried: Map<string, CarriedSession[]>;
  /** Body-weight check-ins in time order (latest per day wins). */
  checkins: Map<LocalDate, { lb: number; at: number }>;
  /** Habits done, keyed by habitKey(date, habitId). */
  habits: Map<string, { on: LocalDate; habitId: string; week: number; at: number }>;
}

export const habitKey = (on: LocalDate, habitId: string) => `${on}:${habitId}`;

export type EquipmentSettings = Omit<Extract<PantheonEvent, { kind: 'equipment' }>, 'id' | 'at' | 'week' | 'kind'>;

export const locationKey = (week: number, sessionId: string) => `w${week}:${sessionId}`;

const byTime = (a: PantheonEvent, b: PantheonEvent) => a.at - b.at || a.id.localeCompare(b.id);
const SETTINGS = new Set<PantheonEvent['kind']>(['equipment', 'program', 'archive']);

/** The weights: what a reset keeps. His own targets and body-weight check-ins stay in force as they are. */
const WEIGHTS = new Set<PantheonEvent['kind']>(['target', 'checkin']);

/**
 * The current state. Two things set records aside without deleting them: Start over (the latest archive
 * marker) and `since`, the first day that counts. What is set aside still supplies the weights.
 */
export function foldEvents(all: readonly PantheonEvent[], since?: Since): WeekState {
  const marker = [...all].filter((e) => e.kind === 'archive').sort(byTime).at(-1);
  const archivedAt = marker?.kind === 'archive' && marker.archived ? marker.at : undefined;
  const early = (e: PantheonEvent) => since !== undefined && ('on' in e ? e.on : localDateAt(new Date(e.at), since.timeZone)) < since.from;
  const aside = (e: PantheonEvent) => !SETTINGS.has(e.kind) && ((archivedAt !== undefined && e.at <= archivedAt) || early(e));
  const before = all.filter(aside);
  const state = replay(all.filter((e) => !aside(e) || WEIGHTS.has(e.kind)));
  const carried: WeekState['carried'] = new Map();
  // Warm-up weeks all log under week 1, so tell them apart by the calendar week they were done in.
  const perWeek = before.map((e) => ('key' in e ? { ...e, key: `${e.key}|${mondayOf(e.on)}` } : e));
  for (const [key, r] of replay(perWeek).items) {
    if (r.status !== 'done' || !r.log || !r.completedOn) continue;
    const session = { on: r.completedOn, at: r.at ?? 0, week: Number(key.slice(1, key.indexOf(':'))), sets: r.log.sets, technique: r.log.technique };
    carried.set(r.log.variant, [...(carried.get(r.log.variant) ?? []), session].sort((a, b) => a.at - b.at));
  }
  return { ...state, archivedAt, carried };
}

/** Replays events in time order. The latest event for an item wins. */
function replay(events: readonly PantheonEvent[]): Omit<WeekState, 'archivedAt' | 'carried'> {
  const items = new Map<string, ItemRecord>();
  const locations = new Map<string, Location>();
  const overrides = new Map<string, TargetOverride>();
  const habits: WeekState['habits'] = new Map();
  const checkins: WeekState['checkins'] = new Map();
  let equipment: EquipmentSettings | undefined;
  let program: WeekState['program'];
  for (const e of [...events].sort(byTime)) {
    switch (e.kind) {
      case 'done':
        items.set(e.key, { status: 'done', completedOn: e.on, at: e.at });
        break;
      case 'sets':
        items.set(e.key, {
          status: 'done',
          completedOn: e.on,
          at: e.at,
          log: { variant: e.variant, sets: e.sets, technique: e.technique, effort: e.effort, notes: e.notes },
        });
        break;
      case 'substitute':
        items.set(e.key, {
          status: 'substituted',
          completedOn: e.on,
          at: e.at,
          substitution: { activity: e.activity, minutes: e.minutes, effort: e.effort, notes: e.notes },
        });
        break;
      case 'skip':
        items.set(e.key, { status: 'skipped', skipReason: e.reason, at: e.at });
        break;
      case 'excuse':
        items.set(e.key, { status: 'excused', excuseReason: e.reason, at: e.at, excusedOn: e.on });
        break;
      case 'target':
        overrides.set(e.variant, { at: e.at, on: e.on, load: e.load, reps: e.reps });
        break;
      case 'reset':
        items.delete(e.key);
        break;
      case 'habit':
        if (e.done) habits.set(habitKey(e.on, e.habitId), { on: e.on, habitId: e.habitId, week: e.week, at: e.at });
        else habits.delete(habitKey(e.on, e.habitId));
        break;
      case 'equipment': {
        const { id: _i, at: _a, week: _w, kind: _k, ...rest } = e;
        equipment = rest;
        break;
      }
      case 'program':
        program = { deloadEvery: e.deloadEvery };
        break;
      case 'archive':
        break;
      case 'checkin':
        checkins.set(e.on, { lb: e.bodyweight_lb, at: e.at });
        break;
      case 'location':
        locations.set(locationKey(e.week, e.sessionId), e.location);
        break;
    }
  }
  return { items, locations, overrides, habits, checkins, equipment, program };
}

export const PENDING: ItemRecord = { status: 'pending' };
