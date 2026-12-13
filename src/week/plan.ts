import type { LocalDate } from '../date/civil';
import type { ProgramCalendar, ProgramWeek } from '../date/program';
import type { ItemTemplate, Location, Seed, SessionTemplate } from '../seed/schema';
import { prescriptionAt, type Prescription } from '../seed/variants';

export interface ItemPlan {
  /** Stable id for this item in this week, e.g. "w3:ua_1a". */
  key: string;
  week: number;
  sessionId: string;
  template: ItemTemplate;
  rx: Prescription;
  scheduledDate: LocalDate;
}

export interface SessionPlan {
  template: SessionTemplate;
  scheduledDate: LocalDate;
  location: Location;
  items: ItemPlan[];
}

export interface WeekPlan {
  week: ProgramWeek;
  /** Ordered by scheduled date. */
  sessions: SessionPlan[];
}

export const itemKey = (week: number, itemId: string) => `w${week}:${itemId}`;

/**
 * Every session and item for a program week, generated from the seed. Nothing is stored:
 * a week exists the moment it is looked at, so no day depends on the app being opened.
 */
export function planWeek(
  seed: Seed,
  calendar: ProgramCalendar,
  weekNo: number,
  locationOf: (sessionId: string) => Location | undefined = () => undefined,
): WeekPlan {
  const sessions = seed.sessions.map((template): SessionPlan => {
    const scheduledDate = calendar.scheduledDate(template.id, weekNo);
    const location = locationOf(template.id) ?? template.location;
    return {
      template,
      scheduledDate,
      location,
      items: template.items.filter((item) => weekNo >= (item.from_week ?? 1)).map((item) => ({
        key: itemKey(weekNo, item.id),
        week: weekNo,
        sessionId: template.id,
        template: item,
        rx: prescriptionAt(item, location),
        scheduledDate,
      })),
    };
  });
  sessions.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  return { week: calendar.week(weekNo), sessions };
}
