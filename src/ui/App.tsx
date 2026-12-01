import { useEffect, useState } from 'react';
import { standingFor } from '../config/game';
import { createCalendar } from '../date/program';
import { yearMap } from '../program/yearMap';
import { seed } from '../seed/load';
import { Ascent } from './Ascent';
import { usePref, useToday } from './hooks';
import { RestTimerProvider } from './RestTimer';
import { SettingsScreen } from './SettingsScreen';
import { Standing } from './Standing';
import { WeekScreen } from './WeekScreen';
import { YearMap } from './YearMap';
import './app.css';
import './week.css';

const calendar = createCalendar(seed);
const sprintBlocks = seed.sessions.flatMap((s) => s.items).find((i) => i.type === 'sprint')?.blocks ?? [];
const year = yearMap(calendar, sprintBlocks);

const TABS = [
  { id: 'week', label: 'This week' },
  { id: 'ascent', label: 'Ascent' },
  { id: 'year', label: 'Year' },
  { id: 'settings', label: 'Settings' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const tabFromHash = (): Tab => TABS.find((t) => `#${t.id}` === location.hash)?.id ?? 'week';

/** XP comes from the log in M3. `?xp=` previews any standing until then. */
function resolveXp(): number {
  const xp = Number(new URLSearchParams(location.search).get('xp'));
  return Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
}

export function App() {
  const today = useToday(calendar.timeZone);
  const [restOn, setRestOn] = usePref('restTimer', seed.program.rest_timer_default);
  const [hapticsOn, setHapticsOn] = usePref('haptics', seed.program.haptics_default);
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const standing = standingFor(resolveXp());
  const weekNo = calendar.weekNumberOf(today) ?? 1;

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const go = (t: Tab) => {
    history.replaceState(null, '', t === 'week' ? location.pathname + location.search : `#${t}`);
    setTab(t);
    scrollTo(0, 0);
  };

  return (
    <RestTimerProvider enabled={restOn}>
      <main className="shell">
        {tab === 'week' && (
          <WeekScreen seed={seed} calendar={calendar} today={today} standing={standing} lastWeek={year.length} onOpenAscent={() => go('ascent')} />
        )}
        {tab === 'ascent' && (
          <>
            <header className="wk-head"><h1 className="head-title tight">Ascent</h1></header>
            <Standing s={standing} />
            <Ascent s={standing} />
          </>
        )}
        {tab === 'year' && (
          <>
            <header className="wk-head">
              <h1 className="head-title tight">The year</h1>
              <p className="head-meta tnum">{calendar.daysUntilReview(today)} days to your year review</p>
            </header>
            <YearMap weeks={year} currentWeek={weekNo} deload={seed.program.deload} reviewDate={calendar.review} />
          </>
        )}
        {tab === 'settings' && (
          <SettingsScreen seed={seed} today={today} prefs={{ restOn, setRestOn, hapticsOn, setHapticsOn }} />
        )}
      </main>

      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="tab" aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </RestTimerProvider>
  );
}
