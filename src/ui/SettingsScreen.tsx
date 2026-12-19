import type { Seed } from '../seed/schema';
import { db } from '../store/db';
import { backUp, lastBackup, protectStorage } from './platform';
import { importEvents, parseExport } from '../store/import';
import { useEffect, useState, type ReactNode } from 'react';
import { saveProgram, setArchived } from './actions';
import { fullDate } from '../date/format';
import type { LocalDate } from '../date/civil';

export function SettingsScreen({ seed, today, week, archivedAt, sync }: { seed: Seed; today: LocalDate; week: number; archivedAt?: number; sync: ReactNode }) {
  const [backedUp, setBackedUp] = useState(lastBackup());
  const [persisted, setPersisted] = useState<boolean>();
  useEffect(() => void protectStorage().then(setPersisted), []);
  const exportAs = async (kind: 'json' | 'csv') => {
    const r = await backUp(kind, today);
    if (r !== 'cancelled') setBackedUp(lastBackup());
  };
  const [message, setMessage] = useState<string>();
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = await importEvents(db, parseExport(await f.text()));
      setMessage(r.added ? `Imported ${r.added} records${r.skipped ? ` (${r.skipped} already here)` : ''}.` : 'Nothing new: everything in that file is already here.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'That file could not be read.');
    }
  };
  const p = seed.program;
  return (
    <>
      <header className="wk-head">
        <h1 className="head-title tight">Settings</h1>
      </header>

      {sync}

      <section className="block" aria-labelledby="data-h">
        <h2 id="data-h" className="block-h">Your data</h2>
        <p className="block-text">Everything is stored on this phone. Nothing is ever deleted: un-checking adds a record rather than erasing one. With sync on, the cloud keeps a copy too; a backup file is still worth saving now and then.</p>
        <dl className="facts">
          <dt>Last backup</dt><dd>{backedUp ? `${fullDate(backedUp)} ${backedUp.slice(0, 4)}` : 'Never'}</dd>
          <dt>Storage</dt><dd>{persisted === true ? 'Protected: the browser will not clear it' : persisted === false ? 'Not protected yet. Installing the app to your home screen helps.' : 'Checking…'}</dd>
        </dl>
        <div className="btn-row">
          <button type="button" className="btn-primary" onClick={() => void exportAs('json')}>Back up now</button>
          <button type="button" className="btn" onClick={() => void exportAs('csv')}>Spreadsheet (CSV)</button>
          <label className="btn btn-file">
            Restore a backup
            <input type="file" accept="application/json,.json" onChange={(e) => void importFile(e.target.files?.[0])} />
          </label>
        </div>
        <p className="block-text">On iPhone, Back up now opens the share sheet: choose Save to Files (iCloud Drive keeps it safe). Restoring a backup only adds what isn't already here; it never removes or overwrites anything. The spreadsheet file is for looking at your sets in Numbers or Excel.</p>
        {message && <p className="block-text" role="status">{message}</p>}
      </section>

      <section className="block" aria-labelledby="program-h">
        <h2 id="program-h" className="block-h">Program</h2>
        <div className="btn-row"><a className="btn" href="./welcome.html">About Pantheon: the climb</a></div>
        <dl className="facts">
          <dt>Name</dt><dd>{p.name}</dd>
          <dt>{today < p.start_date ? 'Starts' : 'Started'}</dt><dd>{fullDate(p.start_date)} {p.start_date.slice(0, 4)}</dd>
          <dt>Year review</dt><dd>{fullDate(p.review_date)} {p.review_date.slice(0, 4)}</dd>
          <dt>Time zone</dt><dd>{p.timezone.replace('_', ' ')}</dd>
        </dl>
        <label className="eq-field">
          <span className="setting-text"><span>Deload every</span><span className="muted">Half the sets and lighter loads that week</span></span>
          <select id="deload-every" className="select" value={p.deload.every_n_weeks} onChange={(e) => void saveProgram(week, Number(e.target.value))}>
            {[4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n} weeks</option>)}
          </select>
        </label>
      </section>

      <StartOver week={week} archivedAt={archivedAt} />

    </>
  );
}

/** Archive everything logged so far (for clearing test taps), with an on-page confirmation. Undoable. */
function StartOver({ week, archivedAt }: { week: number; archivedAt?: number }) {
  const [confirming, setConfirming] = useState(false);
  const when = archivedAt ? new Date(archivedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : undefined;
  return (
    <section className="block" aria-labelledby="reset-h">
      <h2 id="reset-h" className="block-h">Start over</h2>
      {archivedAt ? (
        <>
          <p className="block-text">Your history from before {when} is archived, and your weights carried over. It is still stored and still in every export.</p>
          <div className="btn-row"><button type="button" className="btn" onClick={() => void setArchived(week, false)}>Restore archived history</button></div>
        </>
      ) : confirming ? (
        <>
          <p className="block-text">Everything logged so far will be hidden: checks, sets, habits, XP, streaks and badges. Your weights stay: each exercise carries on from its last logged session, and your own targets and body-weight check-ins are kept. Equipment and program settings stay too. You can restore the rest from here at any time.</p>
          <div className="btn-row">
            <button type="button" className="btn-primary" onClick={() => void setArchived(week, true).then(() => setConfirming(false))}>Archive and start over</button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>Keep everything</button>
          </div>
        </>
      ) : (
        <>
          <p className="block-text">Reset every stat and keep the weights. Nothing is deleted.</p>
          <div className="btn-row"><button type="button" className="btn" onClick={() => setConfirming(true)}>Start over…</button></div>
        </>
      )}
    </section>
  );
}
