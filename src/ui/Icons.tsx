/** Small stroke icons. 24 x 24 grid, 1.75 px stroke, colour from currentColor. */
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const ChevronLeft = () => <svg {...base}><path d="M15 5l-7 7 7 7" /></svg>;
export const ChevronRight = () => <svg {...base}><path d="M9 5l7 7-7 7" /></svg>;
export const ChevronDown = () => <svg {...base}><path d="M5 9l7 7 7-7" /></svg>;
export const Tick = () => <svg {...base}><path className="tick-path" d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.5} /></svg>;
export const Flame = () => <svg {...base} width={16} height={16}><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3 1.8-5 3.6-6.9.4 1.6 1.2 2.8 2.4 3.4C11 8 12.4 5.4 14.6 3c.3 3 1.6 4.6 2.8 6.2 1 1.4 1.6 3 1.6 4.9 0 4-3 6.9-7 6.9z" /></svg>;
/** A scroll: the weekly review. */
export const Scroll = () => <svg {...base} width={18} height={18}><path d="M7 4h11v13a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11v1a3 3 0 0 0 3 3 M7 4a2 2 0 0 0-2 2v10 M10 8h5 M10 12h5" /></svg>;
/** A cross on a shield: time off when sick or hurt. */
export const Shield = () => <svg {...base} width={18} height={18}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z M12 9v6 M9 12h6" /></svg>;
export const Calendar = () => <svg {...base}><path d="M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4" /></svg>;
/** Mountain with a summit flag: the ascent. */
export const Summit = () => <svg {...base}><path d="M3 20l6-10 4 6 2-3 6 7H3z M13 6V2l4 1.5L13 5" /></svg>;
export const Grid = () => <svg {...base}><path d="M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z" /></svg>;
export const Gear = () => <svg {...base}><path d="M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9 7 7 M17 17l2.1 2.1 M4.9 19.1 7 17 M17 7l2.1-2.1" /></svg>;
export const Medal = () => <svg {...base} width={20} height={20}><path d="M8 3l4 6 4-6 M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M12 12.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3 1-2z" /></svg>;
export const Lock = () => <svg {...base} width={18} height={18}><path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></svg>;
export const Plus = () => <svg {...base} width={18} height={18}><path d="M12 5v14 M5 12h14" /></svg>;
export const Minus = () => <svg {...base} width={18} height={18}><path d="M5 12h14" /></svg>;
export const Table = () => <svg {...base} width={16} height={16}><path d="M4 5h16v14H4z M4 10h16 M4 15h16 M10 5v14" /></svg>;
export const Back = () => <svg {...base} width={18} height={18}><path d="M10 6l-6 6 6 6 M4 12h16" /></svg>;
export const Options = () => <svg {...base} width={18} height={18}><path d="M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 5v4 M8 15v4" /></svg>;
export const Play = () => <svg {...base} width={18} height={18}><path d="M7 4.5v15l12-7.5L7 4.5z" fill="currentColor" /></svg>;
export const House = () => <svg {...base} width={18} height={18}><path d="M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-6h4v6" /></svg>;
export const Office = () => <svg {...base} width={18} height={18}><path d="M5 20V4h10v16 M15 9h4v11 M3 20h18 M8 7.5h1.5 M10.5 7.5H12 M8 11h1.5 M10.5 11H12 M8 14.5h1.5 M10.5 14.5H12" /></svg>;
export const Sun = () => <svg {...base} width={18} height={18}><path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M12 2.5v2.5 M12 19v2.5 M2.5 12H5 M19 12h2.5 M5.3 5.3l1.8 1.8 M16.9 16.9l1.8 1.8 M5.3 18.7l1.8-1.8 M16.9 7.1l1.8-1.8" /></svg>;
export const Moon = () => <svg {...base} width={18} height={18}><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" /></svg>;
export const Path = () => <svg {...base} width={18} height={18}><path d="M8 21c0-4 8-5 8-9s-6-4-6-7 M14.5 3.5h.01 M7 7.5h.01" /></svg>;
