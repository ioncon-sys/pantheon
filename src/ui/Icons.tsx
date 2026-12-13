import type { ReactNode } from 'react';

/**
 * Struck-metal icons on a 24 x 24 grid: a 1.75 px line, a soft fill for body, and an embossed
 * edge from CSS (`.ico` in dusk.css). Colour comes from currentColor; gold places swap the line
 * for the gold gradient in <MetalDefs />.
 */
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
const I = ({ s = 20, children }: { s?: number; children: ReactNode }) => <svg className="ico" width={s} height={s} {...base}>{children}</svg>;
/** The soft body under the line. */
const body = (o = 0.24) => ({ fill: 'currentColor', fillOpacity: o, stroke: 'none' }) as const;

/** Gradients shared by every icon, emblem, medal and seal. Mounted once at the top of the app. */
export function MetalDefs() {
  const gold = [['0', '#fff3c9'], ['0.32', '#f3cb6b'], ['0.68', '#c98c2a'], ['1', '#8a5a14']] as const;
  const stops = (list: readonly (readonly [string, string])[]) => list.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />);
  return (
    <svg className="metal-defs" width="0" height="0" aria-hidden focusable="false">
      <defs>
        {/* Lines: lit from above, in each icon grid's own units */}
        <linearGradient id="pm-gold" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="30">{stops(gold)}</linearGradient>
        <linearGradient id="pm-gold-24" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22">{stops(gold)}</linearGradient>
        <linearGradient id="pm-blue" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="30">{stops([['0', '#f1fbff'], ['0.4', '#a9e4ff'], ['1', '#2f86e6']])}</linearGradient>
        <linearGradient id="pm-dim" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="30">{stops([['0', '#e9dcc4'], ['1', '#8d7a5f']])}</linearGradient>
        <linearGradient id="pm-teal" x1="0" y1="0" x2="1" y2="1">{stops([['0', '#9ff5e6'], ['0.5', '#3cc9b7'], ['1', '#1c8a7d']])}</linearGradient>
        <linearGradient id="pm-teal-v" x1="0" y1="0" x2="0" y2="1">{stops([['0', '#7fe9d9'], ['0.25', '#3cc9b7'], ['1', '#1f8f82']])}</linearGradient>
        {/* Faces: a coin lit from the upper left */}
        <radialGradient id="pm-face-gold" cx="0.34" cy="0.26" r="0.95">{stops([['0', '#7a5522'], ['0.55', '#3f2a12'], ['1', '#1d1308']])}</radialGradient>
        <radialGradient id="pm-face-dark" cx="0.34" cy="0.26" r="0.95">{stops([['0', '#4a3824'], ['0.6', '#261a0f'], ['1', '#150e07']])}</radialGradient>
        <radialGradient id="pm-face-blue" cx="0.34" cy="0.26" r="0.95">{stops([['0', '#1f4f86'], ['0.6', '#10233f'], ['1', '#090f1c']])}</radialGradient>
        <linearGradient id="pm-rim-gold" x1="0.15" y1="0" x2="0.85" y2="1">{stops([['0', '#fff0bd'], ['0.3', '#e8b54f'], ['0.62', '#9a6a1c'], ['1', '#e0aa45']])}</linearGradient>
        <linearGradient id="pm-rim-dark" x1="0.15" y1="0" x2="0.85" y2="1">{stops([['0', '#a8957a'], ['0.4', '#5d4a33'], ['1', '#7d6a50']])}</linearGradient>
        <linearGradient id="pm-rim-blue" x1="0.15" y1="0" x2="0.85" y2="1">{stops([['0', '#e6f8ff'], ['0.35', '#5fbcff'], ['0.7', '#1b5fd0'], ['1', '#7fd0ff']])}</linearGradient>
        {/* Armour plates on the body figures */}
        <linearGradient id="pm-plate" x1="0" y1="0" x2="0" y2="1">{stops([['0', '#4b3924'], ['1', '#2a1e12']])}</linearGradient>
        <linearGradient id="pm-plate-gold" x1="0" y1="0" x2="0" y2="1">{stops([['0', '#ffe9a8'], ['0.45', '#e4b352'], ['1', '#a8741f']])}</linearGradient>
        <linearGradient id="pm-plate-also" x1="0" y1="0" x2="0" y2="1">{stops([['0', '#a98443'], ['1', '#6b4e22']])}</linearGradient>
      </defs>
    </svg>
  );
}

export const ChevronLeft = () => <I><path d="M15 5l-7 7 7 7" /></I>;
export const ChevronRight = () => <I><path d="M9 5l7 7-7 7" /></I>;
export const ChevronDown = () => <I><path d="M5 9l7 7 7-7" /></I>;
export const Tick = () => <I><path className="tick-path" d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.5} /></I>;
const FLAME = 'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3 1.8-5 3.6-6.9.4 1.6 1.2 2.8 2.4 3.4C11 8 12.4 5.4 14.6 3c.3 3 1.6 4.6 2.8 6.2 1 1.4 1.6 3 1.6 4.9 0 4-3 6.9-7 6.9z';
export const Flame = () => <I s={18}><path d={FLAME} {...body(0.3)} /><path d={FLAME} /><path d="M12 21c-1.7 0-2.8-1.2-2.8-2.8 0-1.6 1.3-2.4 2-4 1.8 1.2 3.6 2.4 3.6 4 0 1.6-1.1 2.8-2.8 2.8z" {...body(0.55)} /></I>;
/** A scroll: the weekly review. */
export const Scroll = () => <I s={18}><path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 0 3-3V6a2 2 0 0 0-2-2z" {...body()} /><path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11v1a3 3 0 0 0 3 3 M7 4a2 2 0 0 0-2 2v10 M10 8h5 M10 12h5" /></I>;
/** A cross on a shield: time off when sick or hurt. */
const SHIELD = 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z';
export const Shield = () => <I s={18}><path d={SHIELD} {...body()} /><path d={`${SHIELD} M12 9v6 M9 12h6`} /></I>;

/** Tab bar icons: drawn larger, with more body. */
export const Calendar = () => (
  <I s={26}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" {...body(0.2)} />
    <path d="M3.5 10V8a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2z" {...body(0.42)} />
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17 M8 2.8v4 M16 2.8v4" />
    <path d="M8 14.2h.01 M12 14.2h.01 M16 14.2h.01 M8 17.4h.01 M12 17.4h.01" strokeWidth={2.1} />
  </I>
);
/** Mountain with a summit flag: the ascent. */
export const Summit = () => (
  <I s={26}>
    <path d="M2.5 20.5 9.2 9.6l4 6 2-3 6.3 7.9z" {...body(0.24)} />
    <path d="M9.2 9.6 6.9 13.3l2.2-1 1.7 1.5.9-1.8z" {...body(0.6)} />
    <path d="M2.5 20.5 9.2 9.6l4 6 2-3 6.3 7.9z" />
    <path d="M13.5 5.4 17.6 3.8 13.5 2.2z" {...body(0.6)} />
    <path d="M13.5 7.2v-5l4.1 1.6-4.1 1.6" />
  </I>
);
export const Grid = () => (
  <I s={26}>
    <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2" {...body(0.5)} />
    <rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2" {...body(0.2)} />
    <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2" {...body(0.2)} />
    <rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2" {...body(0.2)} />
    <rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2" /><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2" />
    <rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2" /><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2" />
  </I>
);
const TEETH = Array.from({ length: 8 }, (_, k) => {
  const a = (Math.PI / 4) * k;
  const p = (r: number) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(7.2)}L${p(9.6)}`;
}).join(' ');
export const Gear = () => (
  <I s={26}>
    <path d="M12 5.3a6.7 6.7 0 1 0 0 13.4 6.7 6.7 0 0 0 0-13.4zm0 3.9a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z" fillRule="evenodd" {...body(0.3)} />
    <path d={TEETH} strokeWidth={3} />
    <circle cx="12" cy="12" r="6.7" /><circle cx="12" cy="12" r="2.8" />
  </I>
);

export const Lock = () => <I s={18}><path d="M6 11h12v9H6z" {...body(0.35)} /><path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></I>;
export const Plus = () => <I s={18}><path d="M12 5v14 M5 12h14" /></I>;
export const Minus = () => <I s={18}><path d="M5 12h14" /></I>;
export const Table = () => <I s={16}><path d="M4 5h16v5H4z" {...body(0.3)} /><path d="M4 5h16v14H4z M4 10h16 M4 15h16 M10 5v14" /></I>;
export const Back = () => <I s={18}><path d="M10 6l-6 6 6 6 M4 12h16" /></I>;
export const Options = () => <I s={18}><path d="M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 5v4 M8 15v4" /></I>;
export const Play = () => <I s={18}><path d="M7 4.5v15l12-7.5L7 4.5z" fill="currentColor" /></I>;
export const House = () => <I s={18}><path d="M6 9.5 12 4l6 5.5V20H6z" {...body()} /><path d="M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-6h4v6" /></I>;
export const Office = () => <I s={18}><path d="M5 20V4h10v5h4v11z" {...body()} /><path d="M5 20V4h10v16 M15 9h4v11 M3 20h18 M8 7.5h1.5 M10.5 7.5H12 M8 11h1.5 M10.5 11H12 M8 14.5h1.5 M10.5 14.5H12" /></I>;
export const Sun = () => <I s={18}><circle cx="12" cy="12" r="4" {...body(0.45)} /><path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M12 2.5v2.5 M12 19v2.5 M2.5 12H5 M19 12h2.5 M5.3 5.3l1.8 1.8 M16.9 16.9l1.8 1.8 M5.3 18.7l1.8-1.8 M16.9 7.1l1.8-1.8" /></I>;
const MOON = 'M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z';
export const Moon = () => <I s={18}><path d={MOON} {...body(0.4)} /><path d={MOON} /></I>;
export const Path = () => <I s={18}><path d="M8 21c0-4 8-5 8-9s-6-4-6-7 M14.5 3.5h.01 M7 7.5h.01" /></I>;
