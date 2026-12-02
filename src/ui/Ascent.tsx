import { useState } from 'react';
import { PANTHEON, xpForLevel, type God, type Standing } from '../config/game';
import type { XpEvent } from '../game/xp';
import { Emblem } from './Emblem';
import { GodSheet } from './GodSheet';
import { ChevronRight } from './Icons';

const fmt = new Intl.NumberFormat('en-CA');

/** The climb from Hermes to Zeus, drawn top-down so the summit is at the top. Tap a god for its page. */
export function Ascent({ s, events }: { s: Standing; events: readonly XpEvent[] }) {
  const [open, setOpen] = useState<God>();
  const gods = [...PANTHEON].reverse();
  return (
    <section className="block" aria-labelledby="ascent-h">
      <div className="block-head">
        <h2 id="ascent-h" className="block-h">The gods</h2>
        <p className="block-note">{PANTHEON.indexOf(s.god) + 1} of {PANTHEON.length}</p>
      </div>
      <p className="block-text">Tap a god to see its page.</p>
      <ol className="ascent">
        {gods.map((g) => {
          const state = g.id === s.god.id ? 'current' : g.fromLevel < s.god.fromLevel ? 'passed' : 'ahead';
          const to = PANTHEON[PANTHEON.indexOf(g) + 1]?.fromLevel;
          return (
            <li key={g.id} className="ascent-row" data-state={state} data-summit={(state === 'current' && g.id === 'zeus') || undefined} aria-current={state === 'current' ? 'step' : undefined}>
              <button type="button" className="ascent-btn" onClick={() => setOpen(g)} aria-label={`${g.name}, ${g.epithet}. ${state === 'current' ? 'Your god now' : state === 'passed' ? 'Ascended' : 'Not yet reached'}. Open page.`}>
                <span className="ascent-mark"><Emblem god={g.id} size={26} /></span>
                <span className="ascent-text">
                  <span className="god-name">{g.name}</span>
                  <span className="ascent-epithet">{g.epithet}</span>
                </span>
                <span className="ascent-req tnum">
                  <span>{to ? `Levels ${g.fromLevel}–${to - 1}` : `Level ${g.fromLevel}+`}</span>
                  <span className="muted">{g.fromLevel === 1 ? 'Start' : `${fmt.format(xpForLevel(g.fromLevel))} XP`}</span>
                </span>
                <span className="disclose disclose-side" aria-hidden><ChevronRight /></span>
              </button>
            </li>
          );
        })}
      </ol>
      <GodSheet god={open} standing={s} events={events} onPick={setOpen} onClose={() => setOpen(undefined)} />
    </section>
  );
}
