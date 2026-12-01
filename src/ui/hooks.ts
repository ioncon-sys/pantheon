import { useEffect, useState } from 'react';
import { isLocalDate, type LocalDate } from '../date/civil';
import { localDateAt } from '../date/zone';
import { db, eventsForWeek, watch } from '../store/db';
import type { PantheonEvent } from '../week/events';

/** `?date=YYYY-MM-DD` pins today for demos and screenshots. */
const pinned = (() => {
  const p = new URLSearchParams(location.search).get('date');
  return p && isLocalDate(p) ? p : undefined;
})();

/** Today in the program's zone, re-read every minute so the app rolls over at local midnight. */
export function useToday(timeZone: string): LocalDate {
  const [today, setToday] = useState(() => pinned ?? localDateAt(new Date(), timeZone));
  useEffect(() => {
    if (pinned) return;
    const t = setInterval(() => setToday(localDateAt(new Date(), timeZone)), 60_000);
    return () => clearInterval(t);
  }, [timeZone]);
  return today;
}

/** Live events for one week. Undefined until the first read finishes. */
export function useWeekEvents(week: number): PantheonEvent[] | undefined {
  const [events, setEvents] = useState<PantheonEvent[]>();
  useEffect(() => {
    setEvents(undefined);
    return watch(() => eventsForWeek(db, week), setEvents);
  }, [week]);
  return events;
}

/** A value persisted in localStorage. Only for per-device UI preferences, never program data. */
export function usePref<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`pantheon.${key}`);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  const set = (v: T) => {
    setValue(v);
    try {
      localStorage.setItem(`pantheon.${key}`, JSON.stringify(v));
    } catch {
      /* private mode: keep it in memory */
    }
  };
  return [value, set];
}
