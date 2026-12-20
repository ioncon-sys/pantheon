import type { SyncState } from './useCloudSync';

const ago = (t: number) => {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

interface Props {
  state: SyncState;
  signIn: () => void;
  signOut: () => void;
  syncNow: () => void;
}

/** Settings: turn cloud sync on with Google, see when it last ran, sync now or sign out. */
export function SyncSection({ state, signIn, signOut, syncNow }: Props) {
  const signedIn = !!state.email || state.phase === 'syncing' || state.phase === 'ready';
  return (
    <section className="block" aria-labelledby="sync-h">
      <h2 id="sync-h" className="block-h">Sync</h2>
      {!signedIn ? (
        <>
          <p className="block-text">Keep your log on every device. Sign in with Google and your history uploads, then stays in step everywhere you sign in. Everything still works offline and catches up later.</p>
          <div className="btn-row">
            <button type="button" className="btn btn-accent" disabled={state.phase === 'starting'} onClick={signIn}>
              {state.phase === 'starting' ? 'Opening Google…' : 'Sign in with Google'}
            </button>
          </div>
        </>
      ) : (
        <>
          <dl className="facts">
            <dt>Account</dt><dd>{state.email ?? 'Signed in'}</dd>
            <dt>Status</dt>
            <dd role="status">
              {state.phase === 'syncing'
                ? 'Syncing…'
                : state.phase === 'error'
                  ? 'Not synced'
                  : state.lastSync
                    ? `Synced ${ago(state.lastSync)}${state.lastPushed || state.lastPulled ? ` (${state.lastPushed ?? 0} up, ${state.lastPulled ?? 0} down)` : ''}`
                    : 'Waiting to sync'}
            </dd>
          </dl>
          <div className="btn-row">
            <button type="button" className="btn" disabled={state.phase === 'syncing'} onClick={syncNow}>Sync now</button>
            <button type="button" className="btn" onClick={signOut}>Sign out</button>
          </div>
          <p className="block-text">Signing out stops syncing on this device. Nothing is deleted here or in the cloud.</p>
        </>
      )}
      {state.error && <p className="sync-error" role="alert">{state.error}</p>}
    </section>
  );
}
