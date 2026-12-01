import type { LocalDate } from '../date/civil';
import { dayOfMonth, longWeekday, shortWeekday } from '../date/format';
import { addDays, diffDays, isoWeekday } from '../date/civil';
import type { Seed, SessionTemplate } from '../seed/schema';

interface Props {
  sessions: (SessionTemplate & { date: LocalDate })[];
  today: LocalDate;
  weekStart: LocalDate;
  weekEnd: LocalDate;
  schedule: Seed['weekly_schedule'];
}

export function SessionList({ sessions, today, weekStart, weekEnd, schedule }: Props) {
  const restDays = Array.from({ length: diffDays(weekStart, weekEnd) + 1 }, (_, i) => addDays(weekStart, i))
    .filter((d) => !sessions.some((s) => s.date === d))
    .map((d) => ({ date: d, note: schedule.find((s) => s.weekday === isoWeekday(d))?.rest_note }))
    .filter((r) => r.note);

  return (
    <section className="block" aria-labelledby="sessions-h">
      <h2 id="sessions-h" className="block-h">Sessions</h2>
      <ul className="sessions">
        {sessions.map((s) => {
          const isToday = s.date === today;
          return (
            <li key={s.id} className="session" data-today={isToday || undefined}>
              <p className="session-when">
                <span className="session-dow">{isToday ? 'Today' : shortWeekday(s.date)}</span>
                <span className="session-day tight tnum">{dayOfMonth(s.date)}</span>
              </p>
              <div className="session-main">
                <h3 className="session-name">{s.name}</h3>
                <p className="session-sub">{s.subtitle}</p>
              </div>
              <p className="session-facts tnum">
                <span>{s.location === 'home' ? 'Home' : 'Office'}</span>
                <span className="muted">{s.items.length} ex · {s.est_minutes} min</span>
              </p>
            </li>
          );
        })}
      </ul>
      {restDays.length > 0 && (
        <ul className="rest">
          {restDays.map((r) => (
            <li key={r.date}>
              <span>{longWeekday(r.date)}</span> <span className="muted">{r.note}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
