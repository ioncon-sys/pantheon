import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronDown, Table } from '../Icons';
import { compactNum, niceTicks, tightTicks, useWidth } from './useWidth';

export interface Series {
  name: string;
  /** CSS class carrying the series colour (chart-1, chart-2). */
  tone: 'chart-1' | 'chart-2';
  values: number[];
}

interface Props {
  title: string;
  /** One label per x position, oldest first. */
  labels: string[];
  series: Series[];
  unit: string;
  /** Start the axis at zero (default). A trend like body weight reads better on a tight range. */
  zeroBase?: boolean;
}

const H = 150;
const AXIS_X = 20;
const AXIS_Y = 40;
const PAD_R = 10;

/** One axis, one to two series (never dual-axis). Crosshair snaps to the nearest session; legend for two series. */
export function LineChart({ title, labels, series, unit, zeroBase = true }: Props) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number>();
  const n = labels.length;
  const plotW = Math.max(40, width - AXIS_Y - PAD_R);
  const all = series.flatMap((s) => s.values);
  const ticks = zeroBase ? niceTicks(Math.max(0, ...all)) : tightTicks(Math.min(...all), Math.max(...all));
  const lo = ticks[0]!;
  const top = ticks.at(-1)!;
  const x = (i: number) => AXIS_Y + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => H - ((v - lo) / (top - lo || 1)) * H;

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = n <= 1 ? 0 : Math.round(((e.clientX - r.left - AXIS_Y) / plotW) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setActive(Math.min(n - 1, (active ?? -1) + 1));
    if (e.key === 'ArrowLeft') setActive(Math.max(0, (active ?? n) - 1));
  };

  return (
    <figure className="chart" ref={box}>
      <figcaption className="chart-title">{title}</figcaption>
      {series.length > 1 && (
        <ul className="legend">
          {series.map((s) => <li key={s.name}><span className={`key-line ${s.tone}`} aria-hidden />{s.name}</li>)}
        </ul>
      )}
      <div className="chart-plot">
        <svg width={width} height={H + AXIS_X + 8} role="img" tabIndex={0} aria-label={`${title}. ${n} sessions. Use left and right arrows to read each one.`} onPointerMove={pick} onPointerLeave={() => setActive(undefined)} onKeyDown={key} onBlur={() => setActive(undefined)}>
          <g transform="translate(0 8)">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={AXIS_Y} x2={width - PAD_R} y1={y(t)} y2={y(t)} className="grid" />
                <text x={AXIS_Y - 6} y={y(t)} dy="0.32em" textAnchor="end" className="tick">{compactNum(t)}</text>
              </g>
            ))}
            {active !== undefined && <line x1={x(active)} x2={x(active)} y1={0} y2={H} className="crosshair" />}
            {series.map((s) => (
              <g key={s.name} className={s.tone}>
                {n > 1 && <polyline className="line" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />}
                <circle className="dot" cx={x(active ?? n - 1)} cy={y(s.values[active ?? n - 1] ?? 0)} r={4} />
              </g>
            ))}
            {n > 0 && <text x={AXIS_Y} y={H + 16} className="tick">{labels[0]}</text>}
            {n > 1 && <text x={width - PAD_R} y={H + 16} textAnchor="end" className="tick">{labels[n - 1]}</text>}
          </g>
        </svg>
        {active !== undefined && (
          <div className="tip" style={{ left: Math.min(width - 150, Math.max(0, x(active) - 60)) }} role="status">
            {series.map((s) => (
              <span key={s.name} className="tip-row"><span className={`key-line ${s.tone}`} aria-hidden /><strong className="tnum">{Math.round(s.values[active] ?? 0)} {unit}</strong> {s.name}</span>
            ))}
            <span>{labels[active]}</span>
          </div>
        )}
      </div>
      <details className="chart-table">
        <summary className="fold-btn fold-sm"><Table /> <span>Show as a table</span><ChevronDown /></summary>
        <table>
          <thead><tr><th scope="col">Session</th>{series.map((s) => <th key={s.name} scope="col">{s.name}</th>)}</tr></thead>
          <tbody>{labels.map((l, i) => <tr key={`${l}-${i}`}><td>{l}</td>{series.map((s) => <td key={s.name} className="tnum">{Math.round(s.values[i] ?? 0)} {unit}</td>)}</tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
