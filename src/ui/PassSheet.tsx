import { useEffect, useRef, useState } from 'react';
import { addDays, isLocalDate, type LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import type { Seed } from '../seed/schema';
import type { ExcuseReason, WeekState } from '../week/events';
import { pendingThrough } from '../week/pass';
import { excuse } from './actions';

interface Props {
  open: boolean;
  seed: Seed;
  calendar: ProgramCalendar;
  state: WeekState;
  today: LocalDate;
  excusedSoFar: number;
  onClose: () => void;
}

/** SPEC 4: one tap for "I'm sick" or "I'm hurt", for the rest of today or a date range. */
export function PassSheet({ open, seed, calendar, state, today, excusedSoFar, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ExcuseReason>('sick');
  const [scope, setScope] = useState<'today' | 'range'>('today');
  const [until, setUntil] = useState<string>(addDays(today, 3));

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const end = scope === 'today' ? today : isLocalDate(until) && until >= today ? until : today;
  const items = open ? pendingThrough(seed, calendar, state, today, end) : [];

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} aria-labelledby="pass-h">
      {open && (
        <div className="sheet-body">
          <p id="pass-h" className="sheet-title">Time off</p>
          <p className="sheet-hint">Excused items don't count against the week or your streak. Loads pick up where you left off.</p>
          <div className="sheet-row" role="radiogroup" aria-label="Reason">
            <button type="button" role="radio" aria-checked={reason === 'sick'} className="sheet-btn" onClick={() => setReason('sick')}>I'm sick</button>
            <button type="button" role="radio" aria-checked={reason === 'injury_or_pain'} className="sheet-btn" onClick={() => setReason('injury_or_pain')}>I'm hurt</button>
          </div>
          <p className="sheet-label">For</p>
          <div className="sheet-row" role="radiogroup" aria-label="How long">
            <button type="button" role="radio" aria-checked={scope === 'today'} className="sheet-btn" onClick={() => setScope('today')}>The rest of today</button>
            <button type="button" role="radio" aria-checked={scope === 'range'} className="sheet-btn" onClick={() => setScope('range')}>Until a date</button>
          </div>
          {scope === 'range' && (
            <label className="field-wide">
              <span className="sheet-label">Through</span>
              <input className="text-in" type="date" min={today} max={calendar.review} value={until} onChange={(e) => setUntil(e.target.value)} />
            </label>
          )}
          <p className="sheet-hint tnum">
            {items.length ? `${items.length} open ${items.length === 1 ? 'item' : 'items'} will be excused.` : 'Nothing open in that time.'}
            {excusedSoFar > 0 && ` ${excusedSoFar} excused ${excusedSoFar === 1 ? 'day' : 'days'} so far this year.`}
          </p>
          {reason === 'injury_or_pain' && <p className="sheet-hint">If pain spreads down a leg, causes numbness, or isn't improving, see a physiotherapist or doctor.</p>}
          <div className="logger-actions">
            <button type="button" className="sheet-close" onClick={onClose}>Cancel</button>
            <button type="button" className="btn-primary" disabled={!items.length} onClick={() => void excuse(items, today, reason).then(onClose)}>{items.length ? `Excuse ${items.length} ${items.length === 1 ? 'item' : 'items'}` : 'Nothing to excuse'}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
