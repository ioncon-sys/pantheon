import type { Standing as StandingT } from '../config/game';
import { Emblem } from './Emblem';
import { GodSeal } from './GodSeal';

const fmt = new Intl.NumberFormat('en-CA');

/** Current god on its seal, the level, and progress through the level in plain words. */
export function Standing({ s }: { s: StandingT }) {
  const pct = Math.min(100, (s.intoLevel / s.levelSpan) * 100);
  const summit = s.god.id === 'zeus';
  return (
    <div className="standing standing-hero" style={{ viewTransitionName: 'god-standing' }} data-summit={summit || undefined}>
      <span className="standing-seal" aria-hidden>
        <GodSeal tone={summit ? 'summit' : 'gold'} />
        <Emblem god={s.god.id} size={44} />
      </span>
      <div className="standing-body">
        <p className="standing-eyebrow">Your god</p>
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
        <p className="standing-xp tnum">{fmt.format(s.levelSpan - s.intoLevel)} XP to level {s.level + 1}</p>
        {s.next && s.xpToNextGod !== undefined && <p className="standing-xp tnum">{fmt.format(s.xpToNextGod)} XP to {s.next.name}</p>}
      </div>
    </div>
  );
}
