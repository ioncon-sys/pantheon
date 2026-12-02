import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronDown, Table } from '../Icons';
import { compactNum, niceTicks, useWidth } from './useWidth';

export interface Column {
  key: string;
  label: string;
  value: number;
  valueText: string;
  /** Shorter label for the x-axis. */
  tick?: string;
}

interface Props {
  title: string;
  data: Column[];
  /** Fixed axis maximum (e.g. 1 for percentages). */
  max?: number;
  tickFormat?: (n: number) => string;
  tableHead: [string, string];
}

const H = 150;
const AXIS_X = 20;
const AXIS_Y = 40;

/** Single-series columns (dataviz: one hue, thin marks, hairline grid, hover and keyboard tooltip, table twin). */
export function ColumnChart({ title, data, max, tickFormat = compactNum, tableHead }: Props) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number>();
  const plotW = Math.max(40, width - AXIS_Y);
  const ticks = niceTicks(max ?? Math.max(0, ...data.map((d) => d.value)));
  const top = ticks.at(-1)!;
  const band = plotW / Math.max(1, data.length);
  const barW = Math.max(2, Math.min(24, band - 2));
  const y = (v: number) => H - (v / top) * H;
  const last = data.length - 1;
  const step = Math.max(1, Math.ceil(data.length / 5));

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - AXIS_Y) / band);
    setActive(i >= 0 && i < data.length ? i : undefined);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setActive(Math.min(last, (active ?? -1) + 1));
    if (e.key === 'ArrowLeft') setActive(Math.max(0, (active ?? data.length) - 1));
  };
  const a = active !== undefined ? data[active] : undefined;

  return (
    <figure className="chart" ref={box}>
      <figcaption className="chart-title">{title}</figcaption>
      <div className="chart-plot">
        <svg
          width={width}
          height={H + AXIS_X + 8}
          role="img"
          aria-label={`${title}. ${data.length} values. Use left and right arrows to read each one.`}
          tabIndex={0}
          onPointerMove={pick}
          onPointerLeave={() => setActive(undefined)}
          onKeyDown={key}
          onBlur={() => setActive(undefined)}
        >
          <g transform="translate(0 8)">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={AXIS_Y} x2={width} y1={y(t)} y2={y(t)} className="grid" />
                <text x={AXIS_Y - 6} y={y(t)} dy="0.32em" textAnchor="end" className="tick">{tickFormat(t)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const h = Math.max(0, H - y(d.value));
              const x = AXIS_Y + i * band + (band - barW) / 2;
              const r = Math.min(4, barW / 2, h);
              return (
                <path
                  key={d.key}
                  className="col"
                  data-active={active === i || undefined}
                  d={h <= 0 ? '' : `M${x},${H} V${H - h + r} Q${x},${H - h} ${x + r},${H - h} H${x + barW - r} Q${x + barW},${H - h} ${x + barW},${H - h + r} V${H} Z`}
                />
              );
            })}
            {data.map((d, i) =>
              i % step === 0 || i === last ? (
                <text key={d.key} x={AXIS_Y + i * band + band / 2} y={H + 16} textAnchor="middle" className="tick">{d.tick ?? d.label}</text>
              ) : null,
            )}
            {data[last] && data[last].value > 0 && active === undefined && (
              // Sit above the taller of the last two columns, so the label never covers a bar.
              <text x={AXIS_Y + last * band + band / 2} y={Math.min(y(data[last].value), y(data[last - 1]?.value ?? 0)) - 6} textAnchor="end" className="cap">{data[last].valueText}</text>
            )}
          </g>
        </svg>
        {a && (
          <div className="tip" style={{ left: Math.min(width - 120, Math.max(0, AXIS_Y + (active ?? 0) * band - 40)) }} role="status">
            <strong className="tnum">{a.valueText}</strong>
            <span>{a.label}</span>
          </div>
        )}
      </div>
      <details className="chart-table">
        <summary className="fold-btn fold-sm"><Table /> <span>Show as a table</span><ChevronDown /></summary>
        <table>
          <thead><tr><th scope="col">{tableHead[0]}</th><th scope="col">{tableHead[1]}</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.key}><td>{d.label}</td><td className="tnum">{d.valueText}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
