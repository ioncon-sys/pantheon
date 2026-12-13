import { seed } from '../seed/load';
import type { Area } from '../seed/schema';
import type { NewEvent, PantheonEvent } from './events';

const AREA_OF: ReadonlyMap<string, Area> = new Map(seed.sessions.flatMap((s) => s.items.map((i) => [i.id, i.area] as const)));

/**
 * Stamps upper, lower or core on an event about an exercise, so the log itself says which it was.
 * Returns the same object when there is nothing to add: not about an exercise, already stamped, or unknown.
 */
export function withArea<E extends NewEvent | PantheonEvent>(e: E): E {
  if (!('key' in e) || e.area) return e;
  const area = AREA_OF.get(e.key.slice(e.key.indexOf(':') + 1));
  return area ? { ...e, area } : e;
}
