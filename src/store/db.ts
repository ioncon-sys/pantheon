import Dexie, { liveQuery, type Table } from 'dexie';
import { withArea } from '../week/area';
import type { NewEvent, PantheonEvent } from '../week/events';

export class PantheonDb extends Dexie {
  events!: Table<PantheonEvent, string>;
  /** Ids of events the cloud already holds (uploaded from here, or downloaded). Sync bookkeeping only. */
  synced!: Table<{ id: string }, string>;

  constructor(name = 'pantheon') {
    super(name);
    this.version(1).stores({ events: 'id, week, at' });
    this.version(2).stores({ events: 'id, week, at', synced: 'id' });
    // Upper, lower or core on every exercise event, indexed. Older events gain the field here, and
    // clearing the sync bookkeeping uploads them again so the cloud copy has it too.
    this.version(3)
      .stores({ events: 'id, week, at, area', synced: 'id' })
      .upgrade(async (tx) => {
        await tx.table<PantheonEvent>('events').toCollection().modify((e, ref) => {
          ref.value = withArea(e);
        });
        await tx.table('synced').clear();
      });
  }
}

export const db = new PantheonDb();

/** Appends one event, stamped with its area. Events are never updated or deleted. */
export async function record(database: PantheonDb, event: NewEvent, now = Date.now()): Promise<PantheonEvent> {
  const full = { ...withArea(event), id: crypto.randomUUID(), at: now } as PantheonEvent;
  await database.events.add(full);
  return full;
}

export async function recordAll(database: PantheonDb, events: readonly NewEvent[], now = Date.now()): Promise<void> {
  const full = events.map((e, i) => ({ ...withArea(e), id: crypto.randomUUID(), at: now + i }) as PantheonEvent);
  await database.events.bulkAdd(full);
}

export const eventsForWeek = (database: PantheonDb, week: number) => database.events.where('week').equals(week).toArray();
export const allEvents = (database: PantheonDb) => database.events.orderBy('at').toArray();

/** Subscribes to a query and re-runs it whenever the tables it reads change. */
export function watch<T>(query: () => Promise<T>, onChange: (value: T) => void): () => void {
  const sub = liveQuery(query).subscribe({ next: onChange, error: (e) => console.error(e) });
  return () => sub.unsubscribe();
}
