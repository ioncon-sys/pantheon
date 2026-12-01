import { addDays, isLocalDate, type LocalDate } from '../date/civil';
import { dayOfMonth, longWeekday, shortMonth, shortWeekday } from '../date/format';
import { createCalendar } from '../date/program';
import { localDateAt } from '../date/zone';
import { seed } from '../seed/load';
import './app.css';

const calendar = createCalendar(seed);

/** Today in the program's zone. `?date=YYYY-MM-DD` pins the date for demos and screenshots. */
function resolveToday(): LocalDate {
  const pinned = new URLSearchParams(location.search).get('date');
  return pinned && isLocalDate(pinned) ? pinned : localDateAt(new Date(), calendar.timeZone);
}

export function App() {
  const today = resolveToday();
  const weekNo = calendar.weekNumberOf(today) ?? 1;
  const week = calendar.week(weekNo);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week.monday, i));
  const sessions = seed.sessions
    .map((s) => ({ ...s, date: calendar.scheduledDate(s.id, weekNo) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const restNote = (date: LocalDate) => seed.weekly_schedule.find((d) => d.name === longWeekday(date))?.rest_note;
  const sameMonth = shortMonth(week.start) === shortMonth(week.end);

  return (
    <main className="shell">
      <header className="hero">
        <p className="eyebrow">
          {seed.program.name}
          {week.isDeload && <span className="deload">Deload week</span>}
        </p>
        <h1 className="week-title">
          Week <span className="num">{weekNo}</span>
        </h1>
        <p className="range num">
          {longWeekday(week.start)} {dayOfMonth(week.start)}
          {!sameMonth && ` ${shortMonth(week.start)}`} to {longWeekday(week.end)} {dayOfMonth(week.end)} {shortMonth(week.end)}
        </p>
      </header>

      <ol className="strip" aria-label="This week">
        {days.map((date) => {
          const session = sessions.find((s) => s.date === date);
          const outside = date < week.start;
          return (
            <li key={date} className="day" data-today={date === today || undefined} data-outside={outside || undefined}>
              <span className="day-name">{shortWeekday(date).slice(0, 1)}</span>
              <span className="day-num num">{dayOfMonth(date)}</span>
              <span className={session ? 'day-mark' : 'day-mark rest'} aria-hidden />
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="sessions-h">
        <h2 id="sessions-h" className="section-h">Sessions</h2>
        <ul className="sessions">
          {sessions.map((s) => (
            <li key={s.id} className="session" data-today={s.date === today || undefined}>
              <div className="session-when">
                <span className="session-dow">{shortWeekday(s.date)}</span>
                <span className="session-date num">{dayOfMonth(s.date)}</span>
              </div>
              <div className="session-body">
                <h3 className="session-name">{s.name}</h3>
                <p className="session-sub">{s.subtitle}</p>
                <p className="session-meta num">
                  {s.items.length} exercises · ~{s.est_minutes} min · <span className="loc">{s.location === 'home' ? 'Home' : 'Office'}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
        <ul className="rest-notes">
          {days
            .filter((d) => d >= week.start && !sessions.some((s) => s.date === d) && restNote(d))
            .map((d) => (
              <li key={d}>
                <span className="loc">{longWeekday(d)}</span> {restNote(d)}
              </li>
            ))}
        </ul>
      </section>

      <footer className="countdown">
        <span className="countdown-num num">{calendar.daysUntilReview(today)}</span>
        <span className="countdown-label">days to your year review</span>
      </footer>
    </main>
  );
}
