import { isLocalDate, type LocalDate } from '../date/civil';
import { fullDate } from '../date/format';
import { createCalendar } from '../date/program';
import { localDateAt } from '../date/zone';
import { standingFor } from '../config/game';
import { Ascent } from './Ascent';
import { Standing } from './Standing';
import { yearMap } from '../program/yearMap';
import { seed } from '../seed/load';
import { SessionList } from './SessionList';
import { WeekStrip } from './WeekStrip';
import { YearMap } from './YearMap';
import './app.css';

const calendar = createCalendar(seed);
const sprintBlocks = seed.sessions.flatMap((s) => s.items).find((i) => i.type === 'sprint')?.blocks ?? [];
const year = yearMap(calendar, sprintBlocks);

/** Today in the program's zone. `?date=YYYY-MM-DD` pins the date for demos and screenshots. */
function resolveToday(): LocalDate {
  const pinned = new URLSearchParams(location.search).get('date');
  return pinned && isLocalDate(pinned) ? pinned : localDateAt(new Date(), calendar.timeZone);
}

/** XP comes from the log in M3. `?xp=` previews any standing until then. */
function resolveXp(): number {
  const xp = Number(new URLSearchParams(location.search).get('xp'));
  return Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
}

export function App() {
  const today = resolveToday();
  const standing = standingFor(resolveXp());
  const weekNo = calendar.weekNumberOf(today) ?? 1;
  const week = calendar.week(weekNo);
  const nextDeload = year.find((w) => w.number >= weekNo && w.isDeload);
  const sessions = seed.sessions
    .map((s) => ({ ...s, date: calendar.scheduledDate(s.id, weekNo) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="shell">
      <header className="head">
        <p className="head-date">{fullDate(today)}</p>
        <h1 className="head-title tight">Week {weekNo}</h1>
        <p className="head-meta">
          {week.isDeload ? 'Deload week' : nextDeload ? `Deload in week ${nextDeload.number}` : 'No deloads left'}
          <span aria-hidden> / </span>
          {calendar.daysUntilReview(today)} days to year review
        </p>
        <Standing s={standing} />
      </header>

      <WeekStrip week={week} today={today} sessions={sessions} />
      <SessionList sessions={sessions} today={today} weekStart={week.start} weekEnd={week.end} schedule={seed.weekly_schedule} />
      <Ascent s={standing} />
      <YearMap weeks={year} currentWeek={weekNo} deload={seed.program.deload} reviewDate={calendar.review} />
    </main>
  );
}
