import type { WeekOutcome } from '../game/xp';
import { Tick } from './Icons';

/** How a finished week went, as one mark used everywhere weeks are listed: a bronze tick, or a hollow ember ring. */
export function WeekMark({ outcome }: { outcome: WeekOutcome | undefined }) {
  if (outcome === 'broken') return <span className="wk-mark" data-state="missed" aria-hidden />;
  if (outcome === 'complete' || outcome === 'paused') return <span className="wk-mark" data-state="done" aria-hidden><Tick /></span>;
  return null;
}
