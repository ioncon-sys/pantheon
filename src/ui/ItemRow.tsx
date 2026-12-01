import { useState } from 'react';
import type { LocalDate } from '../date/civil';
import { shortWeekday } from '../date/format';
import type { Location } from '../seed/schema';
import { prescriptionAt } from '../seed/variants';
import { formatRx } from '../week/rx';
import type { ItemView } from '../week/views';
import { check, reset } from './actions';
import { More, Tick } from './Icons';

export type GroupPos = 'solo' | 'first' | 'middle' | 'last';

interface Props {
  view: ItemView;
  location: Location;
  isDeload: boolean;
  today: LocalDate;
  readOnly: boolean;
  groupPos: GroupPos;
  onMenu: (v: ItemView) => void;
}

const SKIP_LABEL = { time: 'No time', equipment: 'No equipment', travel: 'Travel', other: 'Other' } as const;
const PRIORITY_LABEL = { 1: 'Essential', 2: 'Important', 3: 'Optional' } as const;

const firstSentence = (s: string) => s.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? s;

function statusText(v: ItemView): { text: string; tone?: 'ember' } | undefined {
  const t = v.timing;
  switch (t.kind) {
    case 'done':
      return t.daysLate > 0 && v.record.completedOn ? { text: `Done ${shortWeekday(v.record.completedOn)}, ${t.daysLate} ${t.daysLate === 1 ? 'day' : 'days'} late` } : undefined;
    case 'skipped':
      return { text: `Skipped${v.record.skipReason ? ` · ${SKIP_LABEL[v.record.skipReason]}` : ''}` };
    case 'excused':
      return { text: v.record.excuseReason === 'sick' ? 'Excused · Sick' : 'Excused · Hurt' };
    case 'missed':
      return { text: 'Missed', tone: 'ember' };
    default:
      return undefined;
  }
}

export function ItemRow({ view, location, isDeload, today, readOnly, groupPos, onMenu }: Props) {
  const [open, setOpen] = useState(false);
  const { plan } = view;
  const t = plan.template;
  const done = view.timing.kind === 'done' || view.timing.kind === 'substituted';
  const settled = view.timing.kind === 'skipped' || view.timing.kind === 'excused';
  const status = statusText(view);
  const other: Location = location === 'home' ? 'office' : 'home';
  const otherName = t.variants ? prescriptionAt(t, other).exercise : undefined;
  const detailsId = `d-${plan.key}`;

  const toggle = () => {
    if (readOnly) return;
    void (done || settled ? reset(plan, today) : check(plan, today));
  };

  return (
    <li className="item" data-done={done || undefined} data-settled={settled || undefined} data-group={groupPos}>
      <button
        type="button"
        className="check"
        role="checkbox"
        aria-checked={done}
        aria-disabled={readOnly || undefined}
        aria-label={`${plan.rx.exercise}${done ? ', done' : ''}`}
        onClick={toggle}
      >
        <span className="check-box"><Tick /></span>
      </button>

      <div className="item-main">
        <button type="button" className="item-head" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen(!open)}>
          <span className="item-name">
            <span className="item-label tnum">{t.label}</span> {plan.rx.exercise}
          </span>
          <span className="item-rx tnum">
            {formatRx(plan, isDeload)}
            {t.priority !== 1 && <span className="item-tier"> · {PRIORITY_LABEL[t.priority]}</span>}
          </span>
          {t.ramp_sets && !done && <span className="item-note">{t.ramp_sets} ramp sets first</span>}
          {t.cue && !open && <span className="item-cue">{firstSentence(t.cue)}</span>}
          {status && <span className="item-status" data-tone={status.tone}>{status.text}</span>}
        </button>

        {open && (
          <dl className="item-details" id={detailsId}>
            {t.cue && <><dt>Cue</dt><dd>{t.cue}</dd></>}
            {t.equipment && <><dt>Equipment</dt><dd>{t.equipment}</dd></>}
            {plan.rx.rest_sec && <><dt>Rest</dt><dd className="tnum">{plan.rx.rest_sec} s</dd></>}
            {t.fallback && <><dt>Fallback</dt><dd>{t.fallback}</dd></>}
            {t.harder_variation && <><dt>Harder</dt><dd>{t.harder_variation}</dd></>}
            {otherName && otherName !== plan.rx.exercise && <><dt>{other === 'home' ? 'At home' : 'At the office'}</dt><dd>{otherName}</dd></>}
            {t.muscles && <><dt>Muscles</dt><dd>{t.muscles.join(', ')}</dd></>}
          </dl>
        )}
      </div>

      {!readOnly && (
        <button type="button" className="item-more" aria-label={`More for ${plan.rx.exercise}`} onClick={() => onMenu(view)}>
          <More />
        </button>
      )}
    </li>
  );
}
