import { useEffect, useRef, useState } from 'react';
import type { LocalDate } from '../date/civil';
import type { ExcuseReason, SkipReason } from '../week/events';
import type { ItemView } from '../week/views';
import { excuse, reset, skip, substitute } from './actions';
import { Stepper } from './Stepper';

interface Props {
  view: ItemView | undefined;
  /** Pending items in the same session, for "rest of this session". */
  sessionPending: ItemView[];
  today: LocalDate;
  onClose: () => void;
}

const SKIPS: { reason: SkipReason; label: string }[] = [
  { reason: 'time', label: 'No time' },
  { reason: 'equipment', label: 'No equipment' },
  { reason: 'travel', label: 'Travel' },
  { reason: 'other', label: 'Other' },
];

/** Bottom sheet for one item: skip with a reason, excuse when sick or hurt, or undo. */
export function ItemSheet({ view, sessionPending, today, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (view && !d.open) d.showModal();
    if (!view && d.open) d.close();
  }, [view]);

  const [activity, setActivity] = useState<string>();
  const [other, setOther] = useState('');
  const [minutes, setMinutes] = useState<number | undefined>(60);
  const [effort, setEffort] = useState<number>();
  const [notes, setNotes] = useState('');
  useEffect(() => {
    setActivity(undefined);
    setOther('');
    setEffort(undefined);
    setNotes('');
  }, [view]);
  const run = (p: Promise<unknown>) => void p.then(onClose);
  const swappable = view?.plan.template.substitutable ? sessionPending.filter((v) => v.plan.template.substitutable).map((v) => v.plan) : [];
  const chosen = activity === 'other' ? other.trim() : activity;
  const pending = view && (view.timing.kind === 'due' || view.timing.kind === 'upcoming' || view.timing.kind === 'overdue');
  const restOfSession = sessionPending.map((v) => v.plan);
  const excuseBoth = (reason: ExcuseReason) => (
    <div className="sheet-row">
      <button type="button" className="sheet-btn" onClick={() => run(excuse([view!.plan], today, reason))}>This exercise</button>
      {restOfSession.length > 1 && (
        <button type="button" className="sheet-btn" onClick={() => run(excuse(restOfSession, today, reason))}>
          Rest of this session <span className="muted tnum">({restOfSession.length})</span>
        </button>
      )}
    </div>
  );

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="sheet-h">
      {view && (
        <div className="sheet-body">
          <p id="sheet-h" className="sheet-title">{view.plan.rx.exercise}</p>
          {pending ? (
            <>
              <p className="sheet-label">Skip</p>
              <div className="sheet-row">
                {SKIPS.map((s) => (
                  <button key={s.reason} type="button" className="sheet-btn" onClick={() => run(skip(view.plan, today, s.reason))}>{s.label}</button>
                ))}
              </div>
              <p className="sheet-hint">A skip still counts against the week, and its target weight is added to lost gains.</p>
              {swappable.length > 0 && (
                <>
                  <p className="sheet-label">Swap for other cardio</p>
                  <div className="sheet-row">
                    {(view.plan.template.substitutions ?? []).map((a) => (
                      <button key={a} type="button" className="sheet-btn" aria-pressed={activity === a} onClick={() => setActivity(a)}>
                        {a.charAt(0).toUpperCase() + a.slice(1)}
                      </button>
                    ))}
                  </div>
                  {activity === 'other' && <input className="text-in" aria-label="Activity" placeholder="What did you do?" value={other} onChange={(e) => setOther(e.target.value)} />}
                  {activity && (
                    <div className="swap-form">
                      <label className="field"><span>Minutes</span><Stepper label="minutes" value={minutes} onChange={setMinutes} step={5} min={5} max={600} /></label>
                      <p className="sheet-label">Effort, 1 to 10</p>
                      <div className="chips-row" role="radiogroup" aria-label="Effort">
                        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                          <button key={n} type="button" role="radio" aria-checked={effort === n} className="pick" onClick={() => setEffort(effort === n ? undefined : n)}>{n}</button>
                        ))}
                      </div>
                      <input className="text-in" aria-label="Notes" placeholder="Notes: distance, vertical…" value={notes} onChange={(e) => setNotes(e.target.value)} />
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={!chosen || !minutes}
                        onClick={() => run(substitute(swappable, today, { activity: chosen!, minutes: minutes!, effort, notes: notes.trim() || undefined }))}
                      >
                        Swap {swappable.length > 1 ? 'warm-up and sprints' : 'this'}
                      </button>
                      <p className="sheet-hint">Counts as done. Sprint progression picks up from your last real sprint session.</p>
                    </div>
                  )}
                </>
              )}
              <p className="sheet-label">I'm sick</p>
              {excuseBoth('sick')}
              <p className="sheet-label">I'm hurt</p>
              {excuseBoth('injury_or_pain')}
              <p className="sheet-hint">Sick and hurt days are excused. They don't break your streak.</p>
            </>
          ) : (
            <div className="sheet-row">
              <button type="button" className="sheet-btn" onClick={() => run(reset(view.plan, today))}>Undo, mark as not done</button>
            </div>
          )}
          <button type="button" className="sheet-close" onClick={onClose}>Close</button>
        </div>
      )}
    </dialog>
  );
}
