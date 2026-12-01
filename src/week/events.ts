import type { LocalDate } from '../date/civil';
import type { StoredItemStatus } from '../date/timing';
import type { Location } from '../seed/schema';

export type SkipReason = 'time' | 'equipment' | 'travel' | 'other';
export type ExcuseReason = 'sick' | 'injury_or_pain';

interface Base {
  id: string;
  /** Client timestamp (ms). Events replay in this order. */
  at: number;
  week: number;
}

/**
 * The log is append-only: nothing is edited or deleted. Un-checking is a `reset` event.
 * This keeps every change and lets two devices merge without overwriting each other.
 */
export type PantheonEvent =
  | (Base & { kind: 'done'; key: string; on: LocalDate })
  | (Base & { kind: 'skip'; key: string; on: LocalDate; reason?: SkipReason })
  | (Base & { kind: 'excuse'; key: string; on: LocalDate; reason: ExcuseReason })
  | (Base & { kind: 'reset'; key: string; on: LocalDate })
  | (Base & { kind: 'location'; sessionId: string; location: Location });

export type NewEvent = PantheonEvent extends infer E ? (E extends PantheonEvent ? Omit<E, 'id' | 'at'> : never) : never;

export interface ItemRecord {
  status: StoredItemStatus;
  completedOn?: LocalDate;
  skipReason?: SkipReason;
  excuseReason?: ExcuseReason;
}

export interface WeekState {
  items: Map<string, ItemRecord>;
  /** Keyed by session id. */
  locations: Map<string, Location>;
}

const byTime = (a: PantheonEvent, b: PantheonEvent) => a.at - b.at || a.id.localeCompare(b.id);

/** Replays events into the current state. The latest event for an item wins. */
export function foldEvents(events: readonly PantheonEvent[]): WeekState {
  const items = new Map<string, ItemRecord>();
  const locations = new Map<string, Location>();
  for (const e of [...events].sort(byTime)) {
    switch (e.kind) {
      case 'done':
        items.set(e.key, { status: 'done', completedOn: e.on });
        break;
      case 'skip':
        items.set(e.key, { status: 'skipped', skipReason: e.reason });
        break;
      case 'excuse':
        items.set(e.key, { status: 'excused', excuseReason: e.reason });
        break;
      case 'reset':
        items.delete(e.key);
        break;
      case 'location':
        locations.set(e.sessionId, e.location);
        break;
    }
  }
  return { items, locations };
}

export const PENDING: ItemRecord = { status: 'pending' };
