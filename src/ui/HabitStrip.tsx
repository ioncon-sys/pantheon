import { useState } from 'react';
import type { LocalDate } from '../date/civil';
import type { Seed } from '../seed/schema';
import { habitKey, type WeekState } from '../week/events';
import { habitsOn, habitStreak } from '../week/habits';
import { setHabit } from './actions';
import { Tick } from './Icons';

interface Props {
  seed: Seed;
  state: WeekState;
  today: LocalDate;
  week: number;
}

/** SPEC 5.4: today's habits as a compact strip. Small XP, their own streak, never block the week. */
export function HabitStrip({ seed, state, today, week }: Props) {
  const [open, setOpen] = useState<string>();
  const habits = habitsOn(seed, today);
  const streak = habitStreak(seed, state, today, seed.program.start_date);
  const shown = habits.find((h) => h.id === open);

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
              <button type="button" className="habit-check" role="checkbox" aria-checked={done} aria-label={h.name} onClick={() => void setHabit(week, today, h.id, !done)}>
                <span className="check-box"><Tick /></span>
              </button>
              <button type="button" className="habit-name" aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? undefined : h.id)}>
                <span>{h.name}</span>
                <span className="muted tnum">{h.est_minutes} min{h.required === false ? ' · optional' : ''}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown && (
        <div className="habit-open">
          {shown.items && (
            <ul>
              {shown.items.map((m) => (
                <li key={m.exercise}><span>{m.exercise}</span><span className="muted">{m.dose}</span></li>
              ))}
            </ul>
          )}
          {shown.note && <p className="muted">{shown.note}</p>}
        </div>
      )}
    </section>
  );
}
