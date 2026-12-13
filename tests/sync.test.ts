import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { allEvents, PantheonDb, record } from '../src/store/db';
import { forgetSynced, syncOnce, type Remote } from '../src/sync/core';
import type { PantheonEvent } from '../src/week/events';

const device = () => new PantheonDb(`sync-${crypto.randomUUID()}`);

/** An in-memory cloud: documents keyed by id, each stamped with a rising server time. */
function fakeCloud() {
  const docs = new Map<string, { doc: unknown; ts: number }>();
  let clock = 1_000_000;
  let pushes = 0;
  const remote: Remote = {
    async push(events) {
      pushes++;
      for (const e of events) docs.set(e.id, { doc: { ...e }, ts: (clock += 10) });
    },
    async pull(since) {
      const hits = [...docs.values()].filter((x) => since === undefined || x.ts >= since);
      return { docs: hits.map((x) => x.doc), latest: hits.length ? Math.max(...hits.map((x) => x.ts)) : undefined };
    },
  };
  return { remote, docs, pushes: () => pushes, inject: (doc: unknown) => docs.set(String((doc as { id?: string }).id ?? Math.random()), { doc, ts: (clock += 10) }) };
}

const done = (key: string) => ({ kind: 'done', week: 1, key, on: d('2026-12-02') }) as const;
const ids = async (db: PantheonDb) => (await allEvents(db)).map((e: PantheonEvent) => e.id).sort();

describe('cloud sync', () => {
  it('two devices logging offline converge on the same history', async () => {
    const cloud = fakeCloud();
    const phone = device();
    const laptop = device();
    await record(phone, done('w1:ua_1a'), 1);
    await record(phone, done('w1:ua_1b'), 2);
    await record(laptop, done('w1:lb_1'), 3);

    let phoneCursor = (await syncOnce(phone, cloud.remote, undefined)).cursor;
    const laptopCursor = (await syncOnce(laptop, cloud.remote, undefined)).cursor;
    phoneCursor = (await syncOnce(phone, cloud.remote, phoneCursor)).cursor;

    expect(await ids(phone)).toEqual(await ids(laptop));
    expect((await ids(phone)).length).toBe(3);
    expect(cloud.docs.size).toBe(3);
    expect(laptopCursor).toBeDefined();
  });

  it('a second round moves nothing', async () => {
    const cloud = fakeCloud();
    const phone = device();
    await record(phone, done('w1:ua_1a'), 1);
    const first = await syncOnce(phone, cloud.remote, undefined);
    const second = await syncOnce(phone, cloud.remote, first.cursor);
    expect(first.pushed).toBe(1);
    expect(second).toMatchObject({ pushed: 0, pulled: 0 });
  });

  it('a cloud copy without its area is completed once, then left alone', async () => {
    const cloud = fakeCloud();
    const phone = device();
    cloud.inject({ id: 'old', at: 1, ...done('w1:ua_1a') });
    const first = await syncOnce(phone, cloud.remote, undefined);
    expect(first).toMatchObject({ pulled: 1, pushed: 1, rejected: 0 });
    expect(cloud.docs.get('old')!.doc).toMatchObject({ id: 'old', area: 'upper' });
    expect(await allEvents(phone)).toMatchObject([{ id: 'old', area: 'upper' }]);
    expect(await syncOnce(phone, cloud.remote, first.cursor)).toMatchObject({ pulled: 0, pushed: 0 });
  });

  it('never deletes local events and leaves out malformed cloud documents', async () => {
    const cloud = fakeCloud();
    const phone = device();
    await record(phone, done('w1:ua_1a'), 1);
    cloud.inject({ id: 'bad-1', kind: 'done', week: -3 });
    cloud.inject({ id: 'bad-2', kind: 'drop_table' });
    const r = await syncOnce(phone, cloud.remote, undefined);
    expect(r.rejected).toBe(2);
    expect((await ids(phone)).length).toBe(1);
  });

  it('after a different account signs in, everything uploads again', async () => {
    const first = fakeCloud();
    const second = fakeCloud();
    const phone = device();
    await record(phone, done('w1:ua_1a'), 1);
    await syncOnce(phone, first.remote, undefined);
    await forgetSynced(phone);
    const r = await syncOnce(phone, second.remote, undefined);
    expect(r.pushed).toBe(1);
    expect(second.docs.size).toBe(1);
  });

  it('uploads large histories in batches under the Firestore limit', async () => {
    const cloud = fakeCloud();
    const phone = device();
    for (let i = 0; i < 900; i++) await record(phone, done(`w1:x${i}`), i);
    const r = await syncOnce(phone, cloud.remote, undefined);
    expect(r.pushed).toBe(900);
    expect(cloud.pushes()).toBe(3);
  });
});
