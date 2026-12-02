import { useMemo, useState } from 'react';
import type { LocalDate } from '../../date/civil';
import type { ProgramCalendar } from '../../date/program';
import type { LoggedSet } from '../../game/stats';
import type { Seed } from '../../seed/schema';
import { Figures } from './BodyMap';
import { REGION_NAME, VOLUME_STEPS, regionSets, volumeStep, type Region } from './regions';

interface Props {
  seed: Seed;
  calendar: ProgramCalendar;
  sets: LoggedSet[];
  today: LocalDate;
}

const num = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 });
const setsWord = (n: number) => `${num.format(n)} ${n === 1 ? 'set' : 'sets'}`;
const KEY = ['None', `1–${VOLUME_STEPS[0]}`, `${VOLUME_STEPS[0] + 1}–${VOLUME_STEPS[1]}`, `${VOLUME_STEPS[1] + 1}–${VOLUME_STEPS[2]}`, `${VOLUME_STEPS[2] + 1}+`];

/** A week's working sets per muscle on the figures, with the busiest muscles listed beside them. */
export function WeekBody({ counts, week, top = 8, empty }: { counts: Map<Region, number>; week: number; top?: number; empty: string }) {
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const label = ranked.length ? `Sets per muscle, week ${week}: ${ranked.map(([r, n]) => `${REGION_NAME[r]} ${num.format(n)}`).join(', ')}` : `No sets logged in week ${week}`;
  return (
    <div className="muscle-week-body">
      <Figures
        className="muscle-week-fig"
        labels
        label={label}
        paint={(r) => {
          const n = counts.get(r) ?? 0;
          return { step: volumeStep(n), title: `${REGION_NAME[r]}: ${setsWord(n)}` };
        }}
      />
      {ranked.length === 0 ? (
        <p className="muscle-week-empty">{empty}</p>
      ) : (
        <ol className="muscle-week-list tnum">
          {ranked.slice(0, top).map(([r, n]) => (
            <li key={r}>
              <span className="muscle-swatch" data-step={volumeStep(n)} aria-hidden />
              <span className="muscle-name">{REGION_NAME[r]}</span>
              <span className="muscle-n">{num.format(n)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function VolumeKey() {
  return (
    <div className="muscle-key" aria-hidden>
      {KEY.map((k, i) => (
        <span key={k}><span className="muscle-swatch" data-step={i} />{k}</span>
      ))}
    </div>
  );
}

/** Working sets per muscle for one week, as a heat map on the body figures with the numbers beside it. */
export function MuscleWeek({ seed, calendar, sets, today }: Props) {
  const current = calendar.weekNumberOf(today) ?? 1;
  const [which, setWhich] = useState<'this' | 'last'>('this');
  const week = which === 'this' ? current : current - 1;
  const musclesOf = useMemo(() => new Map(seed.sessions.flatMap((s) => s.items.map((i) => [i.id, i.muscles ?? []] as const))), [seed]);
  const counts = useMemo(() => regionSets(sets.filter((s) => calendar.weekNumberOf(s.on) === week), musclesOf), [sets, calendar, week, musclesOf]);
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const trained = new Set(counts.keys());
  const untrained = (Object.keys(REGION_NAME) as Region[]).filter((r) => !trained.has(r));
  return (
    <figure className="chart muscle-week">
      <div className="muscle-week-head">
        <figcaption className="chart-title">Sets per muscle</figcaption>
        {current > 1 && (
          <div className="seg seg-sm" role="radiogroup" aria-label="Which week">
            <button type="button" role="radio" className="seg-btn" aria-checked={which === 'this'} onClick={() => setWhich('this')}>This week</button>
            <button type="button" role="radio" className="seg-btn" aria-checked={which === 'last'} onClick={() => setWhich('last')}>Last week</button>
          </div>
        )}
      </div>
      <WeekBody counts={counts} week={week} empty={`Nothing logged ${which === 'this' ? 'yet this week' : 'last week'}.`} />
      <VolumeKey />
      <p className="chart-note">
        {ranked.length > 8 && <>Also: {ranked.slice(8).map(([r, n]) => `${REGION_NAME[r]} ${num.format(n)}`).join(', ')}. </>}
        {untrained.length > 0 && ranked.length > 0 && <>Not trained: {untrained.map((r) => REGION_NAME[r]).join(', ')}. </>}
        Secondary muscles count as half a set.
      </p>
    </figure>
  );
}
