import type { ReactNode } from 'react';
import type { Standing as StandingT } from '../config/game';
import { liftedLike, type Badge } from '../game/badges';
import type { Lifetime } from '../game/stats';
import { Ascent } from './Ascent';
import { Medals } from './Medals';
import type { XpEvent } from '../game/xp';
import { Standing } from './Standing';

const fmt = new Intl.NumberFormat('en-CA');
const compact = new Intl.NumberFormat('en-CA', { notation: 'compact', maximumFractionDigits: 1 });

interface Props {
  standing: StandingT;
  life: Lifetime;
  badges: Badge[];
  /** The Progress section (charts), rendered after the lifetime numbers. */
  progress: ReactNode;
  events: readonly XpEvent[];
}

/** Rank, lifetime numbers, badges and the ladder of gods. */
export function AscentScreen({ standing, life, badges, progress, events }: Props) {
  const earned = badges.filter((b) => b.earnedOn).sort((a, b) => b.earnedOn!.localeCompare(a.earnedOn!));
  const lb = (n: number) => `${n >= 100_000 ? compact.format(n) : fmt.format(n)} lb`;
  const ledger: [string, string][] = [
    ['Sessions', fmt.format(life.sessions)],
    ['Personal records', fmt.format(life.prs)],
    ['Week streak', `${life.streak} (best ${life.longestStreak})`],
    ['Sets', fmt.format(life.sets)],
    ['Reps', fmt.format(life.reps)],
    ['Total XP', fmt.format(standing.xp)],
  ];
  return (
    <>
      <header className="wk-head"><h1 className="head-title tight">Ascent</h1></header>
      <Standing s={standing} />

      <section className="block" aria-labelledby="life-h">
        <h2 id="life-h" className="block-h">Lifetime</h2>
        <div className="life-heads">
          <div className="life-head" title={`${fmt.format(life.tonnage)} lb`}>
            <p className="life-k">Total lifted</p>
            <p className="life-v tnum">{lb(life.tonnage)}</p>
            {liftedLike(life.tonnage) && <p className="life-sub">{liftedLike(life.tonnage)}</p>}
          </div>
          <div className="life-head" data-tone="lost" title="Weight from missed or skipped work, at its target">
            <p className="life-k">Lost gains</p>
            <p className="life-v tnum">{lb(life.lostLb)}</p>
            <p className="life-sub">Missed or skipped work. Each lb costs 1.5× the XP lifting earns.</p>
          </div>
        </div>
        <dl className="ledger tnum">
          {ledger.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </section>

      {progress}

      <section className="block" aria-labelledby="badges-h">
        <div className="block-head">
          <h2 id="badges-h" className="block-h">Badges</h2>
          <p className="block-note laurel-pill tnum">{earned.length} earned</p>
        </div>
        {earned.length === 0 && <p className="block-text">Your first badge comes with your first full week. Every round number lifted earns one too.</p>}
        <Medals badges={badges} />
      </section>

      <Ascent s={standing} events={events} />
    </>
  );
}
