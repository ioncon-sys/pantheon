import { PANTHEON, xpForLevel, type Standing } from '../config/game';
import { Emblem } from './Emblem';

const fmt = new Intl.NumberFormat('en-CA');

/** The climb from Hermes to Zeus, drawn top-down so the summit is at the top. */
export function Ascent({ s }: { s: Standing }) {
  const gods = [...PANTHEON].reverse();
  return (
    <section className="block" aria-labelledby="ascent-h">
      <div className="block-head">
        <h2 id="ascent-h" className="block-h">The ascent</h2>
        <p className="block-note">{PANTHEON.indexOf(s.god) + 1} of {PANTHEON.length}</p>
      </div>
      <ol className="ascent">
        {gods.map((g) => {
          const state = g.id === s.god.id ? 'current' : g.fromLevel < s.god.fromLevel ? 'passed' : 'ahead';
          const to = PANTHEON[PANTHEON.indexOf(g) + 1]?.fromLevel;
          return (
            <li key={g.id} className="ascent-row" data-state={state} data-summit={(state === 'current' && g.id === 'zeus') || undefined} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="ascent-mark"><Emblem god={g.id} size={26} /></span>
              <div className="ascent-text">
                <p className="god-name">{g.name}</p>
                <p className="ascent-epithet">{g.epithet}</p>
              </div>
              <p className="ascent-req tnum">
                <span>{to ? `Levels ${g.fromLevel}–${to - 1}` : `Level ${g.fromLevel}+`}</span>
                <span className="muted">{g.fromLevel === 1 ? 'Start' : `${fmt.format(xpForLevel(g.fromLevel))} XP`}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
