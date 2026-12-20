import { useEffect, useRef, useState } from 'react';
import { haptic } from './actions';
import { Minus, Plus } from './Icons';

interface Props {
  label: string;
  value: number | undefined;
  onChange: (v: number) => void;
  /** A fixed list of allowed values (home dumbbells). Otherwise min/step/max. */
  options?: readonly number[];
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  /** Where the first tap lands when the box is empty (the set before, last time, the bottom of the rep range). */
  seed?: number;
  /** Shown but not changeable: a set that is already ticked. */
  locked?: boolean;
}

const round = (v: number) => Math.round(v * 10) / 10;

/** Holding a button repeats the step: after a pause, then faster. */
const HOLD_START_MS = 420;
const HOLD_REPEAT_MS = 110;
const HOLD_FAST_MS = 55;
const HOLD_FAST_AFTER = 8;

/** Press and hold: calls `step` again and again until the finger lifts. `held` tells the click that follows to do nothing. */
function useHold(step: () => void) {
  const latest = useRef(step);
  latest.current = step;
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  const start = () => {
    stop();
    held.current = false;
    let count = 0;
    const tick = () => {
      held.current = true;
      latest.current();
      count += 1;
      timer.current = setTimeout(tick, count > HOLD_FAST_AFTER ? HOLD_FAST_MS : HOLD_REPEAT_MS);
    };
    timer.current = setTimeout(tick, HOLD_START_MS);
  };
  useEffect(() => stop, []);
  const click = () => {
    if (!held.current) latest.current();
    held.current = false;
  };
  return { onPointerDown: start, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onClick: click };
}

/** Minus, a typed value, plus. Typed values snap to what the equipment allows. */
export function Stepper({ label, value, onChange, options, step = 1, min = 0, max = Infinity, placeholder = '', seed, locked }: Props) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  useEffect(() => setText(value === undefined ? '' : String(value)), [value]);
  const input = useRef<HTMLInputElement>(null);

  const snap = (v: number): number => {
    if (options?.length) return options.reduce((best, o) => (Math.abs(o - v) < Math.abs(best - v) ? o : best), options[0]!);
    return round(Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step)));
  };
  const next = (dir: 1 | -1): number | undefined => {
    if (value === undefined && seed !== undefined) return snap(seed);
    if (options?.length) {
      if (value === undefined) return options[0]!;
      const i = options.findIndex((o) => o >= value);
      const at = i < 0 ? options.length - 1 : i;
      return options[Math.min(options.length - 1, Math.max(0, options[at] === value ? at + dir : dir > 0 ? at : at - 1))];
    }
    return snap((value ?? (dir > 0 ? min - step : min)) + dir * step);
  };
  /** The number rolls in from the side it moved to: up for more, down for less. */
  const roll = (dir: 1 | -1) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    input.current?.animate?.([{ transform: `translateY(${dir * 8}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  };
  const move = (dir: 1 | -1) => {
    const v = next(dir);
    if (v === undefined || v === value) return;
    haptic(6);
    roll(dir);
    onChange(v);
  };
  const commit = () => {
    const v = Number(text);
    if (text.trim() === '' || !Number.isFinite(v)) return setText(value === undefined ? '' : String(value));
    const s = snap(v);
    setText(String(s));
    if (s !== value) onChange(s);
  };
  const less = useHold(() => move(-1));
  const more = useHold(() => move(1));

  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="stepper-btn" aria-label={`Less ${label}`} disabled={locked} {...less}><Minus /></button>
      <input
        ref={input}
        className="stepper-input tnum"
        inputMode="decimal"
        enterKeyHint="done"
        aria-label={label}
        value={text}
        placeholder={placeholder}
        readOnly={locked}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        onFocus={(e) => !locked && e.target.select()}
      />
      <button type="button" className="stepper-btn" aria-label={`More ${label}`} disabled={locked} {...more}><Plus /></button>
    </div>
  );
}
