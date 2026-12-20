import { useRef, type ReactNode } from 'react';
import { Collapse } from './Collapse';
import { ChevronDown, Tick } from './Icons';
import { restClock, type Row } from './setRows';

interface Props {
  /** Id of the part that opens, for aria-controls. */
  id: string;
  index: number;
  count: number;
  noun: 'Set' | 'Run';
  row: Row;
  open: boolean;
  /** The set in one line, shown when it is folded. */
  summary: string;
  /** The rest that comes before this set, while it runs: time left as a clock, and the share still to go (1 to 0). */
  rest?: { clock: string; share: number };
  /** What is still missing before this set can be ticked ("reps", "a weight"); undefined when ready. */
  needs?: string;
  /** Seconds of rest that ticking this set starts; 0 for none. */
  restAfter: number;
  onToggle: () => void;
  onDone: () => void;
  children: ReactNode;
}

/**
 * One set in the logger: a one-line summary that opens into its steppers and a single Done button.
 * A ticked set shows its numbers locked, with one button that unticks it so they can be changed.
 */
export function SetCard({ id, index, count, noun, row, open, summary, rest, needs, restAfter, onToggle, onDone, children }: Props) {
  const name = `${noun} ${index + 1}`;
  /* Ticked while this card was on screen: only then does the tick animate, not when a saved log reopens. */
  const bornDone = useRef(row.done);
  if (!row.done) bornDone.current = false;
  return (
    <li className="set" data-open={open || undefined} data-done={row.done || undefined} data-fresh={(row.done && !bornDone.current) || undefined}>
      <button
        type="button"
        className="set-head"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${name} of ${count}${summary ? `: ${summary}` : ''}${row.done ? ', done' : ''}`}
        onClick={onToggle}
      >
        <span className="set-mark tnum" aria-hidden>{row.done ? <Tick /> : index + 1}</span>
        <span className="set-title">
          {open ? <>{name} <span className="set-of">of {count}</span></> : summary || <span className="set-of">{name}</span>}
        </span>
        {open && rest && <span className="set-rest tnum">Rest {rest.clock}</span>}
        <span className="disclose" aria-hidden><ChevronDown /></span>
        {open && rest && <span className="set-rest-line" style={{ transform: `scaleX(${rest.share})` }} aria-hidden />}
      </button>
      <Collapse open={open} id={id}>
        <div className="set-edit">
          {children}
          {row.done ? (
            <button type="button" className="btn btn-sm set-undo" aria-label={`Change ${name.toLowerCase()}: untick it to edit`} onClick={onDone}>Change this {noun.toLowerCase()}</button>
          ) : needs ? (
            <button type="button" className="btn-primary set-done" disabled>Add {needs} to finish {name.toLowerCase()}</button>
          ) : (
            <button type="button" className="btn-primary set-done" aria-label={`${name} done${restAfter > 0 ? ', start rest' : ''}`} onClick={onDone}>
              <Tick /> {name} done
              {restAfter > 0 && <span className="set-done-rest tnum">rest {restClock(restAfter)}</span>}
            </button>
          )}
        </div>
      </Collapse>
    </li>
  );
}

/** A labelled control inside an open set: the name on the left, the stepper on the right. */
export function SetField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="set-field">
      <span className="set-label">
        {label}
        {hint && <span className="set-hint">{hint}</span>}
      </span>
      {children}
    </div>
  );
}
