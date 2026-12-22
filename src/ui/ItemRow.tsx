import { useState } from 'react';
import type { LocalDate } from '../date/civil';
import { dayOfMonth, shortMonth, shortWeekday } from '../date/format';
import type { LoggedSession, Target } from '../engine/progression';
import type { Location } from '../seed/schema';
import { prescriptionAt } from '../seed/variants';
import { formatRx } from '../week/rx';
import type { VariantInfo } from '../week/targets';
import type { ItemView } from '../week/views';
import { check, reset, setTarget } from './actions';
import { ChevronDown, Hint, Options, Plus, Tick } from './Icons';
import { Stepper } from './Stepper';
import { Collapse } from './Collapse';
import { BodyMap } from './body/BodyMap';
import { Sparkline } from './charts/Sparkline';
import { sessionTrend } from '../game/progress';
import { FLAG_TAG, loggedLine, targetLine } from './targetText';

export type GroupPos = 'solo' | 'first' | 'middle' | 'last';

interface Props {
  view: ItemView;
  info: VariantInfo;
  target?: Target;
  history: LoggedSession[];
  location: Location;
  isDeload: boolean;
  today: LocalDate;
  readOnly: boolean;
  groupPos: GroupPos;
  /** Labels of the items this one alternates with, shown on the first of a superset. */
  pairWith?: string[];
  onMenu: (v: ItemView) => void;
  onLog: () => void;
  lostLb?: number;
  /** Called after a one-tap check, so the screen can offer Undo. */
  onChecked?: (plan: ItemView['plan']) => void;
}

const SKIP_LABEL = { time: 'No time', equipment: 'No equipment', travel: 'Travel', other: 'Other' } as const;
const PRIORITY_LABEL = { 1: 'Essential', 2: 'Important', 3: 'Optional' } as const;
const lbFmt = new Intl.NumberFormat('en-CA');
const date = (d: LocalDate) => `${shortWeekday(d)} ${dayOfMonth(d)} ${shortMonth(d)}`;

function statusText(v: ItemView): { text: string; tone?: 'ember' } | undefined {
  const t = v.timing;
  switch (t.kind) {
    case 'done':
      return t.daysLate > 0 && v.record.completedOn ? { text: `Done ${shortWeekday(v.record.completedOn)}, ${t.daysLate} ${t.daysLate === 1 ? 'day' : 'days'} late` } : undefined;
    case 'substituted':
      return v.record.substitution ? { text: `Swapped · ${v.record.substitution.activity}, ${v.record.substitution.minutes} min` } : undefined;
    case 'skipped':
      return { text: `Skipped${v.record.skipReason ? ` · ${SKIP_LABEL[v.record.skipReason]}` : ''}` };
    case 'excused':
      return { text: v.record.excuseReason === 'sick' ? 'Excused · Sick' : 'Excused · Hurt' };
    case 'missed':
      return { text: 'Missed', tone: 'ember' };
    default:
      return undefined;
  }
}

export function ItemRow({ view, info, target, history, location, isDeload, today, readOnly, groupPos, pairWith, onMenu, onLog, lostLb, onChecked }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  /** Bumped on each check so the pop, burst and row flash replay. */
  const [pop, setPop] = useState(0);
  const { plan } = view;
  const t = plan.template;
  const sprint = t.type === 'sprint';
  const done = view.timing.kind === 'done' || view.timing.kind === 'substituted';
  const settled = view.timing.kind === 'skipped' || view.timing.kind === 'excused';
  const status = statusText(view);
  const other: Location = location === 'home' ? 'office' : 'home';
  const otherName = t.variants ? prescriptionAt(t, other).exercise : undefined;
  const detailsId = `d-${plan.key}`;
  const log = view.record.log;
  const loggable = info.mode !== 'none' || sprint;
  const tag = target?.flags.map((f) => FLAG_TAG[f]).find(Boolean);

  const toggle = () => {
    if (readOnly) return;
    if (done || settled) return void reset(plan, today);
    setPop(Date.now());
    void check(plan, today, info.variant, target).then(() => onChecked?.(plan));
  };

  return (
    <li className="item" data-done={done || undefined} data-settled={settled || undefined} data-group={groupPos} data-open={open || undefined}>
      {pop > 0 && done && <span key={`f${pop}`} className="row-flash" aria-hidden />}
      <button type="button" className="check" role="checkbox" aria-checked={done} aria-disabled={readOnly || undefined} aria-label={`Mark ${plan.rx.exercise} done`} onClick={toggle}>
        <span key={pop} className="check-box" data-pop={pop > 0 && done ? '' : undefined}>{done || !t.label ? <Tick /> : <span className="check-code tnum">{t.label}</span>}</span>
        {pop > 0 && done && <span key={`b${pop}`} className="check-burst" aria-hidden />}
      </button>

      <div className="item-main">
        <button type="button" className="item-head" aria-expanded={open} aria-controls={detailsId} aria-label={`${plan.rx.exercise}: ${open ? 'hide' : 'show'} details and options`} onClick={() => setOpen(!open)}>
          <span className="item-text">
          <span className="item-name">
            {done && t.label && <span className="item-label tnum">{t.label} </span>}{plan.rx.exercise}
          </span>
          <span className="item-rx tnum">
            <span>{formatRx(plan, isDeload)}</span>
            {t.priority !== 1 && <span>{PRIORITY_LABEL[t.priority]}</span>}
          </span>
          {done && log ? (
            <span className="item-target tnum" data-kind="logged"><span className="item-k">Logged</span> {loggedLine(log.sets, info, sprint)}</span>
          ) : (
            target && !settled && !(done && target.status === 'find_start') && (
              <span className="item-target tnum" data-kind={target.status}>
                {target.status === 'find_start' ? (info.mode === 'load' ? 'Find your starting weight' : 'First time: set your baseline') : <><span className="item-k">Target</span> {targetLine(target, info)}</>}
                {tag && <span className="item-tag" data-flag={target.flags[0]}>{tag}</span>}
              </span>
            )
          )}
          {plan.rx.cue && !done && !settled && <span className="item-cue"><Hint />{plan.rx.cue}</span>}
          {status && (
            <span className="item-status" data-tone={status.tone}>
              {status.text}
              {lostLb ? <span className="lost"> · {lbFmt.format(lostLb)} lb lost gains</span> : null}
            </span>
          )}
          </span>
          <span className="disclose" aria-hidden><ChevronDown /></span>
        </button>

        {!readOnly && !done && !settled && loggable && (
          <div className="item-actions item-quick">
            <button type="button" className="btn btn-log" aria-label={`Log sets: ${plan.rx.exercise}`} onClick={onLog}><Plus /> Log sets</button>
          </div>
        )}

        <Collapse open={open} id={detailsId}>
          <div className="item-open">
            {target && !done && <p className="item-why">{target.why}</p>}

            {!readOnly && !done && !settled && (
              <div className="item-actions">
                <button type="button" className="btn btn-sm" aria-label={`Skip or excuse: ${plan.rx.exercise}`} onClick={() => onMenu(view)}>Skip</button>
                {target && info.mode !== 'none' && (
                  <button type="button" className="btn btn-sm" aria-expanded={editing} aria-label={`Change target: ${plan.rx.exercise}`} onClick={() => setEditing(!editing)}>Change target</button>
                )}
              </div>
            )}
            {editing && target && !done && !settled && (
              <TargetEditor
                target={target}
                info={info}
                onCancel={() => setEditing(false)}
                onSave={(load, reps) => void setTarget(plan, today, info.variant, load, reps).then(() => setEditing(false))}
              />
            )}

            {!readOnly && (done || settled) && (
              <div className="item-actions">
                {loggable && <button type="button" className="btn btn-sm" onClick={onLog}>{done ? 'Edit log' : 'Log sets'}</button>}
                <button type="button" className="btn btn-sm" onClick={() => onMenu(view)}><Options /> Undo or change</button>
              </div>
            )}

            {history.length > 0 && (
              <div className="item-history">
                <p className="mini-h">Recent</p>
                {!sprint && info.mode !== 'none' && (() => {
                  const recent = history.slice(-12);
                  const trend = sessionTrend(recent, info.mode);
                  return <Sparkline label={trend.label} unit={trend.unit} values={trend.values} labels={trend.kept.map((k) => date(recent[k]!.on))} />;
                })()}
                <ul>
                  {history.slice(-4).reverse().map((h) => (
                    <li key={h.at} className="tnum">
                      <span className="muted">{date(h.on)}{h.isDeload ? ' · deload' : ''}</span>
                      <span>{loggedLine(h.sets, info, sprint)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <dl className="item-details">
              {plan.rx.cue && (done || settled) && <><dt>Form</dt><dd>{plan.rx.cue}</dd></>}
              {pairWith && pairWith.length > 0 && <><dt>Superset</dt><dd>Alternate sets with {pairWith.join(' and ')}</dd></>}
              {t.ramp_sets && <><dt>Warm-up</dt><dd>{t.ramp_sets} lighter sets first</dd></>}
              {plan.rx.note && <><dt>Notes</dt><dd>{plan.rx.note}</dd></>}
              {t.equipment && <><dt>Equipment</dt><dd>{t.equipment}</dd></>}
              {plan.rx.rest_sec && <><dt>Rest</dt><dd className="tnum">{plan.rx.rest_sec} s</dd></>}
              {t.fallback && <><dt>Fallback</dt><dd>{t.fallback}</dd></>}
              {t.harder_variation && <><dt>Harder</dt><dd>{t.harder_variation}</dd></>}
              {otherName && otherName !== plan.rx.exercise && <><dt>{other === 'home' ? 'At home' : 'At the office'}</dt><dd>{otherName}</dd></>}
            </dl>
            {t.muscles && <BodyMap muscles={t.muscles} />}
          </div>
        </Collapse>
      </div>

    </li>
  );
}

function TargetEditor({ target, info, onSave, onCancel }: { target: Target; info: VariantInfo; onSave: (load?: number, reps?: number) => void; onCancel: () => void }) {
  const [load, setLoad] = useState(target.load);
  const [reps, setReps] = useState(target.reps?.[0]);
  const scale = info.scale;
  const showLoad = info.mode === 'load' || info.mode === 'carry' || info.mode === 'reps';
  return (
    <div className="editor">
      {showLoad && (
        <label className="field">
          <span>{info.mode === 'reps' ? 'Added lb' : 'lb'}</span>
          <Stepper label="target weight" value={load} onChange={setLoad} options={scale?.kind === 'discrete' ? scale.loads : undefined} step={scale?.kind === 'step' ? scale.step : 2.5} min={scale?.kind === 'step' && info.mode === 'load' ? scale.min : 0} max={scale?.kind === 'step' ? scale.max : undefined} placeholder="?" />
        </label>
      )}
      {info.mode !== 'timed' && info.mode !== 'carry' && (
        <label className="field">
          <span>Reps</span>
          <Stepper label="target reps" value={reps} onChange={setReps} min={1} max={60} />
        </label>
      )}
      <p className="sheet-hint">Your target sticks until you log this exercise. The next targets build from what you log.</p>
      <div className="item-actions">
        <button type="button" className="btn btn-accent" onClick={() => onSave(load, reps)}>Save target</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
