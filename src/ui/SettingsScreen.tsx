import type { Seed } from '../seed/schema';
import { db } from '../store/db';
import { backUp, lastBackup, protectStorage } from './platform';
import { importEvents, parseExport } from '../store/import';
import { useEffect, useState, type ReactNode } from 'react';
import { saveEquipment, saveProgram, setArchived } from './actions';
import { fullDate } from '../date/format';
import type { LocalDate } from '../date/civil';

interface Prefs {
  restOn: boolean;
  setRestOn: (v: boolean) => void;
  restSound: boolean;
  setRestSound: (v: boolean) => void;
  hapticsOn: boolean;
  setHapticsOn: (v: boolean) => void;
  flashes: boolean;
  setFlashes: (v: boolean) => void;
  weighIn: boolean;
  setWeighIn: (v: boolean) => void;
  plaques: boolean;
  setPlaques: (v: boolean) => void;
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

export function SettingsScreen({ seed, today, week, prefs, archivedAt, sync }: { seed: Seed; today: LocalDate; week: number; prefs: Prefs; archivedAt?: number; sync: ReactNode }) {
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

      <section className="block" aria-labelledby="training-h">
        <h2 id="training-h" className="block-h">Training</h2>
        <div className="settings-list">
          <Switch label="Rest timer" hint="Starts when you tick off a set" on={prefs.restOn} set={prefs.setRestOn} />
          <Switch label="Rest chime" hint="Two soft tones when rest is over" on={prefs.restSound} set={prefs.setRestSound} />
          <Switch label="Haptics" hint="A light tap when you check things off" on={prefs.hapticsOn} set={prefs.setHapticsOn} />
          <Switch label="Sunday weigh-in" hint="A card on Sunday mornings to log body weight" on={prefs.weighIn} set={prefs.setWeighIn} />
          <Switch label="Lightning flashes" hint="Off shows a soft glow instead of bolts and flashes" on={prefs.flashes} set={prefs.setFlashes} />
        </div>
      </section>

      <section className="block" aria-labelledby="look-h">
        <h2 id="look-h" className="block-h">Look</h2>
        <div className="settings-list">
          <Switch label="Bronze plaque buttons" hint="Heavier Greek-key frames and capital lettering on every button" on={prefs.plaques} set={prefs.setPlaques} />
        </div>
      </section>

      <EquipmentSection seed={seed} week={week} />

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

const list = (v: string) =>
  v.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);

/** SPEC 6.6: the equipment inventory per location. Changes the loads the engine can pick. */
function EquipmentSection({ seed, week }: { seed: Seed; week: number }) {
  const p = seed.progression.equipment_profiles;
  const step = p.office.dumbbells_lb_per_hand.step_lb;
  const [home, setHome] = useState(p.home.dumbbells_lb_per_hand.join(', '));
  const [plates, setPlates] = useState(p.home.micro_plates_lb.join(', '));
  const [dbStep, setDbStep] = useState(typeof step === 'number' ? String(step) : '5');
  const [dbMax, setDbMax] = useState(String(p.office.dumbbells_lb_per_hand.max));
  const [bar, setBar] = useState(String(p.office.smith_machine.empty_bar_lb));
  const [machine, setMachine] = useState(String(seed.progression.increments_lb.machine_or_cable));
  const [saved, setSaved] = useState(false);
  const field = (label: string, hint: string, value: string, set: (v: string) => void, wide = false) => (
    <label className="eq-field" data-wide={wide || undefined}>
      <span className="setting-text"><span>{label}</span><span className="muted">{hint}</span></span>
      <input className="text-in tnum" inputMode="decimal" value={value} onChange={(e) => { set(e.target.value); setSaved(false); }} />
    </label>
  );
  const save = () =>
    void saveEquipment(week, {
      homeDumbbells: list(home),
      homeMicroPlates: list(plates),
      officeDumbbellStep: list(dbStep)[0],
      officeDumbbellMax: list(dbMax)[0],
      smithEmptyBar: Number(bar) >= 0 ? Number(bar) : undefined,
      machineStep: list(machine)[0],
    }).then(() => setSaved(true));

  return (
    <section className="block" aria-labelledby="eq-h">
      <h2 id="eq-h" className="block-h">Equipment</h2>
      <p className="block-text">Targets only ever use weights you have. Change these and every target recalculates.</p>
      <div className="eq-list">
        {field('Home dumbbells, lb per hand', 'Every pair you own, separated by commas', home, setHome, true)}
        {field('Home micro-plates, lb', 'Add-on plates per dumbbell, separated by commas. Leave empty if none', plates, setPlates, true)}
        {field('Office dumbbell step, lb', 'Gap between office pairs', dbStep, setDbStep)}
        {field('Office heaviest dumbbell, lb', 'Per hand', dbMax, setDbMax)}
        {field('Smith machine empty bar, lb', 'Check the plate on the machine', bar, setBar)}
        {field('Cable and machine step, lb', 'Smallest pin jump', machine, setMachine)}
      </div>
      <div className="btn-row">
        <button type="button" className="btn btn-accent" onClick={save}>Save equipment</button>
      </div>
      {saved && <p className="block-text" role="status">Saved. Targets now use this equipment.</p>}
    </section>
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
