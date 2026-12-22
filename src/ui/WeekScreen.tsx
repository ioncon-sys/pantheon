import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { diffDays, isoWeekday, type LocalDate } from '../date/civil';
import { dateRange, dayOfMonth, fullDate, shortMonth, shortWeekday } from '../date/format';
import type { ProgramCalendar } from '../date/program';
import type { Area, Seed } from '../seed/schema';
import type { Standing } from '../config/game';
import { foldEvents, locationKey } from '../week/events';
import { countingFrom, isWarmUp } from '../week/season';
import { planWeek } from '../week/plan';
import { homeView, isPending, leadSessionId, SECTION_ORDER, type Filter, type ItemView, type SectionId, type SessionView } from '../week/views';
import { backToBackWarnings, recoveryWarnings } from '../week/warnings';
import { historyFor, targetFor, variantInfo, type VariantInfo } from '../week/targets';
import type { LoggedSession, Target } from '../engine/progression';
import { SetLogger, type LoggerItem } from './SetLogger';
import { HabitStrip } from './HabitStrip';
import { Collapse } from './Collapse';
import { SessionRunner } from './SessionRunner';
import { WeekDrawer } from './WeekDrawer';
import { lockIn, transition } from './transition';
import { backUp, isInstalled, isIos, lastBackup } from './platform';
import { backupDue } from '../week/backup';
import { localDateAt } from '../date/zone';
import { PassSheet } from './PassSheet';
import { excusedDays, longInjury, weekSaved } from '../week/pass';
import { CheckIn } from './CheckIn';
import { checkInSeries } from '../game/checkins';
import { ReviewSheet } from './ReviewSheet';
import { reviewWeek, type WeekReview } from '../week/review';
import type { LoggedSet } from '../game/stats';
import { usePref } from './hooks';
import type { PantheonEvent } from '../week/events';
import type { GameState } from '../game/xp';
import { multiplierFor } from '../game/xp';
import { Back, ChevronDown, ChevronLeft, ChevronRight, Flame, Scroll, Shield, Tick } from './Icons';
import { reset } from './actions';
import { Welcome } from './Welcome';
import { Face } from './Medals';
import { TopLayer } from './TopLayer';
import { regionSets } from './body/regions';
import type { ItemPlan } from '../week/plan';
import { Emblem } from './Emblem';
import { ItemSheet } from './ItemSheet';
import { Ring } from './Ring';
import { SessionGroup } from './SessionGroup';

interface Props {
  seed: Seed;
  calendar: ProgramCalendar;
  today: LocalDate;
  standing: Standing;
  events: PantheonEvent[] | undefined;
  game: GameState;
  sets: LoggedSet[];
  lastWeek: number;
  onOpenAscent: () => void;
}

const SECTION_TITLE: Record<SectionId, string> = {
  overdue: 'Overdue',
  today: 'Today',
  upcoming: 'Coming up',
  missed: 'Missed',
  done: 'Done',
};

const AREAS: { area: Area | undefined; label: string }[] = [
  { area: undefined, label: 'Full body' },
  { area: 'upper', label: 'Upper' },
  { area: 'lower', label: 'Lower' },
  { area: 'core', label: 'Core' },
];

const shortName = (name: string) => name.split(' + ')[0]!;
const WEIGH_DAY = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 7 } as const;

export interface ItemExtras {
  info: VariantInfo;
  target?: Target;
  history: LoggedSession[];
  /** Pounds lost if the item was missed or skipped. */
  lostLb?: number;
}

export function WeekScreen({ seed, calendar, today, standing, events, game, sets, lastWeek, onOpenAscent }: Props) {
  const currentWeek = Math.min(lastWeek, calendar.weekNumberOf(today) ?? 1);
  const [weekNo, setWeekNo] = useState(currentWeek);
  const [filter, setFilter] = useState<Filter>({ kind: 'all' });
  const [area, setArea] = useState<Area>();
  const [showOpen, setShowOpen] = useState(false);
  const [leftOnly, setLeftOnly] = usePref('leftOnly', false);
  const [menu, setMenu] = useState<{ item: ItemView; session: SessionView }>();
  const [logging, setLogging] = useState<LoggerItem>();
  const [runnerId, setRunnerId] = useState<string>();
  const [undo, setUndo] = useState<{ plan: ItemPlan; at: number }>();
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(undefined), 5000);
    return () => clearTimeout(t);
  }, [undo]);
  const [review, setReview] = useState<WeekReview>();
  const [dismissed, setDismissed] = usePref<number>('reviewDismissed', 0);
  const [weighSkipped, setWeighSkipped] = usePref<string>('weighInSkipped', '');
  const [passOpen, setPassOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [openSections, setOpenSections] = useState<Partial<Record<SectionId, boolean>>>({});
  /** Workout cards opened or closed by hand. Untouched, today's is open and the rest are folded. */
  const [openCards, setOpenCards] = useState<Record<string, boolean>>({});
  /** The week slides sideways to its neighbour and locks into place; the drawer closes as you go. */
  const titleRef = useRef<HTMLHeadingElement>(null);
  const goWeek = (n: number) => {
    if (n === weekNo) return setDrawer(false);
    void transition(n > weekNo ? 'next' : 'prev', () => {
      setWeekNo(n);
      setDrawer(false);
    }).then(() => lockIn(titleRef.current));
  };
  const calendarWeeks = Array.from({ length: lastWeek }, (_, i) => calendar.week(i + 1));
  const [installDismissed, setInstallDismissed] = usePref('installHintDismissed', false);
  const [welcomed, setWelcomed] = usePref('welcomed', false);
  const [backupSnoozed, setBackupSnoozed] = usePref<string>('backupSnoozed', '');
  const [backedUp, setBackedUp] = useState(lastBackup());

  const warmUp = isWarmUp(seed.program, today);
  const state = foldEvents(events ?? [], countingFrom(seed.program, today));
  const plan = planWeek(seed, calendar, weekNo, (id) => state.locations.get(locationKey(weekNo, id)));
  /** The whole week, whatever is being shown: workout mode, "rest of this session" and counts use it. */
  const full = homeView(plan, state, today, { kind: 'all' });
  const fullSessions = full.sections.flatMap((x) => x.sessions);
  const narrowed = leftOnly && !full.weekEnded;
  const computed = homeView(plan, state, today, filter, { area, leftOnly: narrowed });
  // A session finished while you're looking stays where it was (with its stamp) until you leave,
  // instead of jumping into the folded "Done" list under your thumb.
  const lastSection = useRef(new Map<string, SectionId>());
  const sticky = useRef(new Map<string, SectionId>());
  const stickyId = (x: SessionView) => `${weekNo}:${area ?? 'all'}:${x.plan.template.id}`;
  for (const sec of events === undefined ? [] : computed.sections) {
    for (const x of sec.sessions) {
      const id = stickyId(x);
      const before = lastSection.current.get(id);
      if (sec.id === 'done' && before && before !== 'done' && !sticky.current.has(id)) sticky.current.set(id, before);
      if (sec.id !== 'done') sticky.current.delete(id);
      lastSection.current.set(id, sticky.current.get(id) ?? sec.id);
    }
  }
  const view = {
    ...computed,
    sections: SECTION_ORDER
      .map((id) => ({
        id,
        sessions: computed.sections.flatMap((x) => x.sessions).filter((x) => (sticky.current.get(stickyId(x)) ?? x.section) === id),
      }))
      .filter((x) => x.sessions.length),
  };
  const leadId = leadSessionId(view);
  // With nothing filtered, today's workout and anything overdue lead the screen. Once a session or
  // body area is picked, every result sits under the Showing bar that picked it.
  const leads = (id: SectionId) => !view.weekEnded && filter.kind === 'all' && !area && (id === 'today' || id === 'overdue');
  const overdueCount = fullSessions.filter((x) => x.section === 'overdue').length;
  const warnings = view.weekEnded ? [] : [...recoveryWarnings(plan, state, today), ...backToBackWarnings(plan, state, today)];
  const readOnly = view.weekEnded;

  const extrasCache = new Map<string, ItemExtras>();
  const extras = (v: ItemView): ItemExtras => {
    const hit = extrasCache.get(v.plan.key);
    if (hit) return hit;
    const session = plan.sessions.find((x) => x.template.id === v.plan.sessionId)!;
    const info = variantInfo(v.plan, session, seed);
    const e = {
      info,
      target: targetFor(v.plan, info, state, seed, calendar, today),
      history: historyFor(state, info.variant, Infinity, calendar),
      lostLb: game.lost.find((l) => l.key === v.plan.key)?.lb,
    };
    extrasCache.set(v.plan.key, e);
    return e;
  };
  const loggerItem = (v: ItemView, pairsWithNext: boolean): LoggerItem => {
    const e = extras(v);
    const before = e.history.filter((h) => h.week < v.plan.week);
    return { plan: v.plan, info: e.info, target: e.target, pairsWithNext, previous: before.at(-1)?.sets, existing: v.record.log?.sets, isDeload: plan.week.isDeload };
  };
  const openLogger = (v: ItemView, pairsWithNext: boolean) => setLogging(loggerItem(v, pairsWithNext));
  // Workout mode follows the live session, so checks made in it show straight away.
  const running = runnerId ? fullSessions.find((x) => x.plan.template.id === runnerId) : undefined;

  const filters: { f: Filter; label: string }[] = [
    { f: { kind: 'all' }, label: 'All' },
    { f: { kind: 'today' }, label: 'Today' },
    ...seed.sessions.map((s) => ({ f: { kind: 'session', sessionId: s.id } as Filter, label: shortName(s.name) })),
  ];
  const injury = weekNo === currentWeek ? longInjury(state, today) : undefined;
  const showInstall = weekNo === currentWeek && !installDismissed && isIos() && !isInstalled();
  const firstAt = events?.length ? Math.min(...events.map((e) => e.at)) : undefined;
  // With cloud sync done in the last two weeks, the cloud already holds a copy: no nagging.
  const syncedRecently = (() => {
    try {
      return Date.now() - Number(localStorage.getItem('pantheon.sync.last') ?? 0) < 14 * 86_400_000;
    } catch {
      return false;
    }
  })();
  const showBackup =
    weekNo === currentWeek &&
    !syncedRecently &&
    backupDue(today, events?.length ?? 0, firstAt === undefined ? undefined : localDateAt(new Date(firstAt), calendar.timeZone), backedUp, (backupSnoozed || undefined) as LocalDate | undefined);
  const saved = weekNo === currentWeek && view.week.ratio === 1 && isoWeekday(today) >= 6 && weekSaved(seed, calendar, events ?? [], weekNo);
  const openCount = fullSessions.flatMap((x) => x.items).filter(isPending).length;
  const fridayCheck = weekNo === currentWeek && seed.program.notifications.friday_check && isoWeekday(today) === 5 && filter.kind === 'all' && view.week.ratio < 1;

  // The review covers the week on screen once it has ended, otherwise the week before it.
  const reviewNo = view.weekEnded ? weekNo : weekNo - 1;
  const reviewCounts = useMemo(() => {
    if (!review) return undefined;
    const musclesOf = new Map(seed.sessions.flatMap((s) => s.items.map((i) => [i.id, i.muscles ?? []] as const)));
    return regionSets(sets.filter((x) => calendar.weekNumberOf(x.on) === review.week), musclesOf);
  }, [review, seed, sets, calendar]);
  const openReview = () => reviewNo >= 1 && setReview(reviewWeek(seed, calendar, state, game, sets, reviewNo, today));
  const mondayCard = weekNo === currentWeek && isoWeekday(today) === 1 && currentWeek > 1 && dismissed !== currentWeek - 1;
  // Picking moves today's workout above or below the Showing bar, so the bar is brought back under the thumb.
  const showingAt = useRef<HTMLDivElement>(null);
  const shown = useRef({ filter, area });
  useLayoutEffect(() => {
    if (shown.current.filter === filter && shown.current.area === area) return;
    shown.current = { filter, area };
    showingAt.current?.scrollIntoView({ block: 'start' });
  }, [filter, area]);
  const same = (a: Filter, b: Filter) => a.kind === b.kind && (a.kind !== 'session' || (b.kind === 'session' && a.sessionId === b.sessionId));
  const scope =
    filter.kind === 'all' ? 'this week' : filter.kind === 'today' ? 'today' : `in ${seed.sessions.find((x) => x.id === filter.sessionId)?.name}`;
  const areaName = area ? `${area === 'core' ? 'core' : `${area} body`} ` : '';
  const restNote = seed.weekly_schedule.find((d) => d.weekday === isoWeekday(today))?.rest_note;
  const upcoming = plan.sessions.filter((s) => s.scheduledDate > today);

  const section = (sec: { id: SectionId; sessions: SessionView[] }) => {
    const body = sec.sessions.map((s) => {
      const picked = filter.kind === 'session';
      const cardId = `${picked ? 'picked' : 'list'}:${weekNo}:${s.plan.template.id}`;
      const cardOpen = openCards[cardId] ?? (picked || s.plan.scheduledDate === today);
      return (
      <SessionGroup
        key={cardId}
        s={s}
        open={cardOpen}
        onToggle={() => setOpenCards({ ...openCards, [cardId]: !cardOpen })}
        today={today}
        isDeload={plan.week.isDeload}
        readOnly={readOnly}
        warnings={warnings.filter((w) => w.then === s.plan.template.name)}
        onMenu={(item, session) => setMenu({ item, session })}
        extras={extras}
        onLog={openLogger}
        onStart={() => void transition('drop', () => setRunnerId(s.plan.template.id))}
        lead={s.plan.template.id === leadId}
        onChecked={(p) => setUndo({ plan: p, at: Date.now() })}
      />
      );
    });
    // Overdue and Done are dropdowns, unless one session was picked: then it is simply shown.
    const foldable = filter.kind !== 'session' && !view.weekEnded && (sec.id === 'overdue' || (sec.id === 'done' && filter.kind === 'all'));
    const isOpen = openSections[sec.id] ?? false;
    return (
      <section key={sec.id} className="section" data-id={sec.id}>
        {foldable ? (
          <>
            <h2>
              <button type="button" className="section-h fold-btn" aria-expanded={isOpen} aria-controls={`${sec.id}-list`} onClick={() => setOpenSections({ ...openSections, [sec.id]: !isOpen })}>
                <span>{SECTION_TITLE[sec.id]} <span className="tnum">({sec.sessions.length})</span></span>
                <span className="fold-label">{isOpen ? 'Hide' : 'Show'}</span>
                <span className="disclose" aria-hidden><ChevronDown /></span>
              </button>
            </h2>
            <Collapse open={isOpen} id={`${sec.id}-list`}>{body}</Collapse>
          </>
        ) : (
          <>
            <h2 className="section-h">{SECTION_TITLE[sec.id]}</h2>
            {body}
          </>
        )}
      </section>
    );
  };

  return (
    <>
      <header className="wk-head">
        <div className="wk-row">
          <div className="wk-nav">
            <button type="button" className="icon-btn" aria-label="Previous week" disabled={weekNo <= 1} onClick={() => goWeek(weekNo - 1)}><ChevronLeft /></button>
            <h1 ref={titleRef} className="head-title tight" data-warm-up={warmUp || undefined}>
              <button type="button" className="week-title-btn" aria-expanded={drawer} aria-controls="week-drawer" onClick={() => setDrawer(!drawer)}>
                {warmUp ? 'Warm-up' : `Week ${weekNo}`}
              </button>
            </h1>
            <button type="button" className="icon-btn" aria-label="Next week" disabled={weekNo >= lastWeek} onClick={() => goWeek(weekNo + 1)}><ChevronRight /></button>
          </div>
          <span className="wk-rule" aria-hidden />
          <Ring ratio={view.week.ratio} label="Week done" />
        </div>
        <p className="head-meta tnum">
          <span className="head-today">{shortWeekday(today)} {dayOfMonth(today)} {shortMonth(today)}</span>
          <span> · {warmUp ? `Week 1 is ${dateRange(plan.week.start, plan.week.end)}` : dateRange(plan.week.start, plan.week.end)}</span>
          {plan.week.isDeload && <> · <span className="deload-word">Deload week</span></>}
          {!view.weekEnded && <span> · {view.minutesLeft > 0 ? `${view.minutesLeft} min ${areaName}left ${scope}` : `no ${areaName || 'work '}left ${scope}`}</span>}
          {overdueCount > 0 && <span className="overdue-word">{overdueCount} overdue</span>}
        </p>
        <div className="head-status">
          <button type="button" className="god-chip" style={{ viewTransitionName: 'god-standing' }} onClick={onOpenAscent} aria-label={`${standing.god.name}, level ${standing.level}, ${Math.round((standing.intoLevel / standing.levelSpan) * 100)}% to level ${standing.level + 1}. Open Ascent`}>
            <span className="god-chip-mark"><Emblem god={standing.god.id} size={32} /></span>
            <span className="god-chip-body">
              <span className="god-chip-text"><span className="god-name">{standing.god.name}</span><span className="tnum">Level {standing.level}</span></span>
              <span className="god-chip-meter" aria-hidden><span style={{ width: `${Math.min(100, (standing.intoLevel / standing.levelSpan) * 100)}%` }} /></span>
            </span>
            <ChevronRight />
          </button>
          <p className="head-streak tnum" data-on={game.streak > 0 || undefined}>
            <Flame />
            {game.streak > 0 ? `${game.streak}-week streak` : 'No streak yet'}
            {multiplierFor(game.streak) > 1 && <span className="mult">×{multiplierFor(game.streak)} XP</span>}
            {game.weeks.find((w) => w.week === weekNo)?.outcome === 'paused' && <span className="muted"> · paused</span>}
          </p>
        </div>
        <div className="head-actions">
          {weekNo !== currentWeek && (
            <button type="button" className="btn btn-sm" onClick={() => goWeek(currentWeek)}><Back /> This week</button>
          )}
          {weekNo === currentWeek && !view.weekEnded && (
            <button type="button" className="btn btn-sm" onClick={() => setPassOpen(true)}><Shield /> Sick or hurt</button>
          )}
          {reviewNo >= 1 && !mondayCard && (
            <button type="button" className="btn btn-sm" onClick={openReview}><Scroll /> Week {reviewNo} review</button>
          )}
        </div>
      </header>

      {warmUp && (
        <p className="banner warm-up">
          <strong>The year begins on {fullDate(calendar.start)}, in {diffDays(today, calendar.start)} {diffDays(today, calendar.start) === 1 ? 'day' : 'days'}.</strong>{' '}
          Until then this is a warm-up: train and log as usual. The weights you log carry over. XP, streaks and badges start on the day, and the list clears each Monday.
        </p>
      )}

      <Collapse open={drawer} id="week-drawer" className="week-drawer">
        <WeekDrawer weeks={calendarWeeks} current={currentWeek} selected={weekNo} outcomes={game.weeks} onPick={(n) => goWeek(n)} />
      </Collapse>

      {!welcomed && currentWeek <= 2 && weekNo === currentWeek && <Welcome onDismiss={() => setWelcomed(true)} />}

      {injury && (
        <div className="review-card">
          <p><strong>{injury.days} days of pain.</strong> If it spreads down a leg, causes numbness, or isn't getting better, it's worth seeing a physiotherapist or doctor. Your loads will be waiting.</p>
        </div>
      )}

      {plan.week.isDeload && !view.weekEnded && (
        <p className="banner">Deload week. Half the sets, lighter loads, sprint reps halved. Recover so next week moves forward.</p>
      )}

      {/* Shown once the log is read, so the workout never arrives late and pushes the rest down. */}
      {events !== undefined && (
        <>
          <div className="sections">
            {view.week.ratio === 1 && view.week.total > 0 && (
              <div className="week-done" role="status">
                <span className="week-done-seal" aria-hidden><Face id="first-week" earned /></span>
                <div>
                  <p className="week-done-k">Week {weekNo} complete</p>
                  <p className="week-done-h">Every session is done.</p>
                  <p className="week-done-sub tnum">
                    {game.streak > 0 ? `${game.streak}-week streak` : 'Streak starts when the week ends'}
                    {multiplierFor(game.streak) > 1 ? ` · ×${multiplierFor(game.streak)} XP` : ''}
                  </p>
                </div>
              </div>
            )}
            {view.sections.filter((x) => leads(x.id)).map(section)}
          </div>

          {showInstall && (
            <div className="review-card">
              <p><strong>Install Pantheon.</strong> In Safari, tap the Share button, then <strong>Add to Home Screen</strong>. It opens full screen, works offline, and keeps your log safer.</p>
              <div className="btn-row"><button type="button" className="btn" onClick={() => setInstallDismissed(true)}>Got it</button></div>
            </div>
          )}

          {showBackup && (
            <div className="review-card backup-card">
              <p><strong>{backedUp ? 'Two weeks since your last backup.' : 'No backup yet.'}</strong> Save your log, or turn on Sync in Settings.</p>
              <div className="btn-row">
                <button type="button" className="btn btn-accent btn-sm" onClick={() => void backUp('json', today).then((r) => r !== 'cancelled' && setBackedUp(lastBackup()))}>Back up</button>
                <button type="button" className="btn btn-sm" onClick={() => setBackupSnoozed(today)}>Later</button>
              </div>
            </div>
          )}

          {saved && (
            <div className="review-card saved-card" role="status">
              <p className="saved-title tight">Week saved</p>
              <p>A slow start, and every item done by the weekend. That is what the week as the unit is for.</p>
            </div>
          )}

          {fridayCheck && (
            <div className="review-card">
              <p><strong>Friday check.</strong> {openCount} {openCount === 1 ? 'item' : 'items'} left this week, about {full.minutesLeft} minutes.</p>
            </div>
          )}

          {mondayCard && (
            <div className="review-card">
              <p><strong>New week.</strong> See how week {currentWeek - 1} went.</p>
              <div className="item-actions">
                <button type="button" className="btn btn-accent" onClick={openReview}>Week {currentWeek - 1} review</button>
                <button type="button" className="btn" onClick={() => setDismissed(currentWeek - 1)}>Dismiss</button>
              </div>
            </div>
          )}

          {weekNo === currentWeek && WEIGH_DAY[seed.program.notifications.weigh_in_prompt.day] === isoWeekday(today) && !state.checkins.has(today) && weighSkipped !== today && (
            <CheckIn points={checkInSeries(state)} today={today} week={currentWeek} variant="card" onDismiss={() => setWeighSkipped(today)} />
          )}

          {weekNo === currentWeek && <HabitStrip seed={seed} state={state} today={today} week={currentWeek} />}

          <div ref={showingAt} aria-hidden />
          <div className="showing" data-open={showOpen || undefined}>
            <button type="button" className="fold-btn showing-btn" aria-expanded={showOpen} aria-controls="showing-panel" onClick={() => setShowOpen(!showOpen)}>
              <span className="showing-k">Showing</span>
              <span className="showing-pill">
                <span className="showing-v">{filters.find((x) => same(x.f, filter))?.label ?? 'All'} · {AREAS.find((a) => a.area === area)?.label ?? 'Full body'}</span>
                <span className="disclose" aria-hidden><ChevronDown /></span>
              </span>
            </button>
            {showOpen && (
              <div id="showing-panel" className="showing-panel">
                <p className="mini-h" id="showing-s">Session</p>
                <div className="showing-grid" role="group" aria-labelledby="showing-s">
                  {filters.map(({ f, label }) => (
                    <button key={label} type="button" className="chip" aria-pressed={same(f, filter)} onClick={() => setFilter(f)}>{label}</button>
                  ))}
                </div>
                <p className="mini-h" id="showing-a">Body area</p>
                <div className="showing-grid" role="group" aria-labelledby="showing-a">
                  {AREAS.map((a) => (
                    <button key={a.label} type="button" className="chip" aria-pressed={area === a.area} onClick={() => setArea(a.area)}>{a.label}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {!view.weekEnded && (
            <button type="button" className="left-switch" role="switch" aria-checked={leftOnly} onClick={() => setLeftOnly(!leftOnly)}>
              <span className="switch" aria-hidden /><span>Only what's left this week</span> <span className="left-n tnum">{openCount}</span>
            </button>
          )}

          <div className="sections">
            {view.sections.filter((x) => !leads(x.id)).map(section)}

            {view.sections.length === 0 && view.week.ratio !== 1 && (filter.kind !== 'today' || area || openCount === 0) && (
              <div className="empty">
                <p className="empty-h">{narrowed ? 'Nothing left here.' : 'Nothing here.'}</p>
                <p className="muted">No {areaName}exercises {narrowed ? 'left ' : ''}{scope}.</p>
                {openCount > 0 && (
                  <div className="btn-row">
                    <button type="button" className="btn" onClick={() => { setFilter({ kind: 'all' }); setArea(undefined); }}>Show the whole week</button>
                  </div>
                )}
              </div>
            )}

            {view.sections.length === 0 && filter.kind === 'today' && !area && openCount > 0 && view.week.ratio !== 1 && (
              <div className="empty">
                  <>
                    <p className="empty-h">Rest day.</p>
                    {restNote && <p className="muted">{restNote}</p>}
                    {upcoming.length > 0 && (
                      <>
                        <p className="empty-sub">Or get ahead</p>
                        <ul className="empty-list">
                          {upcoming.map((s) => (
                            <li key={s.template.id}>
                              <button type="button" className="chip" onClick={() => setFilter({ kind: 'session', sessionId: s.template.id })}>{s.template.name}</button>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </>
              </div>
            )}
          </div>
        </>
      )}

      {undo && (
        <TopLayer key={undo.at} className="undo-bar" role="status">
          <p><span className="undo-tick" aria-hidden><Tick /></span> Done: {undo.plan.rx.exercise}</p>
          <button type="button" className="btn btn-sm" onClick={() => void reset(undo.plan, today).then(() => setUndo(undefined))}>Undo</button>
        </TopLayer>
      )}

      <SessionRunner
        session={running}
        isDeload={plan.week.isDeload}
        today={today}
        xp={game.total}
        loggerItem={loggerItem}
        onClose={() => void transition('drop', () => setRunnerId(undefined))}
      />
      <PassSheet open={passOpen} seed={seed} calendar={calendar} state={state} today={today} excusedSoFar={excusedDays(seed, calendar, state)} onClose={() => setPassOpen(false)} />
      <ReviewSheet review={review} counts={reviewCounts} onClose={() => setReview(undefined)} />
      <SetLogger item={logging} today={today} onClose={() => setLogging(undefined)} />

      <ItemSheet
        view={menu?.item}
        sessionPending={menu ? fullSessions.filter((x) => x.plan.template.id === menu.session.plan.template.id).flatMap((x) => x.items).filter(isPending) : []}
        today={today}
        onClose={() => setMenu(undefined)}
      />
    </>
  );
}
