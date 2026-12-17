import { useEffect, useMemo, useRef, useState } from 'react';
import type { LocalDate } from '../../date/civil';
import type { ProgramCalendar } from '../../date/program';
import type { LoggedSet } from '../../game/stats';
import type { Location, Seed } from '../../seed/schema';
import { locationKey } from '../../week/events';
import { planWeek } from '../../week/plan';
import { Figures } from './BodyMap';
import { MusclePanel } from './MusclePanel';
import { exercisesFor } from './exercises';
import { REGION_NAME, VOLUME_STEPS, regionSets, volumeStep, type Region } from './regions';

interface Props {
  seed: Seed;
  calendar: ProgramCalendar;
  sets: LoggedSet[];
  today: LocalDate;
  /** Where each session was done, keyed by locationKey(week, sessionId). */
  locations: ReadonlyMap<string, Location>;
}

const REGIONS = Object.keys(REGION_NAME) as Region[];
/** After a pick, scroll only until this much of the exercise list shows above the bottom of the screen, so the statues stay in view. */
const PANEL_PEEK_PX = 300;
const num = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 });
const setsWord = (n: number) => `${num.format(n)} ${n === 1 ? 'set' : 'sets'}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const KEY = ['None', `1–${VOLUME_STEPS[0]}`, `${VOLUME_STEPS[0] + 1}–${VOLUME_STEPS[1]}`, `${VOLUME_STEPS[1] + 1}–${VOLUME_STEPS[2]}`, `${VOLUME_STEPS[2] + 1}+`];

type Ranked = readonly (readonly [Region, number])[];
const rank = (counts: Map<Region, number>): Ranked => [...counts].sort((a, b) => b[1] - a[1]);
const figureLabel = (ranked: Ranked, week: number) =>
  ranked.length ? `Sets per muscle, week ${week}: ${ranked.map(([r, n]) => `${REGION_NAME[r]} ${num.format(n)}`).join(', ')}` : `No sets logged in week ${week}`;
const paintWeek = (counts: Map<Region, number>) => (r: Region) => {
  const n = counts.get(r) ?? 0;
  return { step: volumeStep(n), title: `${REGION_NAME[r]}: ${setsWord(n)}` };
};

function RankedList({ ranked }: { ranked: Ranked }) {
  return (
    <ol className="muscle-week-list tnum">
      {ranked.map(([r, n]) => (
        <li key={r}>
          <span className="muscle-swatch" data-step={volumeStep(n)} aria-hidden />
          <span className="muscle-name">{REGION_NAME[r]}</span>
          <span className="muscle-n">{num.format(n)}</span>
        </li>
      ))}
    </ol>
  );
}

/** A week's working sets per muscle on the figures, with the busiest muscles listed beside them. */
export function WeekBody({ counts, week, top = 8, empty }: { counts: Map<Region, number>; week: number; top?: number; empty: string }) {
  const ranked = rank(counts);
  return (
    <div className="muscle-week-body">
      <Figures className="muscle-week-fig" labels label={figureLabel(ranked, week)} paint={paintWeek(counts)} />
      {ranked.length === 0 ? <p className="muscle-week-empty">{empty}</p> : <RankedList ranked={ranked.slice(0, top)} />}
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

/**
 * Working sets per muscle for one week, as a heat map on the body figures with the numbers under it.
 * Tapping a muscle (or choosing it from the list) shows every exercise in the program that trains it.
 */
export function MuscleWeek({ seed, calendar, sets, today, locations }: Props) {
  const current = calendar.weekNumberOf(today) ?? 1;
  const [which, setWhich] = useState<'this' | 'last'>('this');
  const [picked, setPicked] = useState<Region>();
  const panel = useRef<HTMLDivElement>(null);
  const week = which === 'this' ? current : current - 1;
  const when = which === 'this' ? 'this week' : 'last week';
  const musclesOf = useMemo(() => new Map(seed.sessions.flatMap((s) => s.items.map((i) => [i.id, i.muscles ?? []] as const))), [seed]);
  const inWeek = useMemo(() => sets.filter((s) => calendar.weekNumberOf(s.on) === week), [sets, calendar, week]);
  const counts = useMemo(() => regionSets(inWeek, musclesOf), [inWeek, musclesOf]);
  const logged = useMemo(() => {
    const out = new Map<string, number>();
    for (const s of inWeek) out.set(s.itemId, (out.get(s.itemId) ?? 0) + 1);
    return out;
  }, [inWeek]);
  const plan = useMemo(() => planWeek(seed, calendar, week, (id) => locations.get(locationKey(week, id))), [seed, calendar, week, locations]);
  const ranked = rank(counts);
  const untrained = REGIONS.filter((r) => !counts.has(r));

  useEffect(() => {
    const below = (panel.current?.getBoundingClientRect().top ?? 0) - (window.innerHeight - PANEL_PEEK_PX);
    if (picked && below > 0) window.scrollBy({ top: below, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [picked]);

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
      <Figures
        className="muscle-week-fig muscle-week-statues"
        labels
        label={figureLabel(ranked, week)}
        paint={paintWeek(counts)}
        picked={picked}
        onPick={(r) => setPicked((was) => (was === r ? undefined : r))}
      />
      <label className="muscle-pick">
        <span className="sheet-label">Exercises for a muscle</span>
        <select className="select" value={picked ?? ''} onChange={(e) => setPicked((e.target.value || undefined) as Region | undefined)}>
          <option value="">Tap a muscle or choose here</option>
          {REGIONS.map((r) => <option key={r} value={r}>{cap(REGION_NAME[r])}</option>)}
        </select>
      </label>
      <div ref={panel} className="muscle-panel-slot">
        {picked && (
          <MusclePanel
            name={cap(REGION_NAME[picked])}
            total={counts.has(picked) ? `${setsWord(counts.get(picked)!)} ${when}` : `No sets ${which === 'this' ? 'yet this week' : 'last week'}`}
            sessions={exercisesFor(plan, picked, calendar.isDeload(week))}
            logged={logged}
            onClose={() => setPicked(undefined)}
          />
        )}
      </div>
      {ranked.length === 0 ? <p className="muscle-week-empty">Nothing logged {which === 'this' ? 'yet this week' : 'last week'}.</p> : <RankedList ranked={ranked} />}
      <VolumeKey />
      <p className="chart-note">
        {untrained.length > 0 && ranked.length > 0 && <>Not trained: {untrained.map((r) => REGION_NAME[r]).join(', ')}. </>}
        Secondary muscles count as half a set.
      </p>
    </figure>
  );
}
