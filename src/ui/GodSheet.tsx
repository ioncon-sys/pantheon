import { useLayoutEffect, useRef, useState } from 'react';
import { PANTHEON, xpForLevel, type God, type Standing } from '../config/game';
import { mythsForGod, type Myth } from '../config/myths';
import { dayOfMonth, shortMonth } from '../date/format';
import { reachedOn, weeklyPace, type XpEvent } from '../game/xp';
import { Emblem } from './Emblem';
import { GodSeal } from './GodSeal';
import { ChevronLeft, ChevronRight } from './Icons';
import { StorySheet } from './StorySheet';

interface Props {
  god: God | undefined;
  standing: Standing;
  events: readonly XpEvent[];
  onPick: (g: God) => void;
  onClose: () => void;
}

const fmt = new Intl.NumberFormat('en-CA');

/** One god: emblem, lore, what it takes, and your progress. Gods ahead stay veiled until reached. */
export function GodSheet({ god, standing, events, onPick, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [story, setStory] = useState<Myth>();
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
          <GodSeal tone={!reached ? 'veiled' : summit ? 'summit' : 'gold'} />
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
        <section className="god-stories" aria-labelledby="god-stories-h">
          <h3 id="god-stories-h" className="god-stories-h">{summit ? 'Stories of Zeus and his children' : `Stories of ${god.name}`}</h3>
          <ol>
            {mythsForGod(god.id).map((m) => {
              const open = standing.level >= m.level;
              return (
                <li key={m.level}>
                  <button type="button" className="story-row" disabled={!open} onClick={() => setStory(m)} aria-label={open ? `Level ${m.level}: ${m.title}. Read the story.` : `Level ${m.level}: unlocks when you reach it.`}>
                    <span className="story-row-lvl tnum">Lv {m.level}</span>
                    <span className="story-row-text">
                      <span className="story-row-title">{open ? m.title : 'Unlocks at this level'}</span>
                      {open && m.about && <span className="story-row-about">{m.about}</span>}
                    </span>
                    {open && <span className="disclose disclose-side" aria-hidden><ChevronRight /></span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {summit && !reached && <p className="god-hint">The summit. Reaching Zeus brings the blue lightning, the only blue in Pantheon.</p>}

        <button type="button" className="sheet-close" onClick={onClose}>Close</button>
      </div>
      <StorySheet myth={story} onClose={() => setStory(undefined)} />
    </dialog>
  );
}
