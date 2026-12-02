import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LocalDate } from '../date/civil';
import type { ItemView, SessionView } from '../week/views';
import { check } from './actions';
import { ChevronDown, ChevronLeft, ChevronRight, Tick } from './Icons';
import { Collapse } from './Collapse';
import { SetForm, type LoggerItem } from './SetLogger';
import { formatRx } from '../week/rx';
import { standingFor } from '../config/game';
import { Emblem } from './Emblem';
import { BodyMap } from './body/BodyMap';
import { GodSeal } from './GodSeal';

interface Props {
  session: SessionView | undefined;
  isDeload: boolean;
  today: LocalDate;
  xp: number;
  loggerItem: (v: ItemView, pairsWithNext: boolean) => LoggerItem;
  onClose: () => void;
}

const isPending = (v: ItemView) => v.timing.kind === 'due' || v.timing.kind === 'upcoming' || v.timing.kind === 'overdue';
const fmt = new Intl.NumberFormat('en-CA');

/** Keep the screen on while training, where the browser allows it. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    type Sentinel = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinel> } };
    let lock: Sentinel | undefined;
    const take = () => void nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined);
    const onVisible = () => document.visibilityState === 'visible' && take();
    take();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}

/**
 * Workout mode: one exercise at a time, full screen. Ticking a set starts the rest timer;
 * saving moves to the next unfinished exercise. Ends on a session-complete screen.
 */
export function SessionRunner({ session, isDeload, today, xp, loggerItem, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [listOpen, setListOpen] = useState(false);
  const startXp = useRef(xp);
  const startDone = useRef(0);
  const items = session ? [...session.items, ...session.collapsed].sort((a, b) => a.plan.template.order - b.plan.template.order) : [];

  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (session && !d.open) {
      d.showModal();
      startXp.current = xp;
      startDone.current = items.filter((v) => !isPending(v)).length;
      setIndex(Math.max(0, items.findIndex(isPending)));
    }
    if (!session && d.open) d.close();
    // Only when the runner opens or closes.
  }, [session?.plan.template.id, !!session]);
  useWakeLock(!!session);
  // Each exercise starts at the top of the screen.
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [index]);

  if (!session) return <dialog ref={ref} className="runner" />;

  const remaining = items.filter(isPending).length;
  const finished = remaining === 0;
  const current = items[Math.min(index, items.length - 1)]!;
  const advance = () => {
    const after = items.findIndex((v, i) => i > index && isPending(v) && v !== current);
    const before = items.findIndex((v) => isPending(v) && v !== current);
    setIndex(after >= 0 ? after : before >= 0 ? before : index);
  };
  const t = current.plan.template;
  const next = items[index + 1];
  const pairs = next?.plan.template.group === t.group;
  const numeric = t.type !== 'checklist_block';
  const subtitle = (
    <>
      <p className="runner-label tnum">
        <span className="runner-code">{t.label}</span> {formatRx(current.plan, isDeload)}
        {!isPending(current) && <span className="runner-badge">Done</span>}
      </p>
      {t.muscles && <BodyMap muscles={t.muscles} />}
      {pairs && <p className="runner-pair">Superset with {next.plan.template.label}, {next.plan.rx.exercise.split(/[,(]/)[0]!.trim()}: rest 20 s between them, full rest after {next.plan.template.label}.</p>}
    </>
  );
  const standing = standingFor(xp);
  const loggedThisRun = items.filter((v) => !isPending(v)).length - startDone.current;

  return (
    <dialog ref={ref} className="runner" onClose={onClose} aria-labelledby="runner-h">
      <div className="runner-body">
        <header className="runner-top">
          <div>
            <p className="runner-session">{session.plan.template.name}</p>
            <p className="runner-count tnum">{finished ? 'All done' : `Exercise ${index + 1} of ${items.length} · ${remaining} to go`}</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>{finished ? 'Close' : 'End'}</button>
        </header>
        <div className="runner-progress" aria-hidden>
          {items.map((v, i) => (
            <span key={v.plan.key} className="runner-seg" data-state={!isPending(v) ? 'done' : i === index && !finished ? 'current' : 'open'} />
          ))}
        </div>
        {!finished && <button type="button" className="btn btn-sm runner-list-btn" aria-expanded={listOpen} aria-controls="runner-list" onClick={() => setListOpen(!listOpen)}>
          All exercises <span className="disclose" aria-hidden><ChevronDown /></span>
        </button>}
        <Collapse open={listOpen} id="runner-list">
          <ol className="runner-list">
            {items.map((v, i) => (
              <li key={v.plan.key}>
                <button
                  type="button"
                  className="runner-jump"
                  data-state={!isPending(v) ? 'done' : i === index && !finished ? 'current' : 'open'}
                  aria-current={i === index && !finished ? 'step' : undefined}
                  onClick={() => { setIndex(i); setListOpen(false); }}
                >
                  <span className="runner-code">{v.plan.template.label}</span>
                  <span className="runner-jump-name">{v.plan.rx.exercise.split(/[,(]/)[0]!.trim()}</span>
                  <span className="runner-jump-state">{!isPending(v) ? 'Done' : i === index && !finished ? 'Now' : ''}</span>
                </button>
              </li>
            ))}
          </ol>
        </Collapse>

        {finished ? (
          <div className="runner-done" role="status">
            <div className="standing-seal runner-medallion" aria-hidden>
              <GodSeal tone={standing.god.id === 'zeus' ? 'summit' : 'gold'} />
              <Emblem god={standing.god.id} size={60} />
            </div>
            <p className="stamp" data-fresh=""><span className="stamp-mark"><Tick /></span> Session complete</p>
            <h2 id="runner-h" className="runner-done-title">{session.plan.template.name} is done.</h2>
            <p className="runner-done-standing tnum">Level {standing.level} · {standing.god.name}. {fmt.format(standing.levelSpan - standing.intoLevel)} XP to level {standing.level + 1}.</p>
            <dl className="tiles">
              <div className="tile"><dt>XP earned</dt><dd>+{fmt.format(Math.max(0, xp - startXp.current))}</dd></div>
              <div className="tile"><dt>Exercises</dt><dd>{loggedThisRun} this time</dd></div>
            </dl>
            <button type="button" className="btn-primary runner-finish" onClick={onClose}>Back to the week</button>
          </div>
        ) : (
          <div className="runner-item" key={current.plan.key}>
            {numeric ? (
              <SetForm
                key={current.plan.key}
                item={loggerItem(current, !!pairs)}
                today={today}
                titleId="runner-h"
                onSaved={advance}
                onCancel={advance}
                cancelLabel="Skip for now"
                subtitle={subtitle}
              />
            ) : (
              <>
                <h2 id="runner-h" className="sheet-title">{current.plan.rx.exercise}</h2>
                {subtitle}
                {t.cue && <p className="runner-cue">{t.cue}</p>}
                <div className="logger-actions">
                  <button type="button" className="sheet-close" onClick={advance}>Skip for now</button>
                  <button type="button" className="btn-primary" onClick={() => void check(current.plan, today, loggerItem(current, false).info.variant).then(advance)}>Mark done</button>
                </div>
              </>
            )}
            <div className="runner-nav">
              <button type="button" className="btn btn-sm" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft /> Previous</button>
              <button type="button" className="btn btn-sm" disabled={index >= items.length - 1} onClick={() => setIndex(index + 1)}>Next <ChevronRight /></button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
