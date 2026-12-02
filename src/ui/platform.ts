/**
 * Browser and device concerns in one place: app updates, persistent storage, backups that work
 * on iPhone, and whether the app is installed.
 */
import { useSyncExternalStore } from 'react';
import { seed } from '../seed/load';
import { allEvents, db } from '../store/db';
import { download, toCsv, toJson } from '../store/export';
import type { LocalDate } from '../date/civil';

/* Updates: a new version waits until Casey taps "Update now", so a reload never lands mid-set. */
let applyUpdate: (() => Promise<void>) | undefined;
let updateReady = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function initUpdates(register: (opts: { immediate: boolean; onNeedRefresh: () => void }) => (reload?: boolean) => Promise<void>) {
  const update = register({
    immediate: true,
    onNeedRefresh: () => {
      updateReady = true;
      notify();
    },
  });
  applyUpdate = () => update(true);
}

export const useUpdateReady = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => updateReady,
  );

export const installUpdate = () => void applyUpdate?.();

/* Storage: ask the browser not to clear the log when space is short (Safari evicts unused sites). */
export async function protectStorage(): Promise<boolean | undefined> {
  try {
    if (!navigator.storage?.persist) return undefined;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return undefined;
  }
}

/* Install: Safari on iPhone never offers to install a web app, so the app explains how. */
export function isInstalled(): boolean {
  return matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* Backups: on a phone the share sheet saves to Files or iCloud Drive; elsewhere, a download. */
const LAST_BACKUP = 'pantheon.lastBackup';
export function lastBackup(): LocalDate | undefined {
  try {
    return (localStorage.getItem(LAST_BACKUP) as LocalDate | null) ?? undefined;
  } catch {
    return undefined;
  }
}

export async function backUp(kind: 'json' | 'csv', today: LocalDate): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const events = await allEvents(db);
  const name = `pantheon-${today}.${kind}`;
  const type = kind === 'json' ? 'application/json' : 'text/csv';
  const contents = kind === 'json' ? toJson(events, seed) : toCsv(events);
  const file = new File([contents], name, { type });
  let result: 'shared' | 'downloaded' | 'cancelled';
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Pantheon backup' });
      result = 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      download(name, contents, type);
      result = 'downloaded';
    }
  } else {
    download(name, contents, type);
    result = 'downloaded';
  }
  try {
    localStorage.setItem(LAST_BACKUP, today);
  } catch {
    /* no storage: the reminder may repeat */
  }
  return result;
}
