/**
 * The Firebase side of sync: Google sign-in and the user's event collection in Firestore.
 * Loaded on demand (dynamic import), so the app never downloads Firebase until sync is turned on.
 */
import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  getRedirectResult,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDocs,
  initializeFirestore,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { PantheonEvent } from '../week/events';
import { firebaseConfig } from './config';
import type { Remote } from './core';

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver });
// Undefined optional fields are left out rather than rejected.
const store = initializeFirestore(app, { ignoreUndefinedProperties: true });

export interface Account {
  uid: string;
  email: string | null;
}

const toAccount = (u: User | null): Account | undefined => (u ? { uid: u.uid, email: u.email } : undefined);

export function watchAccount(onChange: (a: Account | undefined) => void): () => void {
  return onAuthStateChanged(auth, (u) => onChange(toAccount(u)));
}

/** Completes a redirect sign-in after the page comes back from Google. */
export async function finishRedirect(): Promise<void> {
  await getRedirectResult(auth);
}

/**
 * Google sign-in. A popup keeps the app's state; where popups are blocked or unsupported
 * (some installed home-screen apps), fall back to a full-page redirect.
 */
export async function signIn(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported'].includes(code)) {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw e;
  }
}

export const signOut = () => fbSignOut(auth);

/** users/{uid}/events/{eventId}: one document per event, stamped with the server time it was stored. */
export function remoteFor(uid: string): Remote {
  const events = collection(store, 'users', uid, 'events');
  return {
    async push(list: readonly PantheonEvent[]) {
      const batch = writeBatch(store);
      for (const e of list) batch.set(doc(events, e.id), { ...e, syncedAt: serverTimestamp() });
      await batch.commit();
    },
    async pull(since: number | undefined) {
      const q = since === undefined ? query(events, orderBy('syncedAt')) : query(events, where('syncedAt', '>=', Timestamp.fromMillis(since)), orderBy('syncedAt'));
      const snap = await getDocs(q);
      let latest: number | undefined;
      const docs = snap.docs.map((d) => {
        const { syncedAt, ...event } = d.data() as { syncedAt?: Timestamp } & Record<string, unknown>;
        const ms = syncedAt?.toMillis();
        if (ms !== undefined && (latest === undefined || ms > latest)) latest = ms;
        return event;
      });
      return { docs, latest };
    },
  };
}
