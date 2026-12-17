import { useMemo, useState } from 'react';
import type { LocalDate } from '../date/civil';
import { dayOfMonth, shortMonth } from '../date/format';
import type { ProgramCalendar } from '../date/program';
import { exerciseSeries, weeklyCompletion, weeklyTonnage } from '../game/progress';
import type { LoggedSet } from '../game/stats';
import type { Seed } from '../seed/schema';
import type { WeekState } from '../week/events';
import { ColumnChart } from './charts/ColumnChart';
import { LineChart, type Series } from './charts/LineChart';
import { compactNum } from './charts/useWidth';
import { MuscleWeek } from './body/MuscleWeek';

interface Props {
  seed: Seed;
  calendar: ProgramCalendar;
  state: WeekState;
  sets: LoggedSet[];
  today: LocalDate;
}

const fmt = new Intl.NumberFormat('en-CA');
const short = (d: LocalDate) => `${dayOfMonth(d)} ${shortMonth(d)}`;

/** SPEC 5.6: weekly tonnage and adherence, and per-exercise history. */
export function ProgressSection({ seed, calendar, state, sets, today }: Props) {
  const upTo = Math.max(1, Math.min(calendar.weekNumberOf(today) ?? 1, calendar.weekNumberOf(calendar.review) ?? 1));
  const tonnage = useMemo(() => weeklyTonnage(sets, calendar, upTo), [sets, calendar, upTo]);
  const completion = useMemo(() => weeklyCompletion(seed, calendar, state, today, upTo), [seed, calendar, state, today, upTo]);

  const variants = useMemo(() => {
    const names = new Map<string, string>();
    for (const s of sets) if (!names.has(s.variant)) names.set(s.variant, `${s.exercise} · ${s.variant.endsWith('@home') ? 'Home' : 'Office'}`);
    return [...names].sort((a, b) => a[1].localeCompare(b[1]));
  }, [sets]);
  const [picked, setPicked] = useState<string>();
  const variant = picked && variants.some(([v]) => v === picked) ? picked : variants[0]?.[0];
  const series = variant ? exerciseSeries(state, variant, calendar) : undefined;

  const lines: Series[] = !series
    ? []
    : series.load.some((l) => l > 0)
      ? [
          { name: 'Top set', tone: 'chart-1', values: series.load },
          { name: 'Estimated max', tone: 'chart-2', values: series.e1rm.map((v) => Math.round(v)) },
        ]
      : series.seconds.some((s) => s > 0)
        ? [{ name: 'Longest hold', tone: 'chart-1', values: series.seconds }]
        : [{ name: 'Best set', tone: 'chart-1', values: series.reps }];
  const unit = !series ? '' : series.load.some((l) => l > 0) ? 'lb' : series.seconds.some((s) => s > 0) ? 's' : 'reps';
  const best = series && series.load.some((l) => l > 0) ? { load: Math.max(...series.load), e1: Math.round(Math.max(...series.e1rm)) } : undefined;

  return (
    <section className="block" aria-labelledby="progress-h">
      <h2 id="progress-h" className="block-h">Progress</h2>
      {sets.length === 0 ? (
        <>
          <MuscleWeek seed={seed} calendar={calendar} sets={sets} today={today} locations={state.locations} />
          <p className="chart-empty">Log your first sets and the figures light up muscle by muscle. Weekly totals, completion and each exercise's history appear here too.</p>
        </>
      ) : (
        <>
          <MuscleWeek seed={seed} calendar={calendar} sets={sets} today={today} locations={state.locations} />
          <ColumnChart
            title="Lifted per week, lb"
            data={tonnage.map((t) => ({ key: `w${t.week}`, label: `Week ${t.week}`, tick: `W${t.week}`, value: t.value, valueText: `${fmt.format(t.value)} lb` }))}
            tableHead={['Week', 'Lifted']}
          />
          <ColumnChart
            title="Week completion"
            data={completion.map((c) => ({ key: `w${c.week}`, label: `Week ${c.week}`, tick: `W${c.week}`, value: c.value, valueText: `${Math.round(c.value * 100)}%` }))}
            max={1}
            tickFormat={(n) => `${Math.round(n * 100)}%`}
            tableHead={['Week', 'Done']}
          />
          <label className="field-wide">
            <span className="sheet-label">Exercise</span>
            <select className="select" value={variant} onChange={(e) => setPicked(e.target.value)}>
              {variants.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
            </select>
          </label>
          {series && series.dates.length > 0 && (
            <>
              {best && <p className="block-text tnum">Heaviest set: {best.load} lb. Estimated one-rep max: {compactNum(best.e1)} lb.</p>}
              <LineChart title={unit === 'lb' ? 'Top set and estimated max, lb' : unit === 's' ? 'Longest hold, seconds' : 'Best set, reps'} labels={series.dates.map(short)} series={lines} unit={unit} />
              {unit === 'lb' && <p className="chart-note">Estimated max is the most you could likely lift for one rep, worked out from your weight and reps.</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}
