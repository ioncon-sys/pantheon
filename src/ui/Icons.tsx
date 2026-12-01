/** Small stroke icons. 24 x 24 grid, 1.75 px stroke, colour from currentColor. */
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const ChevronLeft = () => <svg {...base}><path d="M15 5l-7 7 7 7" /></svg>;
export const ChevronRight = () => <svg {...base}><path d="M9 5l7 7-7 7" /></svg>;
export const More = () => <svg {...base}><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} /></svg>;
export const Tick = () => <svg {...base} viewBox="0 0 24 24"><path className="tick-path" d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.25} /></svg>;
