import { useRef, useState } from 'react';
import type { LocalDate } from '../date/civil';
import type { Seed } from '../seed/schema';
import { habitKey, type WeekState } from '../week/events';
import { habitsOn, habitStreak } from '../week/habits';
import { setHabit } from './actions';
import { Collapse } from './Collapse';
import { ChevronDown, Moon, Path, Sun, Tick } from './Icons';

interface Props {
  seed: Seed;
  state: WeekState;
  today: LocalDate;
  week: number;
}

/** SPEC 5.4: today's habits as a compact strip. Small XP, their own streak, never block the week. */
export function HabitStrip({ seed, state, today, week }: Props) {
  const [open, setOpen] = useState<string>();
  const [pop, setPop] = useState<{ id: string; at: number }>();
  const habits = habitsOn(seed, today);
  const streak = habitStreak(seed, state, today, seed.program.start_date);
  const shown = habits.find((h) => h.id === open);
  // Keep the last habit's moves on screen while its drawer closes.
  const lastShown = useRef(shown);
  if (shown) lastShown.current = shown;

  return (
    <section className="habits" aria-labelledby="habits-h">
      <div className="habits-head">
        <h2 id="habits-h" className="block-h">Daily</h2>
        <p className="block-note tnum">{streak > 0 ? `${streak}-day mobility streak` : 'Mobility streak starts today'}</p>
      </div>
      <ul className="habits-row">
        {habits.map((h) => {
          const done = state.habits.has(habitKey(today, h.id));
          return (
            <li key={h.id} className="habit" data-done={done || undefined}>
              <button
                type="button"
                className="habit-check"
                role="checkbox"
                aria-checked={done}
                aria-label={`Mark ${h.name.toLowerCase()} done`}
                onClick={() => {
                  if (!done) setPop({ id: h.id, at: Date.now() });
                  void setHabit(week, today, h.id, !done);
                }}
              >
                <span key={pop?.id === h.id ? pop.at : 0} className="check-box" data-pop={done && pop?.id === h.id ? '' : undefined}><Tick /></span>
                {done && pop?.id === h.id && <span key={`b${pop.at}`} className="check-burst" aria-hidden />}
              </button>
              <button type="button" className="habit-name" aria-expanded={open === h.id} aria-label={`${h.name}: ${open === h.id ? 'hide' : 'show'} the moves`} onClick={() => setOpen(open === h.id ? undefined : h.id)}>
                <span className="habit-label"><span className="habit-title"><span className="habit-icon" aria-hidden>{h.time_of_day === 'morning' ? <Sun /> : h.time_of_day === 'evening' ? <Moon /> : <Path />}</span>{h.name}</span><span className="muted tnum">{h.est_minutes} min{h.required === false ? ' · optional' : ''}</span></span>
                <span className="disclose" aria-hidden><ChevronDown /></span>
              </button>
            </li>
          );
        })}
      </ul>
      <Collapse open={!!shown}>
        {(shown ?? lastShown.current) && (() => {
          const h = (shown ?? lastShown.current)!;
          return (
        <div className="habit-open">
          {h.items && (
            <ul>
              {h.items.map((m) => (
                <li key={m.exercise}><span>{m.exercise}</span><span className="muted">{m.dose}</span></li>
              ))}
            </ul>
          )}
          {h.note && <p className="muted">{h.note}</p>}
        </div>
          );
        })()}
      </Collapse>
    </section>
  );
}
