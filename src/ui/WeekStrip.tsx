import { addDays, type LocalDate } from '../date/civil';
import { dayOfMonth, longWeekday, shortWeekday } from '../date/format';
import type { ProgramWeek } from '../date/program';

interface Props {
  week: ProgramWeek;
  today: LocalDate;
  sessions: { id: string; name: string; date: LocalDate }[];
}

/** "Upper A" -> "UA", "Sprints + Core" -> "SC". */
const initials = (name: string) => name.split(/\s+/).filter((w) => /^\w/.test(w)).map((w) => w[0]).join('');

export function WeekStrip({ week, today, sessions }: Props) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(week.monday, i));
  return (
    <ol className="strip" aria-label="Days this week">
      {days.map((date) => {
        const session = sessions.find((s) => s.date === date);
        const outside = date < week.start;
        const isToday = date === today;
        return (
          <li
            key={date}
            className="strip-day"
            data-today={isToday || undefined}
            data-outside={outside || undefined}
            aria-label={`${longWeekday(date)} ${dayOfMonth(date)}${isToday ? ', today' : ''}: ${outside ? 'before the program starts' : (session?.name ?? 'rest')}`}
          >
            <span className="strip-dow" aria-hidden>{shortWeekday(date).slice(0, 2)}</span>
            <span className="strip-num tight tnum" aria-hidden>{dayOfMonth(date)}</span>
            <span className="strip-code" aria-hidden>{outside ? '' : session ? initials(session.name) : 'Rest'}</span>
          </li>
        );
      })}
    </ol>
  );
}
