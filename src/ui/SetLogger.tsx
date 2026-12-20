import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { LocalDate } from '../date/civil';
import type { SetLog, Target } from '../engine/progression';
import { SUPERSET_PAIR_REST_SEC } from '../config/rest';
import type { ItemPlan } from '../week/plan';
import type { VariantInfo } from '../week/targets';
import { haptic, logSets } from './actions';
import { RestBar, useRest } from './RestTimer';
import { SetCard, SetField } from './SetCard';
import { firstOpen, nextOpen, restClock, rowNeeds, rowSummary, seedFrom, type LoadRole, type Row, type RowKind } from './setRows';
import { Stepper } from './Stepper';
import { Hint, Minus, Plus } from './Icons';
import { loggedLine, techniqueLabel } from './targetText';
import { sprintBlockFor } from '../program/yearMap';
import { halveReps } from '../week/rx';
import { sprintSummary } from '../week/sprintLog';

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
  /** A deload week: sprints start with half the runs. */
  isDeload?: boolean;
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

/** One row per sprint run, prefilled with this block's run count, distance and the short end of its rest. */
function sprintRows(item: LoggerItem): Row[] {
  const block = sprintBlockFor(item.plan.template.blocks ?? [], item.plan.week);
  const first = (v: number | string | undefined) => (typeof v === 'number' ? v : Number.parseInt(String(v ?? ''), 10) || undefined);
  const existing = item.existing?.length ? sprintSummary(item.existing) : undefined;
  if (existing && item.existing!.length > 1) return item.existing!.map((s) => ({ ...s, done: true }));
  const reps = block ? (item.isDeload ? halveReps(block.reps) : block.reps) : undefined;
  const runs = existing?.runs || first(reps) || 6;
  const run: Row = { reps: 1, distance_m: existing?.distance_m ?? first(block?.distance_m), seconds: existing?.rest ?? block?.rest_sec_range[0], done: !!existing };
  return Array.from({ length: runs }, () => ({ ...run }));
}

function initialRows(item: LoggerItem): Row[] {
  if (item.plan.template.type === 'sprint') return sprintRows(item);
  if (item.existing?.length) return item.existing.map((s) => ({ ...s, done: true }));
  const t = item.target;
  const n = t?.sets ?? item.plan.rx.sets ?? 1;
  return Array.from({ length: n }, (_, i) => ({
    load: t?.status === 'set' ? t.load : item.info.mode === 'reps' || item.info.mode === 'timed' ? 0 : undefined,
    reps: t?.reps?.[i],
    seconds: t?.seconds?.[i],
    distance_m: t?.distance_m ?? item.plan.template.distance_m,
    done: false,
  }));
}

/** How long a set takes to fold and the next to open; the list is scrolled once that has settled. */
const SETTLE_MS = 300;

/**
 * The logging form. One set is open at a time with full-size steppers and one Done button; the
 * others fold to a line. Ticking a set starts the rest and opens the next; after the last one,
 * Save is the lit button.
 */
export function SetForm({ item, today, onSaved, onCancel, cancelLabel = 'Close', titleId, subtitle }: FormProps) {
  const rest = useRest();
  const uid = useId();
  const key = item.plan.key;
  const draft = drafts.get(key);
  const [rows, setRows] = useState<Row[]>(() => draft?.rows ?? initialRows(item));
  const [active, setActive] = useState<number | undefined>(() => firstOpen(rows));
  const [rir, setRir] = useState<number | undefined>(draft?.rir);
  const [effort, setEffort] = useState<number | undefined>(draft?.effort);
  const [notes, setNotes] = useState(draft?.notes ?? '');
  const [said, setSaid] = useState('');
  const actions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (rows.length) drafts.set(key, { rows, rir, effort, notes });
  }, [key, rows, rir, effort, notes]);

  // Keep the next step in view: the set that just opened, or Save once every set is done.
  const opened = useRef(false);
  useEffect(() => {
    if (!opened.current) return void (opened.current = true);
    const el = active === undefined ? actions.current : document.getElementById(`${uid}-${active}`)?.parentElement;
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => el?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' }), SETTLE_MS);
    return () => clearTimeout(t);
  }, [active, uid]);

  const { plan, info, target } = item;
  const t = plan.template;
  const sprint = t.type === 'sprint';
  const timed = info.mode === 'timed';
  const carry = info.mode === 'carry';
  const kind: RowKind = sprint ? 'sprint' : timed ? 'timed' : carry ? 'carry' : 'reps';
  const noun = sprint ? 'Run' : 'Set';
  const scale = info.scale;
  const added = info.mode === 'reps' || info.mode === 'timed';
  const loadLabel = added ? 'Added lb' : info.equipment === 'dumbbell' ? 'lb per dumbbell' : 'lb';
  const showLoad = !sprint && info.mode !== 'none' && (info.mode !== 'reps' || scale !== undefined);
  const role: LoadRole = !showLoad ? 'none' : added ? 'added' : 'main';

  const update = (i: number, patch: Partial<Row>) =>
    setRows((rs) =>
      rs.map((r, j) => {
        if (j === i) return { ...r, ...patch };
        // A new load carries forward to later sets not yet done.
        if (j > i && patch.load !== undefined && !r.done) return { ...r, load: patch.load };
        return r;
      }),
    );
  /** Sprint distance and rest are the same for every run. */
  const setAll = (patch: Partial<Row>) => setRows((rs) => rs.map((r) => ({ ...r, ...patch })));
  /** Seconds of rest that follow set i. */
  const restAfter = (i: number) => (sprint ? (rows[i]!.seconds ?? 0) : item.pairsWithNext ? SUPERSET_PAIR_REST_SEC : (plan.rx.rest_sec ?? 0));
  /** Sets that have been ticked at least once: rest follows the first tick, not a correction made later. */
  const ticked = useRef(new Set(rows.flatMap((r, i) => (r.done ? [i] : []))));
  const finishSet = (i: number) => {
    const wasDone = rows[i]!.done;
    const next = rows.map((r, j) => (j === i ? { ...r, done: !wasDone } : r));
    setRows(next);
    if (wasDone) return;
    haptic([8, 40, 8]);
    setActive(nextOpen(next, i));
    const secs = ticked.current.has(i) ? 0 : restAfter(i);
    ticked.current.add(i);
    setSaid(`${noun} ${i + 1} done.${secs > 0 ? ` Rest ${restClock(secs)}.` : ''}`);
    if (secs <= 0) return;
    const last = i === rows.length - 1;
    const after = sprint ? (last ? 'Sprints done' : `before run ${i + 2}`) : item.pairsWithNext ? 'then the next exercise' : last ? `${plan.rx.exercise} done` : `before set ${i + 2}`;
    rest.start(secs, after);
  };
  const addRow = () => {
    setRows((rs) => [...rs, { ...rs.at(-1)!, time_sec: undefined, done: false }]);
    setActive(rows.length);
  };
  const removeRow = () => {
    ticked.current.delete(rows.length - 1);
    setRows((rs) => rs.slice(0, -1));
    setActive((a) => (a !== undefined && a >= rows.length - 1 ? undefined : a));
  };

  const valid = rows.filter((r) => (sprint ? r.done || r.time_sec !== undefined : timed ? r.seconds !== undefined : r.reps !== undefined || carry));
  const missingLoad = showLoad && info.mode === 'load' && valid.some((r) => r.load === undefined);
  const canSave = valid.length > 0 && !missingLoad;
  /** While a set is open and not yet ticked, its Done button is the main action; otherwise Save is. */
  const doneIsNext = active !== undefined && rows[active]?.done === false;

  const save = () => {
    const sets: SetLog[] = valid.map(({ done: _done, ...s }, i, all) => ({
      ...s,
      reps: sprint ? 1 : s.reps,
      load: s.load === 0 && info.mode !== 'load' ? undefined : s.load,
      rir: i === all.length - 1 ? rir : undefined,
    }));
    void logSets(plan, today, info.variant, sets, { technique: target?.technique, effort, notes: notes.trim() || undefined }).then(() => {
      drafts.delete(key);
      onSaved();
    });
  };

  const loadField = (r: Row, i: number) => (
    <SetField label={added ? 'Added weight' : 'Weight'} hint={added ? 'lb, optional' : loadLabel}>
      <Stepper
        label={`set ${i + 1} ${loadLabel}`}
        locked={r.done}
        value={r.load}
        onChange={(v) => update(i, { load: v })}
        options={scale?.kind === 'discrete' ? scale.loads : undefined}
        step={scale?.kind === 'step' ? scale.step : 2.5}
        min={scale?.kind === 'step' ? (info.mode === 'load' ? scale.min : 0) : 0}
        max={scale?.kind === 'step' ? scale.max : undefined}
        placeholder="lb"
        seed={seedFrom(rows, i, 'load') ?? item.previous?.[i]?.load ?? item.previous?.at(-1)?.load}
      />
    </SetField>
  );
  const fields = (r: Row, i: number) => (
    <>
      {role === 'main' && loadField(r, i)}
      {sprint ? (
        <SetField label="Time" hint="seconds">
          <Stepper label={`run ${i + 1} time in seconds`} locked={r.done} value={r.time_sec} onChange={(v) => update(i, { time_sec: v })} step={0.1} min={1} max={120} placeholder="sec" seed={seedFrom(rows, i, 'time_sec') ?? item.previous?.[i]?.time_sec ?? item.previous?.at(-1)?.time_sec} />
        </SetField>
      ) : timed ? (
        <SetField label="Time" hint="seconds">
          <Stepper label={`set ${i + 1} seconds`} locked={r.done} value={r.seconds} onChange={(v) => update(i, { seconds: v })} step={5} min={5} max={180} placeholder="sec" seed={seedFrom(rows, i, 'seconds') ?? item.previous?.[i]?.seconds ?? t.seconds_min} />
        </SetField>
      ) : carry ? (
        <SetField label="Distance" hint="metres">
          <Stepper label={`set ${i + 1} metres`} locked={r.done} value={r.distance_m} onChange={(v) => update(i, { distance_m: v })} step={5} min={5} max={200} placeholder="m" seed={seedFrom(rows, i, 'distance_m')} />
        </SetField>
      ) : (
        <SetField label="Reps" hint={plan.rx.per_side ? 'per side' : undefined}>
          <Stepper label={`set ${i + 1} reps`} locked={r.done} value={r.reps} onChange={(v) => update(i, { reps: v })} min={0} max={60} placeholder="reps" seed={seedFrom(rows, i, 'reps') ?? plan.rx.reps_min} />
        </SetField>
      )}
      {role === 'added' && loadField(r, i)}
      {kind === 'reps' && i === rows.length - 1 && (
        <div className="set-tank">
          <span className="set-label">Left in the tank<span className="set-hint">reps you had left, optional</span></span>
          <div className="chips-row" role="radiogroup" aria-label="Reps in reserve on the last set">
            {[0, 1, 2, 3, 4].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rir === n} className="pick" onClick={() => setRir(rir === n ? undefined : n)}>
                {n === 4 ? '4+' : n}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );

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

        {sprint && (
          <div className="logger-sprint">
            <label className="field"><span>Distance, m</span><Stepper label="distance" value={rows[0]?.distance_m} onChange={(v) => setAll({ distance_m: v })} step={10} min={10} max={200} /></label>
            <label className="field"><span>Rest, s</span><Stepper label="rest seconds" value={rows[0]?.seconds} onChange={(v) => setAll({ seconds: v })} step={15} min={0} max={600} /></label>
          </div>
        )}

        <ol className="sets">
          {rows.map((r, i) => (
            <SetCard
              key={i}
              id={`${uid}-${i}`}
              index={i}
              count={rows.length}
              noun={noun}
              row={r}
              open={active === i}
              summary={rowSummary(r, kind, role) + (kind === 'reps' && i === rows.length - 1 && rir !== undefined && r.reps !== undefined ? ` · ${rir === 4 ? '4+' : rir} left` : '')}
              rest={rest.current && !r.done ? { clock: restClock(Math.ceil(rest.current.left / 1000)), share: Math.max(0, rest.current.left / rest.current.total) } : undefined}
              needs={rowNeeds(r, kind, showLoad && info.mode === 'load')}
              restAfter={ticked.current.has(i) ? 0 : restAfter(i)}
              onToggle={() => setActive(active === i ? undefined : i)}
              onDone={() => finishSet(i)}
            >
              {fields(r, i)}
            </SetCard>
          ))}
        </ol>
        <div className="logger-sets">
          <button type="button" className="btn btn-sm" onClick={addRow}><Plus /> Add a {noun.toLowerCase()}</button>
          {rows.length > 1 && <button type="button" className="btn btn-sm" aria-label={`Remove last ${noun.toLowerCase()}`} onClick={removeRow}><Minus /> Remove last</button>}
        </div>
        <p className="sr-only" role="status">{said}</p>

        {missingLoad && <p className="logger-warn">Pick a weight for each set. This first session becomes your baseline.</p>}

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

        <div className="logger-actions" ref={actions}>
          <button type="button" className="sheet-close" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={doneIsNext ? 'btn btn-accent' : 'btn-primary'} disabled={!canSave} onClick={save}>
            {canSave ? `Save ${valid.length} ${sprint ? (valid.length === 1 ? 'run' : 'runs') : valid.length === 1 ? 'set' : 'sets'}` : missingLoad ? 'Add a weight to save' : sprint ? 'Time or tick a run to save' : timed ? 'Add seconds to save' : 'Add reps to save'}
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

