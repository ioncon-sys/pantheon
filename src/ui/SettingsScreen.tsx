import type { Seed } from '../seed/schema';
import { allEvents, db } from '../store/db';
import { download, toCsv, toJson } from '../store/export';
import { importEvents, parseExport } from '../store/import';
import { useState } from 'react';
import { fullDate } from '../date/format';
import type { LocalDate } from '../date/civil';

interface Prefs {
  restOn: boolean;
  setRestOn: (v: boolean) => void;
  hapticsOn: boolean;
  setHapticsOn: (v: boolean) => void;
  flashes: boolean;
  setFlashes: (v: boolean) => void;
  weighIn: boolean;
  setWeighIn: (v: boolean) => void;
}

function Switch({ label, hint, on, set }: { label: string; hint: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" className="setting" role="switch" aria-checked={on} onClick={() => set(!on)}>
      <span className="setting-text">
        <span>{label}</span>
        <span className="muted">{hint}</span>
      </span>
      <span className="switch" aria-hidden />
    </button>
  );
}

export function SettingsScreen({ seed, today, prefs }: { seed: Seed; today: LocalDate; prefs: Prefs }) {
  const exportAs = async (kind: 'json' | 'csv') => {
    const events = await allEvents(db);
    if (kind === 'json') download(`pantheon-${today}.json`, toJson(events, seed), 'application/json');
    else download(`pantheon-${today}.csv`, toCsv(events), 'text/csv');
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

      <section className="block" aria-labelledby="training-h">
        <h2 id="training-h" className="block-h">Training</h2>
        <div className="settings-list">
          <Switch label="Rest timer" hint="Starts when you tick off a set" on={prefs.restOn} set={prefs.setRestOn} />
          <Switch label="Haptics" hint="A light tap when you check things off" on={prefs.hapticsOn} set={prefs.setHapticsOn} />
          <Switch label="Sunday weigh-in" hint="A card on Sunday mornings to log body weight" on={prefs.weighIn} set={prefs.setWeighIn} />
          <Switch label="Lightning flashes" hint="Off shows a soft glow instead of bolts and flashes" on={prefs.flashes} set={prefs.setFlashes} />
        </div>
      </section>

      <section className="block" aria-labelledby="data-h">
        <h2 id="data-h" className="block-h">Your data</h2>
        <p className="block-text">Everything is stored on this device first. Nothing is ever deleted: un-checking adds a record rather than erasing one.</p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={() => void exportAs('json')}>Export JSON</button>
          <button type="button" className="btn" onClick={() => void exportAs('csv')}>Export CSV</button>
          <label className="btn btn-file">
            Import JSON
            <input type="file" accept="application/json,.json" onChange={(e) => void importFile(e.target.files?.[0])} />
          </label>
        </div>
        <p className="block-text">Importing adds what isn't already here. It never removes or overwrites anything.</p>
        {message && <p className="block-text" role="status">{message}</p>}
      </section>

      <section className="block" aria-labelledby="program-h">
        <h2 id="program-h" className="block-h">Program</h2>
        <dl className="facts">
          <dt>Name</dt><dd>{p.name}</dd>
          <dt>Started</dt><dd>{fullDate(p.start_date)} {p.start_date.slice(0, 4)}</dd>
          <dt>Year review</dt><dd>{fullDate(p.review_date)} {p.review_date.slice(0, 4)}</dd>
          <dt>Time zone</dt><dd>{p.timezone.replace('_', ' ')}</dd>
          <dt>Deload</dt><dd>Every {p.deload.every_n_weeks} weeks</dd>
        </dl>
      </section>

      <section className="block" aria-labelledby="health-h">
        <h2 id="health-h" className="block-h">Your back</h2>
        <p className="block-text">
          Pantheon gives training guidance, not medical advice. If back pain spreads down a leg, causes numbness or tingling, or
          isn't getting better, see a physiotherapist or doctor before training through it.
        </p>
      </section>
    </>
  );
}
