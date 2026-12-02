import type { Standing as StandingT } from '../config/game';
import { Emblem } from './Emblem';

const fmt = new Intl.NumberFormat('en-CA');

/** Current god, level and progress through the level. */
export function Standing({ s }: { s: StandingT }) {
  const pct = Math.min(100, (s.intoLevel / s.levelSpan) * 100);
  return (
    <div className="standing" style={{ viewTransitionName: 'god-standing' }} data-summit={s.god.id === 'zeus' || undefined}>
      <span className="standing-emblem">
        <Emblem god={s.god.id} size={28} />
      </span>
      <div className="standing-body">
        <p className="standing-line">
          <span className="god-name">{s.god.name}</span>
          <span className="standing-level">Level {s.level}</span>
        </p>
        <div
          className="meter"
          role="meter"
          aria-label={`Level ${s.level} progress`}
          aria-valuemin={0}
          aria-valuemax={s.levelSpan}
          aria-valuenow={s.intoLevel}
          aria-valuetext={`${fmt.format(s.intoLevel)} of ${fmt.format(s.levelSpan)} XP`}
        >
          <span className="meter-fill" style={{ width: `${pct}%` }} />
        </div>
        <p className="standing-xp tnum">
          {fmt.format(s.intoLevel)} / {fmt.format(s.levelSpan)} XP
          {s.next && s.xpToNextGod !== undefined && <span> · {fmt.format(s.xpToNextGod)} to {s.next.name}</span>}
        </p>
      </div>
    </div>
  );
}
