import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../store/db';
import { forgetSynced, syncOnce } from '../sync/core';

type Cloud = typeof import('../sync/cloud');

export interface SyncState {
  /** off: never turned on here. starting: loading Firebase. out: on, but signed out (or sign-in pending). */
  phase: 'off' | 'starting' | 'out' | 'syncing' | 'ready' | 'error';
  email?: string | null;
  lastSync?: number;
  lastPulled?: number;
  lastPushed?: number;
  error?: string;
}

// cursor2: events gained an `area` that older versions reject, so each device re-reads the cloud once after updating.
const K = { on: 'pantheon.sync.on', uid: 'pantheon.sync.uid', cursor: 'pantheon.sync.cursor2', last: 'pantheon.sync.last' };
const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | undefined) => {
  try {
    if (v === undefined) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    // Storage blocked: sync still works for this visit.
  }
};
const message = (e: unknown) => {
  const code = (e as { code?: string }).code ?? '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Sign-in was closed before it finished.';
  if (code === 'auth/unauthorized-domain') return 'This web address is not on the Firebase authorized-domain list.';
  if (code === 'permission-denied') return 'The cloud refused access. Check the Firestore security rules.';
  if (code === 'unavailable' || !navigator.onLine) return 'Offline. Sync resumes when you are back online.';
  if (code === 'auth/internal-error' || code === 'auth/network-request-failed') return "Couldn't reach Google sign-in. Check your connection and try again.";
  if (code === 'auth/popup-blocked') return 'The sign-in window was blocked. Allow pop-ups for this site and try again.';
  return e instanceof Error ? e.message : 'Sync failed.';
};

/** Cloud sync for the whole app: signs in with Google and keeps the event log in step across devices. */
export function useCloudSync(eventCount: number | undefined) {
  const [state, setState] = useState<SyncState>(() => ({ phase: read(K.on) ? 'starting' : 'off', lastSync: Number(read(K.last)) || undefined }));
  const cloud = useRef<Cloud>();
  const uid = useRef<string>();
  const running = useRef(false);
  const again = useRef(false);

  const run = useCallback(async () => {
    const c = cloud.current;
    const u = uid.current;
    if (!c || !u || !navigator.onLine) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    setState((s) => ({ ...s, phase: 'syncing', error: undefined }));
    try {
      do {
        again.current = false;
        const cursor = Number(read(K.cursor)) || undefined;
        const r = await syncOnce(db, c.remoteFor(u), cursor);
        if (r.cursor !== undefined) write(K.cursor, String(r.cursor));
        const now = Date.now();
        write(K.last, String(now));
        setState((s) => ({ ...s, phase: 'ready', lastSync: now, lastPulled: r.pulled, lastPushed: r.pushed }));
      } while (again.current);
    } catch (e) {
      setState((s) => ({ ...s, phase: 'error', error: message(e) }));
    } finally {
      running.current = false;
    }
  }, []);

  const load = useCallback(async (): Promise<Cloud> => {
    if (cloud.current) return cloud.current;
    const c = await import('../sync/cloud');
    cloud.current = c;
    await c.finishRedirect().catch((e) => setState((s) => ({ ...s, phase: 'error', error: message(e) })));
    c.watchAccount(async (a) => {
      if (!a) {
        uid.current = undefined;
        setState((s) => ({ ...s, phase: read(K.on) ? 'out' : 'off', email: undefined }));
        return;
      }
      // A different account on this device: everything uploads to it afresh.
      if (read(K.uid) !== a.uid) {
        await forgetSynced(db);
        write(K.cursor, undefined);
        write(K.uid, a.uid);
      }
      write(K.on, '1');
      uid.current = a.uid;
      setState((s) => ({ ...s, email: a.email }));
      void run();
    });
    return c;
  }, [run]);

  // Resume on start when sync was turned on before.
  useEffect(() => {
    if (read(K.on)) void load().catch((e) => setState((s) => ({ ...s, phase: 'error', error: message(e) })));
  }, [load]);

  // Back online, or back to the app: catch up.
  useEffect(() => {
    const kick = () => document.visibilityState === 'visible' && void run();
    window.addEventListener('online', kick);
    document.addEventListener('visibilitychange', kick);
    return () => {
      window.removeEventListener('online', kick);
      document.removeEventListener('visibilitychange', kick);
    };
  }, [run]);

  // A few seconds after anything is logged, upload it.
  useEffect(() => {
    if (eventCount === undefined || !uid.current) return;
    const t = setTimeout(() => void run(), 3000);
    return () => clearTimeout(t);
  }, [eventCount, run]);

  const signIn = useCallback(async () => {
    setState((s) => ({ ...s, phase: 'starting', error: undefined }));
    try {
      write(K.on, '1');
      const c = await load();
      await c.signIn();
    } catch (e) {
      setState((s) => ({ ...s, phase: uid.current ? 'ready' : 'out', error: message(e) }));
    }
  }, [load]);

  const signOut = useCallback(async () => {
    write(K.on, undefined);
    await cloud.current?.signOut();
    setState((s) => ({ ...s, phase: 'off', email: undefined }));
  }, []);

  return { state, signIn, signOut, syncNow: run };
}
