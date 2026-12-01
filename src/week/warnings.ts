import { addDays, diffDays, type LocalDate } from '../date/civil';
import { RECOVERY_RULES } from '../config/schedule';
import type { WeekState } from './events';
import type { SessionPlan, WeekPlan } from './plan';

export interface RecoveryWarning {
  first: string;
  then: string;
  /** Hours between the first session and the next, by calendar day. */
  hours: number;
  minHours: number;
}

/** When a session was (or will be) done: its last check, else its scheduled day, never before today. */
function dayOf(session: SessionPlan, state: WeekState, today: LocalDate): { day: LocalDate; finished: boolean } {
  const checked = session.items
    .map((i) => state.items.get(i.key))
    .filter((r) => r?.status === 'done' && r.completedOn)
    .map((r) => r!.completedOn!);
  const finished = checked.length > 0 && checked.length === session.items.length;
  if (checked.length) return { day: checked.sort().at(-1)!, finished };
  return { day: session.scheduledDate < today ? today : session.scheduledDate, finished };
}

/** Warnings for the sessions still ahead this week. A warning, never a block. */
export function recoveryWarnings(plan: WeekPlan, state: WeekState, today: LocalDate): RecoveryWarning[] {
  const find = (id: string) => plan.sessions.find((s) => s.template.id === id);
  return RECOVERY_RULES.flatMap((rule) => {
    const first = find(rule.first);
    const then = find(rule.then);
    if (!first || !then) return [];
    const a = dayOf(first, state, today);
    const b = dayOf(then, state, today);
    if (b.finished || b.day < a.day || b.day > addDays(plan.week.end, 0)) return [];
    const hours = diffDays(a.day, b.day) * 24;
    return hours < rule.minHours ? [{ first: first.template.name, then: then.template.name, hours, minHours: rule.minHours }] : [];
  });
}
