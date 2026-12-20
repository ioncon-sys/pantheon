import { useState } from 'react';
import type { LocalDate } from '../date/civil';
import { dayOfMonth, shortWeekday } from '../date/format';
import type { Location } from '../seed/schema';
import type { RecoveryWarning } from '../week/warnings';
import type { ItemView, SessionView } from '../week/views';
import { setLocation } from './actions';
import { Collapse } from './Collapse';
import { ItemRow, type GroupPos } from './ItemRow';
import { ChevronDown, House, Office, Play, Tick } from './Icons';
import type { ItemExtras } from './WeekScreen';
import { SessionBody } from './body/BodyMap';

interface Props {
  s: SessionView;
  /** Folded down to its header, or showing its exercises. */
  open: boolean;
  onToggle: () => void;
  today: LocalDate;
  isDeload: boolean;
  readOnly: boolean;
  warnings: RecoveryWarning[];
  onMenu: (v: ItemView, session: SessionView) => void;
  extras: (v: ItemView) => ItemExtras;
  onLog: (v: ItemView, pairsWithNext: boolean) => void;
  onStart: () => void;
  /** This session's Start is the screen's main action (see leadSessionId). */
  lead: boolean;
  onChecked: (plan: ItemView['plan']) => void;
}

/** Superset halves (1A, 1B) share a bracket. */
function groupPositions(items: ItemView[]): GroupPos[] {
  return items.map((v, i) => {
    const g = v.plan.template.group;
    const prev = items[i - 1]?.plan.template.group === g;
    const next = items[i + 1]?.plan.template.group === g;
    return prev && next ? 'middle' : next ? 'first' : prev ? 'last' : 'solo';
  });
}

const LOCATIONS: { id: Location; label: string; Icon: () => JSX.Element }[] = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'office', label: 'Office', Icon: Office },
];

export function SessionGroup({ s, open, onToggle, today, isDeload, readOnly, warnings, onMenu, extras, onLog, onStart, lead, onChecked }: Props) {
  const [showCollapsed, setShowCollapsed] = useState(false);
  const { plan } = s;
  const items = showCollapsed ? [...s.items, ...s.collapsed].sort((a, b) => a.plan.template.order - b.plan.template.order) : s.items;
  const pos = groupPositions(items);
  const hasVariants = plan.items.some((i) => i.template.variants);
  const isToday = plan.scheduledDate === today;
  const headId = `s-${plan.template.id}`;
  const bodyId = `b-${plan.template.id}`;
  const complete = s.countable > 0 && s.doneCount === s.countable;
  // Animate the stamp only when the session becomes complete while on screen.
  const [wasComplete] = useState(complete);

  return (
    <section className="group" aria-labelledby={headId} data-section={s.section} data-complete={complete || undefined}>
      {complete && (
        <p className="stamp" data-fresh={!wasComplete || undefined} role="status">
          <span className="stamp-mark"><Tick /></span> Session complete
        </p>
      )}
      <h3>
      <button type="button" className="group-head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        <SessionBody lists={plan.items.map((i) => i.template.muscles ?? [])} />
        <span className="group-title">
          <span id={headId} className="group-name">{plan.template.name}</span>
          <span className="group-meta tnum">
            {s.daysLate > 0 ? (
              <span className="ember">{s.daysLate} {s.daysLate === 1 ? 'day' : 'days'} late</span>
            ) : (
              <span className={isToday ? 'today' : undefined}>{isToday ? 'Today' : `${shortWeekday(plan.scheduledDate)} ${dayOfMonth(plan.scheduledDate)}`}</span>
            )}
            <span> · {plan.template.subtitle}</span>
          </span>
        </span>
        <span className="group-count tnum" aria-label={`${s.doneCount} of ${s.countable} done`}>
          <span className="group-frac"><b>{s.doneCount}</b>/{s.countable}</span>
          {s.minutesLeft > 0 && <small>{s.minutesLeft} min</small>}
        </span>
        <span className="disclose" aria-hidden><ChevronDown /></span>
      </button>
      </h3>

      <Collapse open={open} id={bodyId} className="group-body">

      {!readOnly && !complete && (
        <div className="group-start">
          <button type="button" className={lead ? 'btn-primary' : 'btn btn-accent'} onClick={onStart}><Play /> {s.doneCount > 0 ? 'Continue session' : 'Start session'}</button>
        </div>
      )}

      {hasVariants && !readOnly && (
        <div className="seg" role="radiogroup" aria-label={`${plan.template.name} location`}>
          {LOCATIONS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={plan.location === l.id}
              className="seg-btn"
              onClick={() => plan.location !== l.id && void setLocation(plan.items[0]!.week, plan.template.id, l.id)}
            >
              <l.Icon /> {l.label}
            </button>
          ))}
        </div>
      )}

      {warnings.map((w) => (
        <p key={w.kind + w.first + w.then} className="warn" role="note">
          {w.kind === 'recovery'
            ? `${w.then} lands ${w.hours} hours after ${w.first}. Leave at least ${w.minHours} hours for your hamstrings and back, or swap in hill sprints.`
            : `${w.first} and ${w.then} ${w.hours === 0 ? 'on the same day' : 'on back-to-back days'}. If you can, leave a day between them.`}
        </p>
      ))}

      {[...s.items, ...s.collapsed].some((v) => /ski/i.test(v.record.substitution?.activity ?? '')) && (
        <p className="warn" role="note">A hard ski day is heavy leg work. Keep the next Lower session to normal effort, and keep Lower B 72 hours clear of the next sprints.</p>
      )}

      <ul className="items">
        {items.map((v, i) => (
          <ItemRow
            key={v.plan.key}
            view={v}
            {...extras(v)}
            onLog={() => onLog(v, pos[i] === 'first' || pos[i] === 'middle')}
            onChecked={onChecked}
            location={plan.location}
            isDeload={isDeload}
            today={today}
            readOnly={readOnly}
            groupPos={pos[i]!}
            pairWith={pos[i] === 'first' ? items.slice(i + 1).filter((x, k) => pos[i + 1 + k] !== 'solo' && k < 3 && x.plan.template.group === v.plan.template.group).map((x) => x.plan.template.label) : undefined}
            onMenu={(iv) => onMenu(iv, s)}
          />
        ))}
      </ul>

      {s.collapsed.length > 0 && (
        <button type="button" className="btn more-items" aria-expanded={showCollapsed} onClick={() => setShowCollapsed(!showCollapsed)}>
          <ChevronDown /> {showCollapsed ? 'Hide' : 'Show'} {s.collapsed.length} more if time allows
        </button>
      )}
      </Collapse>
    </section>
  );
}
