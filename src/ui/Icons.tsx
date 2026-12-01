/** Small stroke icons. 24 x 24 grid, 1.75 px stroke, colour from currentColor. */
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const ChevronLeft = () => <svg {...base}><path d="M15 5l-7 7 7 7" /></svg>;
export const ChevronRight = () => <svg {...base}><path d="M9 5l7 7-7 7" /></svg>;
export const More = () => <svg {...base}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} /></svg>;
export const Tick = () => <svg {...base} viewBox="0 0 24 24"><path className="tick-path" d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.25} /></svg>;
export const Flame = () => <svg {...base} width={16} height={16}><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3 1.8-5 3.6-6.9.4 1.6 1.2 2.8 2.4 3.4C11 8 12.4 5.4 14.6 3c.3 3 1.6 4.6 2.8 6.2 1 1.4 1.6 3 1.6 4.9 0 4-3 6.9-7 6.9z" /></svg>;
