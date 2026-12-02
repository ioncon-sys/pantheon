import { useLayoutEffect, useRef } from 'react';
import { PANTHEON, xpForLevel, type God, type Standing } from '../config/game';
import { dayOfMonth, shortMonth } from '../date/format';
import { reachedOn, type XpEvent } from '../game/xp';
import { Emblem } from './Emblem';
import { ChevronLeft, ChevronRight } from './Icons';

interface Props {
  god: God | undefined;
  standing: Standing;
  events: readonly XpEvent[];
  onPick: (g: God) => void;
  onClose: () => void;
}

const fmt = new Intl.NumberFormat('en-CA');

/** One god: emblem, lore, what it takes, and your progress. Gods ahead stay veiled until reached. */
/** Average XP over the last four finished weeks. */
function weeklyPace(events: readonly XpEvent[]): number {
  const last = Math.max(0, ...events.map((e) => e.week));
  const from = Math.max(1, last - 4);
  const weeks = last - from;
  if (weeks <= 0) return 0;
  return events.filter((e) => e.week >= from && e.week < last).reduce((t, e) => t + e.amount, 0) / weeks;
}

/** The seal behind each god's emblem: two octagonal rims and a ring of rays. */
function GodSeal() {
  const c = 84;
  const oct = (r: number) => Array.from({ length: 8 }, (_, k) => {
    const a = (Math.PI / 8) * (2 * k + 1);
    return `${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <svg className="god-seal" viewBox="0 0 168 168" aria-hidden>
      <polygon className="seal-rim" points={oct(82)} />
      <polygon className="seal-rim2" points={oct(74)} />
      {Array.from({ length: 32 }, (_, k) => {
        const a = (Math.PI * 2 * k) / 32;
        const r1 = k % 4 === 0 ? 50 : 54;
        return <line key={k} className="seal-ray" x1={c + r1 * Math.cos(a)} y1={c + r1 * Math.sin(a)} x2={c + 64 * Math.cos(a)} y2={c + 64 * Math.sin(a)} />;
      })}
      <circle className="seal-field" cx={c} cy={c} r="46" />
    </svg>
  );
}

export function GodSheet({ god, standing, events, onPick, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // Layout effect: the dialog must be open in the same frame, so a view transition can capture it.
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (god && !d.open) d.showModal();
    if (!god && d.open) d.close();
  }, [god]);

  if (!god) return <dialog ref={ref} className="sheet god-sheet" />;

  const i = PANTHEON.indexOf(god);
  const below = PANTHEON[i - 1];
  const above = PANTHEON[i + 1];
  const need = xpForLevel(god.fromLevel);
  const reached = standing.level >= god.fromLevel;
  const current = standing.god.id === god.id;
  const summit = god.id === 'zeus';
  const lastLevel = above ? above.fromLevel - 1 : undefined;
  const on = reached && god.fromLevel > 1 ? reachedOn(events, need) : undefined;
  const progress = reached ? 1 : Math.max(0, Math.min(1, standing.xp / need));
  const pace = weeklyPace(events);
  const toNext = above ? Math.max(0, Math.min(1, (standing.xp - need) / (xpForLevel(above.fromLevel) - need))) : 1;
  const weeksAway = !reached && pace > 0 ? Math.ceil((need - standing.xp) / pace) : undefined;

  return (
    <dialog ref={ref} className="sheet god-sheet" onClose={onClose} aria-labelledby="god-h" data-veiled={!reached || undefined} data-summit={(summit && reached) || undefined}>
      <div className="sheet-body god-body">
        <div className="god-nav">
          <button type="button" className="icon-btn" aria-label={below ? `Previous: ${below.name}` : 'No god below'} disabled={!below} onClick={() => below && onPick(below)}><ChevronLeft /></button>
          <p className="god-count tnum">{i + 1} of {PANTHEON.length}</p>
          <button type="button" className="icon-btn" aria-label={above ? `Next: ${above.name}` : 'No god above'} disabled={!above} onClick={() => above && onPick(above)}><ChevronRight /></button>
        </div>

        <div className="god-medallion" aria-hidden style={{ viewTransitionName: 'god-emblem' }}>
          <GodSeal />
          <span className="god-mark"><Emblem god={god.id} size={96} /></span>
        </div>

        <p className="god-status">{current ? 'Your god now' : reached ? 'Ascended' : 'Not yet reached'}</p>
        <h2 id="god-h" className="god-name god-title">{god.name}</h2>
        <p className="god-epithet">{god.epithet}</p>
        <p className="god-domain">{god.domain}</p>
        <p className="god-lore">{god.lore}</p>

        <dl className="god-facts tnum">
          <div><dt>Levels</dt><dd>{lastLevel ? `${god.fromLevel} to ${lastLevel}` : `${god.fromLevel} and up`}</dd></div>
          <div><dt>XP to reach</dt><dd>{god.fromLevel === 1 ? 'Where everyone starts' : fmt.format(need)}</dd></div>
          {on && <div><dt>Reached</dt><dd>{dayOfMonth(on)} {shortMonth(on)} {on.slice(0, 4)}</dd></div>}
        </dl>

        {!reached && (
          <div className="god-progress">
            <div className="meter" role="meter" aria-label={`Progress towards ${god.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <span className="meter-fill" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="tnum">
              {Math.round(progress * 100)}% of the way. {fmt.format(Math.max(0, need - standing.xp))} XP to go{below && !(standing.level >= below.fromLevel) ? `, after ${below.name}` : ''}.
            </p>
            {weeksAway !== undefined && (
              <p className="god-pace tnum">At your recent pace of about {fmt.format(Math.round(pace))} XP a week, that is roughly {weeksAway} {weeksAway === 1 ? 'week' : 'weeks'} away.</p>
            )}
          </div>
        )}
        {current && above && (
          <div className="god-progress">
            <div className="meter" role="meter" aria-label={`Progress towards ${above.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(toNext * 100)}>
              <span className="meter-fill" style={{ width: `${toNext * 100}%` }} />
            </div>
            <p className="tnum">Next: {above.name} at level {above.fromLevel}. {fmt.format(Math.max(0, xpForLevel(above.fromLevel) - standing.xp))} XP to go.</p>
            {pace > 0 && <p className="god-pace tnum">About {Math.ceil((xpForLevel(above.fromLevel) - standing.xp) / pace)} weeks at your recent pace.</p>}
          </div>
        )}
        {summit && !reached && <p className="god-hint">The summit. Reaching Zeus brings the blue lightning, the only blue in Pantheon.</p>}

        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}
