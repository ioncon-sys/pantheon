import { useEffect, useRef } from 'react';
import type { LocalDate } from '../date/civil';
import type { ExcuseReason, SkipReason } from '../week/events';
import type { ItemView } from '../week/views';
import { excuse, reset, skip } from './actions';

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

  const run = (p: Promise<unknown>) => void p.then(onClose);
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
              <p className="sheet-hint">A skip still counts against the week.</p>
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
