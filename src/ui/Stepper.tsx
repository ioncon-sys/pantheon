import { useEffect, useState } from 'react';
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
  /** Unit shown beside the value where the row is too narrow for column headings. */
  unit?: string;
}

const round = (v: number) => Math.round(v * 10) / 10;

/** Minus, a typed value, plus. Typed values snap to what the equipment allows. */
export function Stepper({ label, value, onChange, options, step = 1, min = 0, max = Infinity, placeholder = '', unit }: Props) {
  const [text, setText] = useState(value === undefined ? '' : String(value));
  useEffect(() => setText(value === undefined ? '' : String(value)), [value]);

  const snap = (v: number): number => {
    if (options?.length) return options.reduce((best, o) => (Math.abs(o - v) < Math.abs(best - v) ? o : best), options[0]!);
    return round(Math.min(max, Math.max(min, min + Math.round((v - min) / step) * step)));
  };
  const move = (dir: 1 | -1) => {
    if (options?.length) {
      if (value === undefined) return onChange(options[0]!);
      const i = options.findIndex((o) => o >= value);
      const at = i < 0 ? options.length - 1 : i;
      const next = options[Math.min(options.length - 1, Math.max(0, options[at] === value ? at + dir : dir > 0 ? at : at - 1))];
      return next !== undefined && onChange(next);
    }
    onChange(snap((value ?? (dir > 0 ? min - step : min)) + dir * step));
  };
  const commit = () => {
    const v = Number(text);
    if (text.trim() === '' || !Number.isFinite(v)) return setText(value === undefined ? '' : String(value));
    const s = snap(v);
    setText(String(s));
    if (s !== value) onChange(s);
  };

  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="stepper-btn" aria-label={`Less ${label}`} onClick={() => move(-1)}><Minus /></button>
      <span className="stepper-field">
      <input
        className="stepper-input tnum"
        inputMode="decimal"
        aria-label={label}
        value={text}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        onFocus={(e) => e.target.select()}
      />
      {unit && <span className="stepper-unit" aria-hidden>{unit}</span>}
      </span>
      <button type="button" className="stepper-btn" aria-label={`More ${label}`} onClick={() => move(1)}><Plus /></button>
    </div>
  );
}
