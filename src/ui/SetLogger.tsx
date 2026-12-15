import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { LocalDate } from '../date/civil';
import type { SetLog, Target } from '../engine/progression';
import { SUPERSET_PAIR_REST_SEC } from '../config/rest';
import type { ItemPlan } from '../week/plan';
import type { VariantInfo } from '../week/targets';
import { logSets } from './actions';
import { RestBar, useRest } from './RestTimer';
import { Stepper } from './Stepper';
import { Hint, Minus, Plus } from './Icons';
import { loggedLine, techniqueLabel } from './targetText';
import { sprintBlockFor } from '../program/yearMap';

export interface LoggerItem {
  plan: ItemPlan;
  info: VariantInfo;
  target?: Target;
  /** True when the next item is the other half of a superset: rest briefly, then do it. */
  pairsWithNext: boolean;
  /** Last logged sets, shown for reference. */
  previous?: SetLog[];
  /** This week's log when editing a session already saved. */
  existing?: SetLog[];
}

interface Row extends SetLog {
  done: boolean;
}

interface FormProps {
  item: LoggerItem;
  today: LocalDate;
  /** After a successful save. */
  onSaved: () => void;
  onCancel: () => void;
  cancelLabel?: string;
  /** Heading level id, so a surrounding dialog can name itself after the exercise. */
  titleId?: string;
  /** Shown right under the exercise name (workout mode puts the prescription here). */
  subtitle?: ReactNode;
}

/** Drafts survive closing the sheet until saved (in memory, this visit only). */
const drafts = new Map<string, { rows: Row[]; rir?: number; effort?: number; notes: string }>();

function initialRows(item: LoggerItem): Row[] {
  if (item.existing?.length) return item.existing.map((s) => ({ ...s, done: true }));
  const t = item.target;
  const n = t?.sets ?? item.plan.rx.sets ?? 1;
  if (item.plan.template.type === 'sprint') {
    // Prefill this block's distance and the short end of its rest; only the reps run are left to enter.
    const block = sprintBlockFor(item.plan.template.blocks ?? [], item.plan.week);
    const dist = typeof block?.distance_m === 'number' ? block.distance_m : Number.parseInt(String(block?.distance_m ?? ''), 10) || undefined;
    return [{ reps: undefined, distance_m: dist, seconds: block?.rest_sec_range[0], done: false }];
  }
  return Array.from({ length: n }, (_, i) => ({
    load: t?.status === 'set' ? t.load : item.info.mode === 'reps' || item.info.mode === 'timed' ? 0 : undefined,
    reps: t?.reps?.[i],
    seconds: t?.seconds?.[i],
    distance_m: t?.distance_m ?? item.plan.template.distance_m,
    done: false,
  }));
}

/** The logging form: one row per set, last-set RIR or sprint effort, and Save. */
export function SetForm({ item, today, onSaved, onCancel, cancelLabel = 'Close', titleId, subtitle }: FormProps) {
  const rest = useRest();
  const key = item.plan.key;
  const draft = drafts.get(key);
  const [rows, setRows] = useState<Row[]>(() => draft?.rows ?? initialRows(item));
  const [rir, setRir] = useState<number | undefined>(draft?.rir);
  const [effort, setEffort] = useState<number | undefined>(draft?.effort);
  const [notes, setNotes] = useState(draft?.notes ?? '');

  useEffect(() => {
    if (rows.length) drafts.set(key, { rows, rir, effort, notes });
  }, [key, rows, rir, effort, notes]);

  const { plan, info, target } = item;
  const t = plan.template;
  const sprint = t.type === 'sprint';
  const scale = info.scale;
  const options = scale?.kind === 'discrete' ? scale.loads : undefined;
  const loadLabel = info.mode === 'reps' || info.mode === 'timed' ? 'Added lb' : info.equipment === 'dumbbell' ? 'lb per dumbbell' : 'lb';
  const showLoad = !sprint && info.mode !== 'none' && (info.mode !== 'reps' || scale !== undefined);
  const timed = info.mode === 'timed';
  const carry = info.mode === 'carry';

  const update = (i: number, patch: Partial<Row>) =>
    setRows((rs) =>
      rs.map((r, j) => {
        if (j === i) return { ...r, ...patch };
        // A new load carries forward to later sets not yet done.
        if (j > i && patch.load !== undefined && !r.done) return { ...r, load: patch.load };
        return r;
      }),
    );
  const finishSet = (i: number) => {
    const wasDone = rows[i]!.done;
    update(i, { done: !wasDone });
    if (wasDone) return;
    const last = i === rows.length - 1;
    const pair = item.pairsWithNext;
    const secs = pair ? SUPERSET_PAIR_REST_SEC : (plan.rx.rest_sec ?? 0);
    rest.start(secs, pair ? 'then the next exercise' : last ? `${plan.rx.exercise} done` : `before set ${i + 2}`);
  };

  const valid = rows.filter((r) => (sprint ? r.reps !== undefined : timed ? r.seconds !== undefined : r.reps !== undefined || carry));
  const missingLoad = showLoad && info.mode === 'load' && valid.some((r) => r.load === undefined);
  const canSave = valid.length > 0 && !missingLoad;

  const save = () => {
    const sets: SetLog[] = valid.map(({ done: _done, ...s }, i, all) => ({
      ...s,
      load: s.load === 0 && info.mode !== 'load' ? undefined : s.load,
      rir: i === all.length - 1 ? rir : undefined,
    }));
    void logSets(plan, today, info.variant, sets, { technique: target?.technique, effort, notes: notes.trim() || undefined }).then(() => {
      drafts.delete(key);
      onSaved();
    });
  };

  return (
    <>
        <p id={titleId} className="sheet-title">{plan.rx.exercise}</p>
        {subtitle}
        {target && (
          <p className="logger-why">
            {target.technique && <strong>{techniqueLabel(target.technique)}. </strong>}
            {target.why}
          </p>
        )}
        {item.previous && <p className="logger-last tnum"><span className="muted">Last time</span> {loggedLine(item.previous, info, sprint)}</p>}
        {plan.rx.cue && <p className="logger-cue"><Hint />{plan.rx.cue}</p>}
        {t.ramp_sets && <p className="logger-note">{t.ramp_sets} lighter warm-up sets first.</p>}

        {sprint ? (
          <div className="logger-sprint">
            <label className="field"><span>Reps run</span><Stepper label="reps run" value={rows[0]?.reps} onChange={(v) => update(0, { reps: v })} min={0} max={20} /></label>
            <label className="field"><span>Distance, m</span><Stepper label="distance" value={rows[0]?.distance_m} onChange={(v) => update(0, { distance_m: v })} step={10} min={10} max={200} /></label>
            <label className="field"><span>Block time, s</span><Stepper label="total running time in seconds" value={rows[0]?.time_sec} onChange={(v) => update(0, { time_sec: v })} step={0.5} min={1} max={600} placeholder="–" /></label>
            <label className="field"><span>Rest, s</span><Stepper label="rest seconds" value={rows[0]?.seconds} onChange={(v) => update(0, { seconds: v })} step={15} min={0} max={600} /></label>
          </div>
        ) : (
          <div className="logger-table">
            <div className="logger-head" aria-hidden>
              <span>Set</span>
              {showLoad && <span>{loadLabel}</span>}
              <span>{timed ? 'Seconds' : carry ? 'Metres' : plan.rx.per_side ? 'Reps per side' : 'Reps'}</span>
              <span>Done</span>
            </div>
            {rows.map((r, i) => (
              <div key={i} className="logger-row" data-done={r.done || undefined}>
                <span className="logger-n tnum">{i + 1}</span>
                {showLoad && (
                  <Stepper
                    label={`set ${i + 1} ${loadLabel}`}
                    value={r.load}
                    onChange={(v) => update(i, { load: v })}
                    options={options}
                    step={scale?.kind === 'step' ? scale.step : 2.5}
                    min={scale?.kind === 'step' ? (info.mode === 'load' ? scale.min : 0) : 0}
                    max={scale?.kind === 'step' ? scale.max : undefined}
                    placeholder="lb"
                    unit={loadLabel}
                  />
                )}
                {timed ? (
                  <Stepper label={`set ${i + 1} seconds`} value={r.seconds} onChange={(v) => update(i, { seconds: v })} step={5} min={5} max={180} placeholder="sec" unit="seconds" />
                ) : carry ? (
                  <Stepper label={`set ${i + 1} metres`} value={r.distance_m} onChange={(v) => update(i, { distance_m: v })} step={5} min={5} max={200} placeholder="m" unit="metres" />
                ) : (
                  <Stepper label={`set ${i + 1} reps`} value={r.reps} onChange={(v) => update(i, { reps: v })} min={0} max={60} placeholder="reps" unit={plan.rx.per_side ? 'reps per side' : 'reps'} />
                )}
                <button type="button" className="logger-done" aria-pressed={r.done} aria-label={`Set ${i + 1} done${r.done ? '' : ', start rest'}`} onClick={() => finishSet(i)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </button>
              </div>
            ))}
            <div className="logger-sets">
              <button type="button" className="btn btn-sm" onClick={() => setRows((rs) => [...rs, { ...rs.at(-1)!, done: false }])}><Plus /> Add a set</button>
              {rows.length > 1 && <button type="button" className="btn btn-sm" onClick={() => setRows((rs) => rs.slice(0, -1))}><Minus /> Remove last set</button>}
            </div>
          </div>
        )}

        {missingLoad && <p className="logger-warn">Pick a weight for each set. This first session becomes your baseline.</p>}

        {!sprint && !timed && !carry && (
          <>
            <p className="sheet-label">Last set: reps left in the tank <span className="muted">(optional)</span></p>
            <div className="chips-row" role="radiogroup" aria-label="Reps in reserve on the last set">
              {[0, 1, 2, 3, 4].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rir === n} className="pick" onClick={() => setRir(rir === n ? undefined : n)}>
                  {n === 4 ? '4+' : n}
                </button>
              ))}
            </div>
          </>
        )}

        {sprint && (
          <>
            <p className="sheet-label">Effort, 1 to 10</p>
            <div className="chips-row" role="radiogroup" aria-label="Effort">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" role="radio" aria-checked={effort === n} className="pick" onClick={() => setEffort(effort === n ? undefined : n)}>{n}</button>
              ))}
            </div>
            <label className="field-wide">
              <span className="sheet-label">Notes</span>
              <textarea rows={2} value={notes} placeholder="Back, hamstrings, surface…" onChange={(e) => setNotes(e.target.value)} />
            </label>
            <p className="sheet-hint">Back or hamstrings flaring? Stop, switch to 8 to 10 second hill sprints, or skip today.</p>
          </>
        )}

        <RestBar inline />

        <div className="logger-actions">
          <button type="button" className="sheet-close" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className="btn-primary" disabled={!canSave} onClick={save}>
            {canSave ? `Save ${sprint ? 'sprints' : `${valid.length} ${valid.length === 1 ? 'set' : 'sets'}`}` : missingLoad ? 'Add a weight to save' : sprint ? 'Add reps run to save' : timed ? 'Add seconds to save' : 'Add reps to save'}
          </button>
        </div>
    </>
  );
}

/** The set logger as a bottom sheet (from an exercise row). */
export function SetLogger({ item, today, onClose }: { item: LoggerItem | undefined; today: LocalDate; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
  }, [item]);
  return (
    <dialog ref={ref} className="sheet logger" onClose={onClose} aria-labelledby="logger-h">
      <div className="sheet-body">
        {item && <SetForm key={item.plan.key} item={item} today={today} onSaved={onClose} onCancel={onClose} titleId="logger-h" />}
      </div>
    </dialog>
  );
}

