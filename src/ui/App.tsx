import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { celebrationFor, godForLevel, standingFor, type Celebration as Kind } from '../config/game';
import { createCalendar } from '../date/program';
import { badges as allBadges } from '../game/badges';
import { lifetime, loggedSets, sprintTimes } from '../game/stats';
import { computeGame } from '../game/xp';
import { yearMap } from '../program/yearMap';
import { seed } from '../seed/load';
import { foldEvents } from '../week/events';
import { countingFrom, isWarmUp } from '../week/season';
import { withEquipment, withProgram } from '../seed/equipment';
import { prescriptionAt } from '../seed/variants';
import { AscentScreen } from './AscentScreen';
import { YearReview } from './YearReview';
import { CheckIn } from './CheckIn';
import { summarizeYear } from '../game/yearReview';
import { weeklyCompletion } from '../game/progress';
import { checkInSeries } from '../game/checkins';
import { ProgressSection } from './ProgressSection';
import { Celebration } from './Celebration';
import { useAllEvents, usePref, useToday } from './hooks';
import { RestTimerProvider } from './RestTimer';
import { installUpdate, useUpdateReady } from './platform';
import { transition, type NavKind } from './transition';
import { Calendar, Gear, Grid, MetalDefs, Summit } from './Icons';
import { SettingsScreen } from './SettingsScreen';
import { WeekScreen } from './WeekScreen';
import type { WeekFacts } from './WeekDetail';
import { YearMap } from './YearMap';
import { Olympus } from './Olympus';
import './app.css';
import './week.css';
import './game.css';
import '../styles/theme.css';
import '../styles/controls.css';
import { TopLayer } from './TopLayer';
import { Face } from './Medals';
import { useCloudSync } from './useCloudSync';
import { SyncSection } from './SyncSection';
import '../styles/transitions.css';
import '../styles/myth.css';
import '../styles/dusk.css';
import '../styles/tiles.css';
import '../styles/laurel.css';
import '../styles/plaque.css';

/** An empty log: what the year has counted before its first day. */
const NOTHING = foldEvents([]);
const ITEM_NAMES = new Map(seed.sessions.flatMap((x) => x.items.map((i) => [i.id, i.exercise] as const)));
const sprintBlocks = seed.sessions.flatMap((s) => s.items).find((i) => i.type === 'sprint')?.blocks ?? [];

const TABS = [
  { id: 'week', label: 'This week', icon: Calendar },
  { id: 'ascent', label: 'Ascent', icon: Summit },
  { id: 'year', label: 'Year', icon: Grid },
  { id: 'settings', label: 'Settings', hash: 'prefs', icon: Gear },
] as const;
type Tab = (typeof TABS)[number]['id'];

/** The address fragment for a tab. Settings uses #prefs (#settings is reserved where the demo is hosted). */
const hashOf = (t: (typeof TABS)[number]) => ('hash' in t ? t.hash : t.id);
const tabFromHash = (): Tab => TABS.find((t) => `#${hashOf(t)}` === location.hash)?.id ?? 'week';
const params = new URLSearchParams(location.search);
/** Previews for demos and screenshots: `?xp=` sets the XP total, `?celebrate=` plays a celebration on load. */
const previewXp = Number(params.get('xp')) || undefined;
const previewCelebration = (['level_up', 'ascension', 'summit'] as const).find((k) => k === params.get('celebrate'));
/** `?frame=ms` holds one frame of the previewed celebration. */
const previewFrame = params.has('frame') ? Number(params.get('frame')) : undefined;

/** Highest level celebrated on this device, per archive and per program start, so a fresh start celebrates again. */
const celebratedKey = (archivedAt?: number) => `pantheon.celebratedLevel.${archivedAt ?? seed.program.start_date}`;
const readCelebrated = (key: string) => {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : undefined;
  } catch {
    return undefined;
  }
};
const writeCelebrated = (key: string, v: number) => {
  try {
    localStorage.setItem(key, String(v));
  } catch {
    /* no storage: celebrations may repeat */
  }
};

export function App() {
  const today = useToday(seed.program.timezone);
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [restOn, setRestOn] = usePref('restTimer', seed.program.rest_timer_default);
  const [hapticsOn, setHapticsOn] = usePref('haptics', seed.program.haptics_default);
  const [flashes, setFlashes] = usePref('flashes', true);
  // Casey's plaque reference (heavy Greek-key frames) against his later mockups (fine frames): the mockups are the default.
  const [plaques, setPlaques] = usePref('plaqueButtons', false);
  useEffect(() => void document.documentElement.toggleAttribute('data-plaque', plaques), [plaques]);
  const [restSound, setRestSound] = usePref('restSound', true);
  const [weighIn, setWeighIn] = usePref('weighInPrompt', seed.program.notifications.weigh_in_prompt.in_app_card);
  const events = useAllEvents();
  const sync = useCloudSync(events?.length);
  const updateReady = useUpdateReady();

  const state = useMemo(() => foldEvents(events ?? [], countingFrom(seed.program, today)), [events, today]);
  /** What the year counts: nothing until the program's first day. */
  const counted = isWarmUp(seed.program, today) ? NOTHING : state;
  // The program with Casey's settings applied: equipment (micro-plates, office steps) and deload rhythm.
  const program = useMemo(() => withProgram(withEquipment(seed, state.equipment), state.program), [state.equipment, state.program]);
  const calendar = useMemo(() => createCalendar(program), [program]);
  const year = useMemo(() => yearMap(calendar, sprintBlocks), [calendar]);
  /** The week picked on the year screen, on the climb or the grid; this week until one is tapped. */
  const [pickedWeek, setPickedWeek] = useState<number>();
  const game = useMemo(() => computeGame(program, calendar, counted, today), [program, counted, today]);
  const sets = useMemo(() => loggedSets(seed, counted), [counted]);
  const xp = previewXp ?? game.total;
  const standing = standingFor(xp);
  const weekNo = calendar.weekNumberOf(today) ?? 1;
  // What the year screen says about any week; only worked out while that screen is open.
  const weekFacts: WeekFacts | undefined = tab !== 'year' ? undefined : {
    currentWeek: weekNo,
    deload: seed.program.deload,
    reviewDate: calendar.review,
    completion: new Map(weeklyCompletion(seed, calendar, counted, today, Math.min(weekNo, year.length)).map((c) => [c.week, c.value])),
  };

  // XP flash: show what an action just earned.
  const prevXp = useRef<number>();
  const [gain, setGain] = useState<{ n: number; id: number }>();
  useEffect(() => {
    if (events === undefined) return;
    if (prevXp.current !== undefined && xp > prevXp.current) setGain({ n: xp - prevXp.current, id: Date.now() });
    prevXp.current = xp;
  }, [xp, events]);
  useEffect(() => {
    if (!gain) return;
    const t = setTimeout(() => setGain(undefined), 1400);
    return () => clearTimeout(t);
  }, [gain]);

  // A new personal record: name the exercise for a few seconds.
  const prevPrs = useRef<Set<string>>();
  const [newPr, setNewPr] = useState<{ name: string; id: number }>();
  useEffect(() => {
    if (events === undefined) return;
    const keys = new Set(game.prs.map((p) => `${p.variant}|${p.on}`));
    const before = prevPrs.current;
    prevPrs.current = keys;
    if (!before) return;
    const fresh = game.prs.find((p) => !before.has(`${p.variant}|${p.on}`));
    if (!fresh) return;
    const [itemId, location] = fresh.variant.split('@') as [string, 'home' | 'office'];
    const item = program.sessions.flatMap((s) => s.items).find((i) => i.id === itemId);
    setNewPr({ name: item ? prescriptionAt(item, location).exercise : itemId, id: Date.now() });
  }, [game.prs, events, program]);
  useEffect(() => {
    if (!newPr) return;
    const t = setTimeout(() => setNewPr(undefined), 4000);
    return () => clearTimeout(t);
  }, [newPr]);

  // Celebrate each new level once per device. Dropping a level (un-checking) never replays one.
  const [celebration, setCelebration] = useState<{ kind: Exclude<Kind, 'none'>; level: number }>();
  useEffect(() => {
    if (events === undefined) return;
    if (previewCelebration) {
      const level = previewCelebration === 'summit' ? 35 : previewCelebration === 'ascension' ? 10 : 6;
      setCelebration({ kind: previewCelebration, level });
      return;
    }
    const key = celebratedKey(state.archivedAt);
    const seen = readCelebrated(key) ?? (state.archivedAt ? 1 : undefined);
    if (seen === undefined) return writeCelebrated(key, standing.level);
    if (standing.level > seen) {
      const kind = celebrationFor(seen, standing.level);
      if (kind !== 'none') setCelebration({ kind, level: standing.level });
      writeCelebrated(key, standing.level);
    }
  }, [standing.level, events, state.archivedAt]);
  const endCelebration = useCallback(() => setCelebration(undefined), []);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  /** Tabs drop in from above; the god chip morphs into the Ascent card. */
  const go = (t: Tab, kind: NavKind = 'drop') => {
    if (t === tab) return scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', t === 'week' ? location.pathname + location.search : `#${hashOf(TABS.find((x) => x.id === t)!)}`);
    void transition(kind, () => {
      setTab(t);
      scrollTo(0, 0);
    });
  };

  return (
    <RestTimerProvider enabled={restOn} sound={restSound}>
      <main className="shell">
        {import.meta.env.VITE_DEMO && (
          <p className="demo-note">Demo with sample history, pinned to Wednesday 24 February 2027. Nothing here is your real data.</p>
        )}
        {tab === 'week' && (
          <WeekScreen
            seed={program}
            calendar={calendar}
            today={today}
            events={events}
            standing={standing}
            game={game}
            sets={sets}
            weighIn={weighIn}
            lastWeek={year.length}
            onOpenAscent={() => go('ascent', 'morph')}
          />
        )}
        {tab === 'ascent' && (
          <AscentScreen
            standing={standing}
            life={lifetime(sets, game)}
            badges={allBadges(sets, game, sprintTimes(counted), ITEM_NAMES)}
            events={game.events}
            progress={
              <>
                <ProgressSection seed={seed} calendar={calendar} state={counted} sets={sets} today={today} />
                <CheckIn points={checkInSeries(state)} today={today} week={weekNo} variant="section" />
              </>
            }
          />
        )}
        {weekFacts && (
          <>
            <header className="wk-head">
              <h1 className="head-title tight">The year</h1>
            </header>
            <YearReview
              summary={summarizeYear(seed, calendar, counted, game, sets, today)}
              unlocked={calendar.isYearReviewUnlocked(today)}
              daysLeft={calendar.daysUntilReview(today)}
              opens={calendar.review}
              today={today}
              climb={<Olympus weeks={year} facts={weekFacts} outcomes={new Map(game.weeks.map((w) => [w.week, w.outcome]))} selected={pickedWeek ?? weekNo} onSelect={setPickedWeek} />}
            />
            <YearMap weeks={year} facts={weekFacts} selected={pickedWeek ?? weekNo} onSelect={setPickedWeek} />
          </>
        )}
        {tab === 'settings' && (
          <SettingsScreen seed={program} today={today} week={weekNo} archivedAt={state.archivedAt} sync={<SyncSection state={sync.state} signIn={() => void sync.signIn()} signOut={() => void sync.signOut()} syncNow={() => void sync.syncNow()} />} prefs={{ restOn, setRestOn, restSound, setRestSound, hapticsOn, setHapticsOn, flashes, setFlashes, weighIn, setWeighIn, plaques, setPlaques }} />
        )}
      </main>

      {updateReady && (
        <div className="update-bar" role="status">
          <p>A new version of Pantheon is ready.</p>
          <button type="button" className="btn-primary" onClick={installUpdate}>Update now</button>
        </div>
      )}

      {gain && (
        <TopLayer key={gain.id} className="xp-gain tnum">+{gain.n} XP</TopLayer>
      )}

      {newPr && (
        <TopLayer key={newPr.id} className="pr-toast" role="status">
          <Face id="pr" earned />
          <span className="pr-toast-text"><span className="pr-toast-h">New personal record</span><span>{newPr.name}</span></span>
        </TopLayer>
      )}

      {celebration && (
        <Celebration kind={celebration.kind} level={celebration.level} god={godForLevel(celebration.level)} flashes={flashes} onDone={endCelebration} frameAt={previewCelebration ? previewFrame : undefined} />
      )}

      <MetalDefs />
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="tab" title={t.label} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
            <t.icon />
            <span className="sr-only">{t.label}</span>
          </button>
        ))}
      </nav>
    </RestTimerProvider>
  );
}
