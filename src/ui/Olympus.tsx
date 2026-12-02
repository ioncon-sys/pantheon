import type { WeekOutcome } from '../game/xp';

/** The switchback path up the mountain, base to summit, on a 340 x 170 grid. */
const PATH: readonly (readonly [number, number])[] = [
  [40, 156], [296, 142], [90, 118], [250, 97], [136, 77], [214, 58], [160, 40], [170, 24],
];
const MOUNTAIN = '-30,200 -30,172 30,140 50,146 96,96 112,102 150,40 170,12 188,36 204,32 248,90 262,84 318,140 370,172 370,200';
const SNOW = '150,40 170,12 188,36 204,32 210,40 196,44 184,52 172,40 160,54';

function pointsAlong(n: number): [number, number][] {
  const seg = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i]![0], p[1] - PATH[i]![1]));
  const total = seg.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, k) => {
    let d = (total * k) / Math.max(1, n - 1);
    let i = 0;
    while (i < seg.length - 1 && d > seg[i]!) d -= seg[i++]!;
    const [x0, y0] = PATH[i]!;
    const [x1, y1] = PATH[i + 1]!;
    const t = Math.min(1, d / seg[i]!);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  });
}

interface Props {
  total: number;
  current: number;
  outcomes: ReadonlyMap<number, WeekOutcome>;
}

/** The year as a climb: one step per week on a switchback path up Olympus, with a temple at the summit. */
export function Olympus({ total, current, outcomes }: Props) {
  const pts = pointsAlong(total);
  const done = [...outcomes.values()].filter((o) => o === 'complete' || o === 'paused').length;
  const missed = [...outcomes.values()].filter((o) => o === 'broken').length;
  const here = pts[Math.min(total, Math.max(1, current)) - 1]!;
  const climbed = pts.slice(0, Math.max(1, current));
  return (
    <figure className="olympus">
      <svg viewBox="0 0 340 170" role="img" aria-label={`Week ${current} of ${total} on the climb: ${done} weeks complete, ${missed} missed.`}>
        <defs>
          <linearGradient id="oly-rock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--surface-2)" />
            <stop offset="1" stopColor="var(--bg)" />
          </linearGradient>
        </defs>
        {[[30, 22], [62, 40], [292, 28], [318, 52], [250, 14], [96, 16]].map(([x, y]) => <circle key={x} className="oly-star" cx={x} cy={y} r="0.9" />)}
        <polygon className="oly-rock" points={MOUNTAIN} fill="url(#oly-rock)" />
        <polygon className="oly-snow" points={SNOW} />
        <polyline className="oly-trail" points={PATH.map((p) => p.join(',')).join(' ')} />
        <polyline className="oly-climbed" points={climbed.map((p) => p.join(',')).join(' ')} />
        {/* The temple at the summit */}
        <g className="oly-temple" transform="translate(170 9)">
          <path d="M-9 0 0 -5.5 9 0z M-8 1h16 M-6.5 2v6 M-2.2 2v6 M2.2 2v6 M6.5 2v6 M-9 9h18" />
        </g>
        {pts.map(([x, y], i) => {
          const w = i + 1;
          const o = outcomes.get(w);
          const state = w === current ? 'current' : o === 'complete' || o === 'paused' ? 'done' : o === 'broken' ? 'missed' : w < current ? 'open' : 'ahead';
          return <circle key={w} className="oly-step" data-state={state} cx={x} cy={y} r={state === 'ahead' ? 1.6 : 2.6} />;
        })}
        <circle className="oly-here-ring" cx={here[0]} cy={here[1]} r="6.5" />
        <circle className="oly-here" cx={here[0]} cy={here[1]} r="3.4" />
      </svg>
      <figcaption className="oly-key">
        <span><i data-state="done" />Complete <b className="tnum">{done}</b></span>
        <span><i data-state="missed" />Missed <b className="tnum">{missed}</b></span>
        <span><i data-state="current" />Week {current}</span>
      </figcaption>
    </figure>
  );
}
