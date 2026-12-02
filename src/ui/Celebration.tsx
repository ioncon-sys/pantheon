import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Celebration as Kind, God } from '../config/game';
import { bolt, mulberry32, TIMELINES, type Segment } from '../game/lightning';
import { haptic } from './actions';
import { Emblem } from './Emblem';
import { GodSeal } from './GodSeal';

interface Props {
  kind: Exclude<Kind, 'none'>;
  level: number;
  god: God;
  /** False when the person turned flashing off. */
  flashes: boolean;
  onDone: () => void;
  /** Preview: draw one frame at this time (ms) and hold it. For screenshots. */
  frameAt?: number;
}

const PALETTE = {
  gold: { outer: '#d9a441', glow: '#f0c56a', core: '#fff6dc' },
  // God rank only: the only blue in the app.
  god: { outer: '#1b6bff', glow: '#3da9ff', core: '#e6fbff' },
};

const HAPTICS: Record<Props['kind'], number[]> = {
  level_up: [18],
  ascension: [30, 50, 60],
  summit: [90, 60, 140, 60, 260],
};

function drawStrike(ctx: CanvasRenderingContext2D, segs: Segment[], width: number, alpha: number, c: typeof PALETTE.gold) {
  const passes = [
    { w: width * 9, color: c.outer, a: 0.16, blur: 42 },
    { w: width * 3.2, color: c.glow, a: 0.55, blur: 20 },
    { w: width * 1.1, color: c.core, a: 1, blur: 6 },
  ];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of passes) {
    for (let depth = 0; depth <= 2; depth++) {
      const part = segs.filter((s) => s.depth === depth);
      if (!part.length) continue;
      ctx.beginPath();
      for (const s of part) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.globalAlpha = alpha * p.a * (depth ? 0.7 : 1);
      ctx.strokeStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.blur;
      ctx.lineWidth = p.w * 0.55 ** depth;
      ctx.stroke();
    }
  }
}

/** Full-screen lightning for level-ups, ascensions and the summit (SPEC 10). Tap or Escape to skip. */
export function Celebration({ kind, level, god, flashes, onDone, frameAt }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // In the top layer, so the lightning plays above an open dialog such as workout mode.
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    try {
      (layer.current as (HTMLDivElement & { showPopover?: () => void }) | null)?.showPopover?.();
    } catch {
      // Unsupported: the fixed overlay still covers the page.
    }
  }, []);
  const tl = TIMELINES[kind];
  const calm = !flashes || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = kind === 'summit' ? PALETTE.god : PALETTE.gold;

  useEffect(() => {
    if (frameAt !== undefined) return;
    haptic(HAPTICS[kind]);
    const done = setTimeout(onDone, calm ? Math.max(1600, tl.durationMs) : tl.durationMs);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    addEventListener('keydown', onKey);
    return () => {
      clearTimeout(done);
      removeEventListener('keydown', onKey);
    };
  }, [kind, calm, tl, onDone, frameAt]);

  useEffect(() => {
    if (calm) return;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = innerWidth;
    const h = innerHeight;
    el.width = w * dpr;
    el.height = h * dpr;
    ctx.scale(dpr, dpr);

    const rand = mulberry32((Date.now() & 0xffff) + level);
    const strikes = tl.strikes.map(() =>
      Array.from({ length: tl.bolts }, (_, b) => {
        // Strike down the left and right thirds so the title in the middle stays readable.
        const side = (b + Math.round(rand())) % 2 === 0 ? 0.04 + rand() * 0.26 : 0.7 + rand() * 0.26;
        const x = w * side;
        const end = Math.min(w * 0.98, Math.max(w * 0.02, x + (rand() - 0.5) * w * 0.3));
        return bolt(rand, x, -20, end, h * (0.55 + rand() * 0.45), 9);
      }),
    );

    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = frameAt ?? now - start;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      tl.strikes.forEach((s, i) => {
        const age = t - s;
        if (age < 0 || age > tl.strikeMs) return;
        // Full brightness for the first third, then one smooth fade: a single flash per strike.
        const hold = tl.strikeMs * 0.35;
        const alpha = age < hold ? 1 : ((tl.strikeMs - age) / (tl.strikeMs - hold)) ** 1.5;
        // One flash per strike, decaying smoothly (no flicker, so no extra flashes).
        ctx.globalAlpha = tl.flashAlpha * alpha;
        ctx.shadowBlur = 0;
        ctx.fillStyle = colors.glow;
        ctx.fillRect(0, 0, w, h);
        for (const segs of strikes[i]!) drawStrike(ctx, segs, 2.2 * tl.scale, alpha, colors);
      });
      if (frameAt === undefined && t < tl.durationMs) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [calm, tl, colors, level, frameAt]);

  const title =
    kind === 'level_up' ? { eyebrow: 'Level up', main: `Level ${level}`, sub: `${god.name}, ${god.epithet}` }
    : kind === 'ascension' ? { eyebrow: 'You have ascended', main: god.name, sub: `${god.epithet} · Level ${level}` }
    : { eyebrow: 'The summit', main: god.name, sub: `${god.epithet} · Level ${level}` };

  return (
    <div ref={layer} className="layer celebrate" {...({ popover: 'manual' } as Record<string, string>)} data-kind={kind} data-calm={calm || undefined} role="status" aria-live="assertive" onClick={onDone}>
      {!calm && <canvas ref={canvas} className="celebrate-canvas" aria-hidden />}
      <div className="celebrate-glow" aria-hidden />
      <div className="celebrate-card">
        {kind !== 'level_up' && (
          <span className="celebrate-emblem">
            <GodSeal tone={kind === 'summit' ? 'summit' : 'gold'} />
            <Emblem god={god.id} size={kind === 'summit' ? 76 : 68} />
          </span>
        )}
        <p className="celebrate-eyebrow">{title.eyebrow}</p>
        <p className={kind === 'level_up' ? 'celebrate-main tight' : 'celebrate-main god-name'}>{title.main}</p>
        <p className="celebrate-sub">{title.sub}</p>
      </div>
      <button type="button" className="celebrate-skip" onClick={onDone}>Skip</button>
    </div>
  );
}
