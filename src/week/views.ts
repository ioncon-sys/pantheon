import type { LocalDate } from '../date/civil';
import { itemTiming, type ItemTiming } from '../date/timing';
import { minutesFor } from './estimate';
import { PENDING, type ItemRecord, type WeekState } from './events';
import type { ItemPlan, SessionPlan, WeekPlan } from './plan';

export type Filter = { kind: 'all' } | { kind: 'today' } | { kind: 'session'; sessionId: string };

export interface ItemView {
  plan: ItemPlan;
  record: ItemRecord;
  timing: ItemTiming;
}

export type SectionId = 'overdue' | 'today' | 'upcoming' | 'missed' | 'done';

export interface SessionView {
  plan: SessionPlan;
  /** Items shown (priority 1 only in short-on-time mode). */
  items: ItemView[];
  /** Items collapsed by short-on-time mode. Never hidden for good. */
  collapsed: ItemView[];
  section: SectionId;
  doneCount: number;
  countable: number;
  daysLate: number;
  minutesLeft: number;
}

export interface Completion {
  done: number;
  total: number;
  /** 0 to 1. A week with nothing countable is complete. */
  ratio: number;
}

export interface HomeView {
  sections: { id: SectionId; sessions: SessionView[] }[];
  week: Completion;
  essentials: Completion;
  minutesLeft: number;
  weekEnded: boolean;
}

const isPending = (v: ItemView) => v.timing.kind === 'due' || v.timing.kind === 'upcoming' || v.timing.kind === 'overdue';
const isDone = (v: ItemView) => v.timing.kind === 'done' || v.timing.kind === 'substituted';

/** SPEC 4: (done + substituted) / (total - excused). */
export function completion(items: readonly ItemView[]): Completion {
  const countable = items.filter((v) => v.timing.kind !== 'excused');
  const done = countable.filter(isDone).length;
  return { done, total: countable.length, ratio: countable.length ? done / countable.length : 1 };
}

function sectionFor(items: readonly ItemView[], scheduled: LocalDate, today: LocalDate, weekEnded: boolean): SectionId {
  if (items.some((v) => v.timing.kind === 'missed')) return 'missed';
  if (!items.some(isPending)) return 'done';
  if (weekEnded) return 'done';
  if (scheduled < today) return 'overdue';
  return scheduled === today ? 'today' : 'upcoming';
}

const ORDER: SectionId[] = ['overdue', 'today', 'upcoming', 'missed', 'done'];

export function homeView(plan: WeekPlan, state: WeekState, today: LocalDate, filter: Filter, shortOnTime: boolean): HomeView {
  const weekEnded = today > plan.week.end;
  const all: SessionView[] = plan.sessions.map((s) => {
    const views = s.items.map((p): ItemView => {
      const record = state.items.get(p.key) ?? PENDING;
      return { plan: p, record, timing: itemTiming({ ...record, scheduledDate: p.scheduledDate, weekEnd: plan.week.end }, today) };
    });
    const shown = shortOnTime ? views.filter((v) => v.plan.template.priority === 1) : views;
    const c = completion(views);
    const overdue = views.find((v) => v.timing.kind === 'overdue');
    return {
      plan: s,
      items: shown,
      collapsed: shortOnTime ? views.filter((v) => v.plan.template.priority !== 1) : [],
      section: sectionFor(views, s.scheduledDate, today, weekEnded),
      doneCount: c.done,
      countable: c.total,
      daysLate: overdue?.timing.kind === 'overdue' ? overdue.timing.daysLate : 0,
      minutesLeft: weekEnded ? 0 : minutesFor(s, shown.filter(isPending).map((v) => v.plan), plan.week.isDeload),
    };
  });

  const visible = all.filter((s) => {
    switch (filter.kind) {
      case 'all':
        return true;
      case 'today':
        return s.section === 'overdue' || s.section === 'today';
      case 'session':
        return s.plan.template.id === filter.sessionId;
    }
  });

  const everything = all.flatMap((s) => [...s.items, ...s.collapsed]);
  return {
    sections: ORDER.map((id) => ({ id, sessions: visible.filter((s) => s.section === id) })).filter((x) => x.sessions.length),
    week: completion(everything),
    essentials: completion(everything.filter((v) => v.plan.template.priority === 1)),
    minutesLeft: visible.reduce((sum, s) => sum + s.minutesLeft, 0),
    weekEnded,
  };
}
