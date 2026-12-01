import { useEffect, useState } from 'react';
import { isLocalDate, type LocalDate } from '../date/civil';
import { localDateAt } from '../date/zone';
import { allEvents, db, watch } from '../store/db';
import type { PantheonEvent } from '../week/events';

/** `?date=YYYY-MM-DD` (or the demo build's VITE_DEMO_DATE) pins today for demos and screenshots. */
const pinned = (() => {
  const p = new URLSearchParams(location.search).get('date') ?? import.meta.env.VITE_DEMO_DATE;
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

/** Every event, live. Progression needs the whole year; a year is a few thousand small rows. */
export function useAllEvents(): PantheonEvent[] | undefined {
  const [events, setEvents] = useState<PantheonEvent[]>();
  useEffect(() => watch(() => allEvents(db), setEvents), []);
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

/** Reads a boolean preference outside React (for haptics in event handlers). */
export function readPref(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(`pantheon.${key}`);
    return raw === null ? fallback : raw === 'true';
  } catch {
    return fallback;
  }
}
