import type { PantheonDb } from '../store/db';
import { parseEvent } from '../store/import';
import { withArea } from '../week/area';
import type { PantheonEvent } from '../week/events';
import { PULL_OVERLAP_MS, PUSH_BATCH } from './config';

/** What the cloud must offer. Firestore implements it in cloud.ts; tests use a fake. */
export interface Remote {
  /** Uploads events. Writing the same id twice is harmless. */
  push(events: readonly PantheonEvent[]): Promise<void>;
  /** Everything the cloud stored at or after `since` (ms), with the newest stored time seen. */
  pull(since: number | undefined): Promise<{ docs: unknown[]; latest: number | undefined }>;
}

export interface SyncResult {
  pulled: number;
  pushed: number;
  /** Cloud documents that failed validation and were left out. */
  rejected: number;
  cursor: number | undefined;
}

/**
 * One round of sync: download what is new in the cloud, then upload what the cloud lacks.
 * Events are immutable and keyed by id, so this is a set union: nothing is overwritten or deleted.
 */
export async function syncOnce(db: PantheonDb, remote: Remote, cursor: number | undefined): Promise<SyncResult> {
  const { docs, latest } = await remote.pull(cursor === undefined ? undefined : Math.max(0, cursor - PULL_OVERLAP_MS));
  const valid: PantheonEvent[] = [];
  /** Cloud copies with nothing to add. One from an older app version lacks its area, so it is uploaded again with it. */
  const complete: { id: string }[] = [];
  let rejected = 0;
  for (const d of docs) {
    const e = parseEvent(d);
    if (!e) {
      rejected++;
      continue;
    }
    const stamped = withArea(e);
    valid.push(stamped);
    if (stamped === e) complete.push({ id: e.id });
  }
  const have = new Set(await db.events.toCollection().primaryKeys());
  const fresh = valid.filter((e) => !have.has(e.id));
  await db.transaction('rw', db.events, db.synced, async () => {
    await db.events.bulkAdd(fresh);
    await db.synced.bulkPut(complete);
  });

  const synced = new Set(await db.synced.toCollection().primaryKeys());
  const pending = (await db.events.toArray()).filter((e) => !synced.has(e.id));
  for (let i = 0; i < pending.length; i += PUSH_BATCH) {
    const batch = pending.slice(i, i + PUSH_BATCH);
    await remote.push(batch);
    await db.synced.bulkPut(batch.map((e) => ({ id: e.id })));
  }
  return { pulled: fresh.length, pushed: pending.length, rejected, cursor: latest ?? cursor };
}

/** Forget what the cloud holds, e.g. when a different account signs in on this device. Local events stay. */
export const forgetSynced = (db: PantheonDb) => db.synced.clear();
