interface Props {
  ratio: number;
  size?: number;
  label: string;
}

/** Completion inside a laurel wreath: a bronze arc on a quiet track, the percentage in text ink. */
export function Ring({ ratio, size = 60, label }: Props) {
  const stroke = 3;
  const r = size * 0.31;
  const c = 2 * Math.PI * r;
  const pct = Math.round(ratio * 100);
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${pct}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={1} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--bronze)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-arc"
          opacity={ratio > 0 ? 1 : 0}
        />
      </svg>
      <span className="ring-text tnum" aria-hidden>{pct}<small>%</small></span>
    </div>
  );
}
