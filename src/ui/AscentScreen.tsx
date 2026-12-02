import type { ReactNode } from 'react';
import type { Standing as StandingT } from '../config/game';
import { dayOfMonth, shortMonth } from '../date/format';
import type { Badge } from '../game/badges';
import type { Lifetime } from '../game/stats';
import { Ascent } from './Ascent';
import { Lock, Medal } from './Icons';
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
  const next = badges.filter((b) => !b.earnedOn && !b.id.startsWith('pr-')).slice(0, 4);
  const tiles: { label: string; value: string; title?: string }[] = [
    { label: 'Total lifted', value: `${life.tonnage >= 100_000 ? compact.format(life.tonnage) : fmt.format(life.tonnage)} lb`, title: `${fmt.format(life.tonnage)} lb` },
    { label: 'Lost gains', value: `${life.lostLb >= 100_000 ? compact.format(life.lostLb) : fmt.format(life.lostLb)} lb`, title: 'Weight from missed or skipped work, at its target' },
    { label: 'Sessions', value: fmt.format(life.sessions) },
    { label: 'Personal records', value: fmt.format(life.prs) },
    { label: 'Week streak', value: `${life.streak}`, title: `Best ${life.longestStreak}` },
    { label: 'Reps', value: fmt.format(life.reps) },
    { label: 'Sets', value: fmt.format(life.sets) },
    { label: 'Total XP', value: fmt.format(standing.xp) },
  ];
  return (
    <>
      <header className="wk-head"><h1 className="head-title tight">Ascent</h1></header>
      <Standing s={standing} />

      <section className="block" aria-labelledby="life-h">
        <h2 id="life-h" className="block-h">Lifetime</h2>
        <dl className="tiles">
          {tiles.map((t) => (
            <div key={t.label} className="tile" title={t.title}>
              <dt>{t.label}</dt>
              <dd>{t.value}</dd>
              {t.label === 'Week streak' && <dd className="tile-sub">Best {life.longestStreak}</dd>}
              {t.label === 'Lost gains' && <dd className="tile-sub">Costs 1.5× XP</dd>}
            </div>
          ))}
        </dl>
      </section>

      {progress}

      <section className="block" aria-labelledby="badges-h">
        <div className="block-head">
          <h2 id="badges-h" className="block-h">Badges</h2>
          <p className="block-note tnum">{earned.length} earned</p>
        </div>
        {earned.length === 0 && <p className="block-text">Your first badge comes with your first full week. Every round number lifted earns one too.</p>}
        <ul className="badges">
          {earned.map((b) => (
            <li key={b.id} className="badge" data-earned>
              <span className="badge-mark" aria-hidden><Medal /></span>
              <span className="badge-text"><span>{b.title}</span><span className="muted">{b.detail}</span></span>
              <span className="badge-date tnum">Earned {dayOfMonth(b.earnedOn!)} {shortMonth(b.earnedOn!)}</span>
            </li>
          ))}
          {next.map((b) => (
            <li key={b.id} className="badge">
              <span className="badge-mark" aria-hidden><Lock /></span>
              <span className="badge-text"><span>{b.title}</span><span className="muted">{b.detail}</span></span>
              <span className="badge-date muted">Not yet</span>
            </li>
          ))}
        </ul>
      </section>

      <Ascent s={standing} events={events} />
    </>
  );
}
