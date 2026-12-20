import type { CSSProperties } from 'react';
import { useRef, useState } from 'react';
import { PANTHEON, xpForLevel, type God, type Standing } from '../config/game';
import type { XpEvent } from '../game/xp';
import { Emblem } from './Emblem';
import { GodSheet } from './GodSheet';
import { ChevronRight } from './Icons';
import { transition } from './transition';

const fmt = new Intl.NumberFormat('en-CA');

/** The climb from Hermes to Zeus, drawn top-down so the summit is at the top. Tap a god for its page. */
export function Ascent({ s, events }: { s: Standing; events: readonly XpEvent[] }) {
  const [open, setOpenState] = useState<God>();
  // Mirrors `open` synchronously, so the dialog's own close event can't run the close morph twice.
  const openRef = useRef<God>();
  const setOpen = (g: God | undefined) => {
    openRef.current = g;
    setOpenState(g);
  };
  /** The tapped emblem morphs into the god page's medallion, and back again on close. */
  const markOf = (g: God) => document.querySelector<HTMLElement>(`.ascent-row[data-god="${g.id}"] .ascent-mark`);
  const openGod = (g: God) => {
    const mark = markOf(g);
    if (mark) mark.style.viewTransitionName = 'god-emblem';
    void transition('morph', () => {
      if (mark) mark.style.viewTransitionName = '';
      setOpen(g);
    });
  };
  const closeGod = () => {
    const g = openRef.current;
    if (!g) return;
    openRef.current = undefined;
    void transition('morph', () => {
      setOpen(undefined);
      const mark = markOf(g);
      if (mark) mark.style.viewTransitionName = 'god-emblem';
    }).then(() => {
      const mark = markOf(g);
      if (mark) mark.style.viewTransitionName = '';
    });
  };
  const gods = [...PANTHEON].reverse();
  const progressTo = (xp: number, from: number, to: number) => Math.min(1, Math.max(0, (xp - xpForLevel(from)) / (xpForLevel(to) - xpForLevel(from)))).toFixed(3);
  return (
    <section className="block" aria-labelledby="ascent-h">
      <div className="block-head">
        <h2 id="ascent-h" className="block-h">The gods</h2>
        <p className="block-note">{PANTHEON.indexOf(s.god) + 1} of {PANTHEON.length}</p>
      </div>
      <p className="block-text">Tap a god for its page and its stories, one for every level.</p>
      <ol className="ascent">
        {gods.map((g) => {
          const state = g.id === s.god.id ? 'current' : g.fromLevel < s.god.fromLevel ? 'passed' : 'ahead';
          const to = PANTHEON[PANTHEON.indexOf(g) + 1]?.fromLevel;
          return (
            <li
              key={g.id}
              data-god={g.id}
              className="ascent-row"
              data-state={state}
              data-summit={(state === 'current' && g.id === 'zeus') || undefined}
              aria-current={state === 'current' ? 'step' : undefined}
              style={state === 'current' && to ? ({ '--p': progressTo(s.xp, g.fromLevel, to) } as CSSProperties) : undefined}
            >
              <button type="button" className="ascent-btn" onClick={() => openGod(g)} aria-label={`${g.name}, ${g.epithet}. ${state === 'current' ? 'Your god now' : state === 'passed' ? 'Ascended' : 'Not yet reached'}. Open page.`}>
                <span className="ascent-mark"><Emblem god={g.id} size={26} /></span>
                <span className="ascent-text">
                  <span className="god-name">{g.name}</span>
                  <span className="ascent-epithet">{g.epithet}</span>
                </span>
                <span className="ascent-req tnum">
                  <span>{to ? `Levels ${g.fromLevel}–${to - 1}` : `Level ${g.fromLevel}+`}</span>
                  <span className="ascent-where">{state === 'current' ? 'You are here' : state === 'passed' ? 'Ascended' : `${fmt.format(xpForLevel(g.fromLevel))} XP`}</span>
                </span>
                <span className="disclose disclose-side" aria-hidden><ChevronRight /></span>
              </button>
            </li>
          );
        })}
      </ol>
      <GodSheet god={open} standing={s} events={events} onPick={(g) => void transition('morph', () => setOpen(g))} onClose={closeGod} />
    </section>
  );
}
