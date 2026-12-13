import { z } from 'zod';
import { isLocalDate } from '../date/civil';
import type { PantheonEvent } from '../week/events';
import { withArea } from '../week/area';
import type { PantheonDb } from './db';

const date = z.string().refine(isLocalDate, 'bad date');
const base = { id: z.string().min(1), at: z.number(), week: z.number().int().positive() };
const itemBase = { ...base, area: z.enum(['upper', 'lower', 'core']).optional() };
const setLog = z.object({ load: z.number().optional(), reps: z.number().optional(), rir: z.number().optional(), seconds: z.number().optional(), distance_m: z.number().optional(), time_sec: z.number().positive().optional() }).strict();

/** Every event kind, validated strictly. Unknown kinds or fields are rejected, never guessed. */
const event = z.discriminatedUnion('kind', [
  z.object({ ...itemBase, kind: z.literal('done'), key: z.string(), on: date }).strict(),
  z.object({ ...itemBase, kind: z.literal('skip'), key: z.string(), on: date, reason: z.enum(['time', 'equipment', 'travel', 'other']).optional() }).strict(),
  z.object({ ...itemBase, kind: z.literal('excuse'), key: z.string(), on: date, reason: z.enum(['sick', 'injury_or_pain']) }).strict(),
  z.object({ ...itemBase, kind: z.literal('reset'), key: z.string(), on: date }).strict(),
  z.object({ ...base, kind: z.literal('location'), sessionId: z.string(), location: z.enum(['home', 'office']) }).strict(),
  z.object({ ...itemBase, kind: z.literal('sets'), key: z.string(), on: date, variant: z.string(), sets: z.array(setLog), technique: z.enum(['tempo', 'pause', 'harder']).optional(), effort: z.number().optional(), notes: z.string().optional() }).strict(),
  z.object({ ...base, kind: z.literal('target'), variant: z.string(), on: date, load: z.number().optional(), reps: z.number().optional() }).strict(),
  z.object({ ...itemBase, kind: z.literal('substitute'), key: z.string(), on: date, activity: z.string(), minutes: z.number(), effort: z.number().optional(), notes: z.string().optional() }).strict(),
  z.object({ ...base, kind: z.literal('habit'), on: date, habitId: z.string(), done: z.boolean() }).strict(),
  z.object({ ...base, kind: z.literal('equipment'), homeDumbbells: z.array(z.number().positive()).optional(), homeMicroPlates: z.array(z.number().positive()).optional(), officeDumbbellStep: z.number().positive().optional(), officeDumbbellMax: z.number().positive().optional(), smithEmptyBar: z.number().nonnegative().optional(), machineStep: z.number().positive().optional() }).strict(),
  z.object({ ...base, kind: z.literal('program'), deloadEvery: z.number().int().min(2).max(52).optional() }).strict(),
  z.object({ ...base, kind: z.literal('archive'), archived: z.boolean() }).strict(),
  z.object({ ...base, kind: z.literal('checkin'), on: date, bodyweight_lb: z.number().positive() }).strict(),
]);

const file = z.object({ app: z.literal('pantheon'), format: z.literal(1), exportedAt: z.string(), program: z.object({ name: z.string(), version: z.number() }), events: z.array(event) }).strict();

/** One event from outside (the cloud), validated strictly. Returns undefined for anything malformed. */
export function parseEvent(raw: unknown): PantheonEvent | undefined {
  const r = event.safeParse(raw);
  return r.success ? (r.data as PantheonEvent) : undefined;
}

export function parseExport(text: string): PantheonEvent[] {
  const json: unknown = JSON.parse(text);
  const r = file.safeParse(json);
  if (!r.success) throw new Error(`Not a Pantheon export: ${r.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  return r.data.events as PantheonEvent[];
}

/** Merges an export into the log. Events are keyed by id, so importing twice changes nothing. Never deletes. */
export async function importEvents(db: PantheonDb, events: PantheonEvent[]): Promise<{ added: number; skipped: number }> {
  const existing = new Set(await db.events.toCollection().primaryKeys());
  const fresh = events.filter((e) => !existing.has(e.id)).map(withArea);
  await db.events.bulkAdd(fresh);
  return { added: fresh.length, skipped: events.length - fresh.length };
}
