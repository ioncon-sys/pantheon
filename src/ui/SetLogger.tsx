import { useEffect, useRef, useState } from 'react';
import type { LocalDate } from '../date/civil';
import type { SetLog, Target } from '../engine/progression';
import { SUPERSET_PAIR_REST_SEC } from '../config/rest';
import type { ItemPlan } from '../week/plan';
import type { VariantInfo } from '../week/targets';
import { logSets } from './actions';
import { RestBar, useRest } from './RestTimer';
import { Stepper } from './Stepper';
import { Minus, Plus } from './Icons';
import { loggedLine, techniqueLabel } from './targetText';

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

interface Props {
  item: LoggerItem | undefined;
  today: LocalDate;
  onClose: () => void;
}

/** Drafts survive closing the sheet until saved (in memory, this visit only). */
const drafts = new Map<string, { rows: Row[]; rir?: number; effort?: number; notes: string }>();

function initialRows(item: LoggerItem): Row[] {
  if (item.existing?.length) return item.existing.map((s) => ({ ...s, done: true }));
  const t = item.target;
  const n = t?.sets ?? item.plan.rx.sets ?? 1;
  if (item.plan.template.type === 'sprint') return [{ reps: undefined, distance_m: undefined, seconds: undefined, done: false }];
  return Array.from({ length: n }, (_, i) => ({
    load: t?.status === 'set' ? t.load : item.info.mode === 'reps' || item.info.mode === 'timed' ? 0 : undefined,
    reps: t?.reps?.[i],
    seconds: t?.seconds?.[i],
    distance_m: t?.distance_m ?? item.plan.template.distance_m,
    done: false,
  }));
}

export function SetLogger({ item, today, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const rest = useRest();
  const key = item?.plan.key ?? '';
  const [rows, setRows] = useState<Row[]>([]);
  const [rir, setRir] = useState<number>();
  const [effort, setEffort] = useState<number>();
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item) {
      const draft = drafts.get(item.plan.key);
      setRows(draft?.rows ?? initialRows(item));
      setRir(draft?.rir);
      setEffort(draft?.effort);
      setNotes(draft?.notes ?? '');
      if (!d.open) d.showModal();
    } else if (d.open) d.close();
  }, [item]);

  useEffect(() => {
    if (item && rows.length) drafts.set(key, { rows, rir, effort, notes });
  }, [item, key, rows, rir, effort, notes]);

  if (!item) return <dialog ref={ref} className="sheet" />;

  const { plan, info, target } = item;
  const t = plan.template;
  const sprint = t.type === 'sprint';
  const scale = info.scale;
  const options = scale?.kind === 'discrete' ? scale.loads : undefined;
  const loadLabel = info.mode === 'reps' || info.mode === 'timed' ? 'Added lb' : info.equipment === 'dumbbell' ? 'lb each' : 'lb';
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
      onClose();
    });
  };

  return (
    <dialog ref={ref} className="sheet logger" onClose={onClose} aria-labelledby="logger-h">
      <div className="sheet-body">
        <p id="logger-h" className="sheet-title">{plan.rx.exercise}</p>
        {target && (
          <p className="logger-why">
            {target.technique && <strong>{techniqueLabel(target.technique)}. </strong>}
            {target.why}
          </p>
        )}
        {item.previous && <p className="logger-last tnum"><span className="muted">Last time</span> {loggedLine(item.previous, info, sprint)}</p>}
        {t.cue && <p className="logger-cue">{t.cue}</p>}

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
              <span>{timed ? 'Seconds' : carry ? 'Metres' : 'Reps'}</span>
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
                  />
                )}
                {timed ? (
                  <Stepper label={`set ${i + 1} seconds`} value={r.seconds} onChange={(v) => update(i, { seconds: v })} step={5} min={5} max={180} placeholder="sec" />
                ) : carry ? (
                  <Stepper label={`set ${i + 1} metres`} value={r.distance_m} onChange={(v) => update(i, { distance_m: v })} step={5} min={5} max={200} placeholder="m" />
                ) : (
                  <Stepper label={`set ${i + 1} reps`} value={r.reps} onChange={(v) => update(i, { reps: v })} min={0} max={60} placeholder="reps" />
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
          <button type="button" className="sheet-close" onClick={onClose}>Close</button>
          <button type="button" className="btn-primary" disabled={!canSave} onClick={save}>
            {canSave ? `Save ${!sprint ? `${valid.length} ${valid.length === 1 ? 'set' : 'sets'}` : ''}` : missingLoad ? 'Add a weight to save' : 'Add reps to save'}
          </button>
        </div>
      </div>
    </dialog>
  );
}

