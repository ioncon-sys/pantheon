import { useState, type CSSProperties } from 'react';
import type { LocalDate } from '../date/civil';
import { dateRange, fullDate, shortMonth } from '../date/format';
import type { YearWeek } from '../program/yearMap';
import type { Seed } from '../seed/schema';

interface Props {
  weeks: YearWeek[];
  currentWeek: number;
  deload: Seed['program']['deload'];
  reviewDate: LocalDate;
  /** Completion ratio for weeks that have started, by week number. */
  completion?: Map<number, number>;
}

/** Weeks grouped into rows by the month they start in. */
function byMonth(weeks: YearWeek[]) {
  const rows: { key: string; label: string; weeks: YearWeek[] }[] = [];
  for (const w of weeks) {
    const key = w.start.slice(0, 7);
    const row = rows.at(-1);
    if (row?.key === key) row.weeks.push(w);
    else rows.push({ key, label: shortMonth(w.start), weeks: [w] });
  }
  return rows;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function YearMap({ weeks, currentWeek, deload, reviewDate, completion }: Props) {
  const [selected, setSelected] = useState(currentWeek);
  const sel = weeks.find((w) => w.number === selected) ?? weeks[0]!;
  const rows = byMonth(weeks);
  const deloads = weeks.filter((w) => w.isDeload).length;

  const done = (w: YearWeek) => (w.number <= currentWeek ? completion?.get(w.number) : undefined);
  const describe = (w: YearWeek): string[] => [
    w.number === currentWeek ? 'This week.' : '',
    done(w) !== undefined ? `${Math.round(done(w)! * 100)}% done.` : '',
    w.isDeload ? `Deload: half the sets, loads at about ${pct(deload.load_multiplier)}.` : '',
    w.sprintBlock
      ? `Sprints: ${w.sprintBlock.reps} × ${w.sprintBlock.distance_m} m at ${w.sprintBlock.effort_pct.replace('-', '–')}${/\d$/.test(w.sprintBlock.effort_pct) ? '%' : ''}${w.isDeload ? ', reps halved' : ''}.`
      : '',
    w.isReviewWeek ? `Year review on ${fullDate(reviewDate)}.` : '',
  ].filter(Boolean);

  return (
    <section className="block" aria-labelledby="year-h">
      <div className="block-head">
        <h2 id="year-h" className="block-h">Weeks by month</h2>
        <p className="block-note tnum">{weeks.length} weeks, {deloads} deloads</p>
      </div>

      <p className="block-text">Each square is a week. Tap one to see its plan below.</p>
      <div className="ym" role="group" aria-label="Program weeks by month">
        {rows.map((row, i) => (
          <div className="ym-row" key={row.key}>
            <span className="ym-month">
              {row.label}
              {(i === 0 || row.key.endsWith('-01')) && <span className="ym-year tnum"> ’{row.key.slice(2, 4)}</span>}
            </span>
            {row.weeks.map((w) => (
              <button
                key={w.number}
                type="button"
                className="ym-cell"
                data-current={w.number === currentWeek || undefined}
                data-deload={w.isDeload || undefined}
                data-review={w.isReviewWeek || undefined}
                aria-pressed={w.number === selected}
                aria-label={`Week ${w.number}, ${dateRange(w.start, w.end)}. ${describe(w).join(' ')}`}
                onClick={() => setSelected(w.number)}
              >
                <span className="ym-num tnum">{w.number}</span>
                {w.isDeload && <span className="ym-tag">Deload</span>}
                {w.isReviewWeek && <span className="ym-tag">Review</span>}
                {done(w) !== undefined && <span className="ym-done" style={{ width: `${Math.round(done(w)! * 100)}%` }} aria-hidden />}
              </button>
            ))}
          </div>
        ))}
      </div>

      <ul className="ym-key" aria-label="Key">
        <li><i className="sw sw-current" aria-hidden />This week</li>
        <li><i className="sw sw-deload" aria-hidden />Deload</li>
        <li><i className="sw sw-review" aria-hidden />Year review</li>
        {completion && <li><i className="sw sw-done" aria-hidden />Share done</li>}
      </ul>

      <div className="ym-detail" aria-live="polite">
        <p className="ym-detail-h">
          <span className="tight">Week {sel.number}</span>
          <span className="muted tnum">{dateRange(sel.start, sel.end)}</span>
        </p>
        {describe(sel).map((line) => (
          <p key={line} className="ym-detail-line">
            {line.endsWith('% done.') && <span className="ym-pie" style={{ '--share': done(sel) ?? 0 } as CSSProperties} aria-hidden />}
            {line}
          </p>
        ))}
      </div>
    </section>
  );
}
