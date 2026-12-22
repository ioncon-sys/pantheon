import { useId, useMemo, type KeyboardEvent, type PointerEvent } from 'react';
import scene from '../assets/olympus/scene.webp';
import { dateRange } from '../date/format';
import type { WeekOutcome } from '../game/xp';
import type { YearWeek } from '../program/yearMap';
import { ChevronLeft, ChevronRight } from './Icons';
import { WeekLines, type WeekFacts } from './WeekDetail';
import { WeekMark } from './WeekMark';

/** The painting's size, and the switchback path painted on it, base to temple steps. */
const W = 870;
const H = 476;
const PATH: readonly (readonly [number, number])[] = [
  [44, 432], [102, 427], [160, 422], [217, 419], [274, 416], [331, 413], [387, 410], [443, 406], [498, 403], [550, 400], [602, 397],
  [655, 394], [707, 391], [759, 386], [811, 380], [750, 370], [694, 364], [643, 357], [592, 351], [541, 345], [490, 339], [439, 333],
  [387, 326], [336, 320], [284, 313], [349, 298], [399, 292], [448, 286], [498, 280], [547, 274], [595, 268], [642, 262], [682, 253],
  [620, 241], [573, 234], [526, 226], [479, 219], [434, 211], [398, 203], [440, 193], [480, 184], [515, 176], [495, 150],
];
/** A tap further than this from every coin (in painting pixels) is a tap on the scenery, not on a week. */
const REACH = 70;

type Point = readonly [number, number];
type Step = 'done' | 'missed' | 'current' | 'open' | 'ahead';

const SEGMENTS = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i]![0], p[1] - PATH[i]![1]));
const LENGTH = SEGMENTS.reduce((a, b) => a + b, 0);
/** A coin sits at least GAP painting pixels from the one before, and FOLD from the few before that: the hairpins fold the path back on itself. */
const GAP = 32;
const FOLD = 23;

/** The point `d` pixels along the path. */
function at(d: number): Point {
  let i = 0;
  let rest = Math.min(d, LENGTH);
  while (i < SEGMENTS.length - 1 && rest > SEGMENTS[i]!) rest -= SEGMENTS[i++]!;
  const [x0, y0] = PATH[i]!;
  const [x1, y1] = PATH[i + 1]!;
  const t = Math.min(1, rest / SEGMENTS[i]!);
  return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
}

/** `n` points from the base to the temple steps, one coin for each week: evenly spread, and pushed on where a hairpin would stack two. */
function pointsAlong(n: number): Point[] {
  const clear = (d: number, before: number[]) =>
    before.slice(-6).every((b, i, near) => Math.hypot(at(d)[0] - at(b)[0], at(d)[1] - at(b)[1]) >= (i === near.length - 1 ? GAP : FOLD));
  const lay = (stride: number) => {
    const ds = [0];
    for (let k = 1; k < n; k++) {
      let d = ds[k - 1]! + stride;
      while (d < LENGTH && !clear(d, ds)) d += 2;
      ds.push(d);
    }
    return ds;
  };
  let lo = 0;
  let hi = LENGTH / Math.max(1, n - 1);
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (lay(mid).at(-1)! > LENGTH) hi = mid;
    else lo = mid;
  }
  const ds = lay(lo);
  // The search can stop a little short of the top: stretch the last coin onto the temple steps.
  return ds.map((d) => at((d * LENGTH) / Math.max(1, ds.at(-1)!)));
}

const stepOf = (week: number, current: number, o: WeekOutcome | undefined): Step =>
  week === current ? 'current' : o === 'complete' || o === 'paused' ? 'done' : o === 'broken' ? 'missed' : week < current ? 'open' : 'ahead';
/** The opening sentence for a week that is not the current one. */
const LEAD: Record<Step, string | undefined> = { done: 'Complete.', missed: 'Missed.', open: 'Not finished.', ahead: 'Still ahead.', current: undefined };
const SAY: Record<Step, string> = { done: 'complete', missed: 'missed', open: 'not finished', ahead: 'still ahead', current: 'this week' };

/** The week whose coin is nearest a point on the painting, if any is within reach. */
function nearest(pts: Point[], x: number, y: number): number | undefined {
  let best = 0;
  let dist = Infinity;
  pts.forEach(([px, py], i) => {
    const d = Math.hypot(px - x, py - y);
    if (d < dist) [best, dist] = [i, d];
  });
  return dist <= REACH ? best + 1 : undefined;
}

interface Props {
  weeks: YearWeek[];
  facts: WeekFacts;
  outcomes: ReadonlyMap<number, WeekOutcome>;
  /** The week whose plan shows under the picture; shared with the weeks-by-month grid. */
  selected: number;
  onSelect: (week: number) => void;
}

/** The year as a climb: a coin for each week on the path up Olympus. Tap a coin, or step through, to see that week. */
export function Olympus({ weeks, facts, outcomes, selected, onSelect }: Props) {
  const titleId = useId();
  const total = weeks.length;
  const current = Math.min(total, Math.max(1, facts.currentWeek));
  const pts = useMemo(() => pointsAlong(total), [total]);
  const done = [...outcomes.values()].filter((o) => o === 'complete' || o === 'paused').length;
  const missed = [...outcomes.values()].filter((o) => o === 'broken').length;
  const here = pts[current - 1]!;
  const sel = weeks.find((w) => w.number === selected) ?? weeks[current - 1]!;
  const picked = pts[sel.number - 1]!;
  const step = (w: number) => stepOf(w, current, outcomes.get(w));
  const go = (w: number) => onSelect(Math.min(total, Math.max(1, w)));

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const w = nearest(pts, ((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H);
    if (w) onSelect(w);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowRight: sel.number + 1, ArrowUp: sel.number + 1, ArrowLeft: sel.number - 1, ArrowDown: sel.number - 1, Home: 1, End: total }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };

  return (
    <section className="olympus" aria-labelledby={titleId}>
      <header className="oly-head">
        <h2 id={titleId} className="oly-title">Ascent to Olympus</h2>
        <p className="oly-sub">Every climb brings you closer to the gods.</p>
      </header>

      <div
        className="oly-scene"
        role="slider"
        tabIndex={0}
        aria-label="Week on the climb"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={sel.number}
        aria-valuetext={`Week ${sel.number}, ${dateRange(sel.start, sel.end)}, ${SAY[step(sel.number)]}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e); }}
        onKeyDown={onKey}
      >
        <img src={scene} alt="" width={W} height={H} decoding="async" draggable={false} />
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
          <defs>
            <linearGradient id="oly-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe2" /><stop offset="0.55" stopColor="#f6d778" /><stop offset="1" stopColor="#d99a2b" /></linearGradient>
            <linearGradient id="oly-dim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ecd08a" /><stop offset="1" stopColor="#b48a3c" /></linearGradient>
            <linearGradient id="oly-pin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3d488" /><stop offset="0.5" stopColor="#c08f3a" /><stop offset="1" stopColor="#8a5f1f" /></linearGradient>
          </defs>
          <polyline className="oly-climbed" points={pts.slice(0, current).map((p) => p.join(',')).join(' ')} />
          {pts.map(([x, y], i) => (
            <g key={i} className="oly-coin" data-state={step(i + 1)} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <ellipse className="oly-coin-edge" cy="2.4" rx="11.5" ry="7.2" />
              <ellipse className="oly-coin-top" rx="11.5" ry="7.2" />
            </g>
          ))}
          <g transform={`translate(${picked[0].toFixed(1)} ${picked[1].toFixed(1)})`}>
            <ellipse className="oly-picked" rx="19" ry="13" />
          </g>
          {/* Where Casey stands: a ring of light on the path and a pin above it */}
          <g className="oly-here" transform={`translate(${here[0].toFixed(1)} ${here[1].toFixed(1)})`}>
            <ellipse className="oly-here-ring" rx="34" ry="24" />
            <path className="oly-pin" d="M0 -9C-9 -27 -25 -38 -25 -58A25 25 0 1 1 25 -58C25 -38 9 -27 0 -9Z" />
            <circle className="oly-pin-face" cy="-58" r="18.5" />
            <g className="oly-runner">
              <circle cx="3.5" cy="-69" r="3.6" />
              <path d="M1.5 -64.5l-3.5 8.5 5.5 4.5-2 7.5 M-2 -56l-4.5 5-5.5.5 M-7.5 -60.5l5.5-3 5.5 1.5 4 4" />
            </g>
          </g>
        </svg>
      </div>

      <ul className="oly-key" aria-label="Key">
        <li><i data-state="done" aria-hidden />Complete <b className="tnum">{done}</b></li>
        <li><WeekMark outcome="broken" />Missed <b className="tnum">{missed}</b></li>
        <li><i data-state="current" aria-hidden />Week <b className="tnum">{current}</b></li>
      </ul>

      <div className="oly-detail">
        <button type="button" className="icon-btn" aria-label="Previous week" disabled={sel.number <= 1} onClick={() => go(sel.number - 1)}><ChevronLeft /></button>
        <div className="oly-detail-text" aria-live="polite">
          <p className="ym-detail-h">
            <span className="tight">Week {sel.number}</span>
            <span className="muted tnum">{dateRange(sel.start, sel.end)}</span>
          </p>
          <WeekLines week={sel} facts={facts} lead={LEAD[step(sel.number)]} />
        </div>
        <button type="button" className="icon-btn" aria-label="Next week" disabled={sel.number >= total} onClick={() => go(sel.number + 1)}><ChevronRight /></button>
      </div>
    </section>
  );
}
