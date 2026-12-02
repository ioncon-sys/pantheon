import { useWidth } from './useWidth';

interface Props {
  label: string;
  unit: string;
  values: readonly number[];
  /** Point labels for hover titles, e.g. dates. */
  labels: readonly string[];
}

const fmt = new Intl.NumberFormat('en-CA');

/** A small single-series trend: 2 px line, the latest point marked, first and latest values in text. */
export function Sparkline({ label, unit, values, labels }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(260);
  if (values.length < 2) return null;
  const h = 44;
  const pad = 5;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (values.length - 1);
  const y = (v: number) => pad + (1 - (v - lo) / span) * (h - 2 * pad);
  const first = values[0]!;
  const last = values.at(-1)!;
  const change = last - first;
  const summary = `${label}: ${fmt.format(first)} to ${fmt.format(last)} ${unit} over ${values.length} sessions`;
  return (
    <figure className="spark">
      <figcaption className="spark-head tnum">
        <span>{label}, {unit}</span>
        <span className="spark-change" data-dir={change > 0 ? 'up' : change < 0 ? 'down' : 'flat'}>
          {fmt.format(first)} → <b>{fmt.format(last)}</b>
        </span>
      </figcaption>
      <div ref={ref} className="spark-plot">
        <svg width={width} height={h} role="img" aria-label={summary}>
          <polyline className="spark-line" points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
          {values.map((v, i) => (
            <circle key={i} className="spark-hit" cx={x(i)} cy={y(v)} r={8}>
              <title>{`${labels[i] ?? ''}: ${fmt.format(v)} ${unit}`}</title>
            </circle>
          ))}
          <circle className="spark-dot" cx={x(values.length - 1)} cy={y(last)} r={4} />
        </svg>
      </div>
    </figure>
  );
}
