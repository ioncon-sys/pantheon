import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { seed } from '../src/seed/load';
import { allEvents, eventsForWeek, PantheonDb, record, recordAll } from '../src/store/db';
import { toCsv, toJson } from '../src/store/export';
import { importEvents, parseExport } from '../src/store/import';
import { foldEvents } from '../src/week/events';

const fresh = () => new PantheonDb(`test-${crypto.randomUUID()}`);

describe('event store', () => {
  it('appends events and never rewrites them', async () => {
    const db = fresh();
    await record(db, { kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') }, 1000);
    await record(db, { kind: 'reset', week: 1, key: 'w1:lb_1', on: d('2026-12-01') }, 2000);
    await record(db, { kind: 'done', week: 2, key: 'w2:lb_1', on: d('2026-12-08') }, 3000);
    expect(await db.events.count()).toBe(3);
    const week1 = await eventsForWeek(db, 1);
    expect(week1).toHaveLength(2);
    expect(foldEvents(week1).items.size).toBe(0);
  });

  it('bulk-records in order', async () => {
    const db = fresh();
    await recordAll(db, [
      { kind: 'skip', week: 1, key: 'w1:la_7', on: d('2026-12-03'), reason: 'time' },
      { kind: 'done', week: 1, key: 'w1:la_7', on: d('2026-12-03') },
    ], 5000);
    expect(foldEvents(await allEvents(db)).items.get('w1:la_7')?.status).toBe('done');
  });
});

describe('upper, lower or core on the record', () => {
  it('stamps every exercise event, and nothing else', async () => {
    const db = fresh();
    await record(db, { kind: 'done', week: 3, key: 'w3:ua_1a', on: d('2026-12-14') }, 1);
    await recordAll(db, [{ kind: 'skip', week: 3, key: 'w3:la_1', on: d('2026-12-17') }, { kind: 'excuse', week: 3, key: 'w3:sc_6', on: d('2026-12-19'), reason: 'sick' }], 2);
    await record(db, { kind: 'habit', week: 3, on: d('2026-12-14'), habitId: 'walk', done: true }, 9);
    expect((await allEvents(db)).map((e) => ('area' in e ? e.area : undefined))).toEqual(['upper', 'lower', 'core', undefined]);
    expect(await db.events.where('area').equals('upper').count()).toBe(1);
  });

  it('upgrading an existing log keeps every event, adds the area, and queues it for upload', async () => {
    const name = `old-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(2).stores({ events: 'id, week, at', synced: 'id' });
    const before = [
      { id: 'a', at: 1, week: 1, kind: 'sets', key: 'w1:la_1', on: '2026-12-03', variant: 'la_1@office', sets: [{ load: 135, reps: 8 }] },
      { id: 'b', at: 2, week: 1, kind: 'checkin', on: '2026-12-06', bodyweight_lb: 164 },
    ];
    await old.table('events').bulkAdd(before);
    await old.table('synced').bulkAdd([{ id: 'a' }, { id: 'b' }]);
    old.close();
    const db = new PantheonDb(name);
    expect(await allEvents(db)).toEqual([{ ...before[0], area: 'lower' }, before[1]]);
    expect(await db.synced.count()).toBe(0);
  });

  it('importing an older backup adds the area', async () => {
    const db = fresh();
    await importEvents(db, [{ id: 'a', at: 1, week: 1, kind: 'done', key: 'w1:lb_1', on: d('2026-12-01') }]);
    expect(await allEvents(db)).toMatchObject([{ id: 'a', area: 'lower' }]);
  });
});

describe('export', () => {
  it('JSON round-trips to the same state', async () => {
    const db = fresh();
    await record(db, { kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') });
    await record(db, { kind: 'location', week: 1, sessionId: 'lower_a', location: 'home' });
    const events = await allEvents(db);
    const parsed = JSON.parse(toJson(events, seed));
    expect(parsed).toMatchObject({ app: 'pantheon', format: 1, program: { name: 'Pantheon Year 1' } });
    expect(foldEvents(parsed.events)).toEqual(foldEvents(events));
  });

  it('CSV has a header, one row per event, and quotes when needed', () => {
    const csv = toCsv([
      { id: 'a', at: 1, week: 1, kind: 'skip', key: 'w1:lb_5', on: d('2026-12-01'), reason: 'other' },
      { id: 'b', at: 2, week: 1, kind: 'location', sessionId: 'lower_a', location: 'home' },
    ]);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('id,at,week,kind,key,on,reason,sessionId,location,variant,sets,technique,effort,notes,load,reps,habitId,done,activity,minutes,bodyweight_lb,deloadEvery,archived,area');
    expect(lines[1]).toBe('a,1,1,skip,w1:lb_5,2026-12-01,other,,,,,,,,,,,,,,,,,');
    expect(lines[2]).toBe('b,2,1,location,,,,lower_a,home,,,,,,,,,,,,,,,');
    const withSets = toCsv([{ id: 'c', at: 3, week: 1, kind: 'sets', key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 135, reps: 8 }] }]);
    expect(withSets.trim().split('\n')[1]).toBe('c,3,1,sets,w1:la_1,2026-12-03,,,,la_1@office,"[{""load"":135,""reps"":8}]",,,,,,,,,,,,,');
  });
});

describe('import (M5 acceptance)', () => {
  it('export then import into an empty store reproduces the same history', async () => {
    const a = fresh();
    await record(a, { kind: 'sets', week: 1, key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 135, reps: 8, rir: 2 }], technique: 'tempo' });
    await record(a, { kind: 'skip', week: 1, key: 'w1:lb_5', on: d('2026-12-01'), reason: 'time' });
    await record(a, { kind: 'habit', week: 1, on: d('2026-12-01'), habitId: 'walk', done: true });
    await record(a, { kind: 'checkin', week: 1, on: d('2026-12-06'), bodyweight_lb: 164.2 });
    await record(a, { kind: 'substitute', week: 1, key: 'w1:sc_1', on: d('2026-12-05'), activity: 'skiing (downhill)', minutes: 120 });
    await record(a, { kind: 'target', week: 2, variant: 'la_1@office', on: d('2026-12-08'), load: 150 });
    const original = await allEvents(a);
    const b = fresh();
    expect(await importEvents(b, parseExport(toJson(original, seed)))).toEqual({ added: 6, skipped: 0 });
    const copy = await allEvents(b);
    expect(copy).toEqual(original);
    expect(foldEvents(copy)).toEqual(foldEvents(original));
    expect(await importEvents(b, parseExport(toJson(original, seed)))).toEqual({ added: 0, skipped: 6 });
  });

  it('rejects files that are not Pantheon exports', () => {
    expect(() => parseExport('{"app":"other"}')).toThrow(/Not a Pantheon export/);
    expect(() => parseExport(JSON.stringify({ app: 'pantheon', format: 1, exportedAt: 'x', program: { name: 'p', version: 1 }, events: [{ id: 'a', at: 1, week: 1, kind: 'nuke' }] }))).toThrow();
  });
});
