import type { CSSProperties } from 'react';
import { shortMonth } from '../date/format';
import type { ProgramWeek } from '../date/program';
import type { WeekResult } from '../game/xp';

interface Props {
  weeks: ProgramWeek[];
  current: number;
  selected: number;
  outcomes: WeekResult[];
  onPick: (week: number) => void;
}

const OUTCOME = { complete: 'complete', paused: 'paused', broken: 'not completed', open: 'in progress' } as const;

/** Push-down drawer under the week title: every week of the year, grouped by month, to jump to. */
export function WeekDrawer({ weeks, current, selected, outcomes, onPick }: Props) {
  const rows: { key: string; label: string; weeks: ProgramWeek[] }[] = [];
  for (const w of weeks) {
    const key = w.start.slice(0, 7);
    if (rows.at(-1)?.key === key) rows.at(-1)!.weeks.push(w);
    else rows.push({ key, label: `${shortMonth(w.start)}${rows.length === 0 || key.endsWith('-01') ? ` ’${key.slice(2, 4)}` : ''}`, weeks: [w] });
  }
  const outcome = (n: number) => outcomes.find((o) => o.week === n)?.outcome;
  let i = 0;
  return (
    <nav className="wd" aria-label="Jump to a week">
      <p className="wd-hint">Jump to any week. Gold is this week, a solid bronze bar means the week was completed, a broken ember bar means it was missed, and D marks a deload.</p>
      {rows.map((r) => (
        <div className="wd-row" key={r.key}>
          <span className="wd-month">{r.label}</span>
          <div className="wd-weeks">
            {r.weeks.map((w) => {
              const o = w.number <= current ? outcome(w.number) : undefined;
              return (
                <button
                  key={w.number}
                  type="button"
                  className="wd-week tnum"
                  style={{ '--i': i++ } as CSSProperties}
                  data-current={w.number === current || undefined}
                  data-outcome={o}
                  aria-current={w.number === selected ? 'page' : undefined}
                  aria-label={`Week ${w.number}${w.isDeload ? ', deload' : ''}${o ? `, ${OUTCOME[o]}` : ''}${w.number === current ? ', this week' : ''}`}
                  onClick={() => onPick(w.number)}
                >
                  {w.number}
                  {w.isDeload && <small aria-hidden>D</small>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
