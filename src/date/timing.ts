import { diffDays, type LocalDate } from './civil';

/** Stored states. `missed` is never stored: it is derived from a pending item whose week has ended. */
export type StoredItemStatus = 'pending' | 'done' | 'excused' | 'skipped' | 'substituted';

export interface ItemTimingInput {
  status: StoredItemStatus;
  scheduledDate: LocalDate;
  /** Sunday of the item's week. */
  weekEnd: LocalDate;
  completedOn?: LocalDate;
}

export type ItemTiming =
  | { kind: 'upcoming'; scheduledToday: false }
  | { kind: 'due'; scheduledToday: true }
  | { kind: 'overdue'; daysLate: number }
  | { kind: 'missed' }
  | { kind: 'done'; daysLate: number }
  | { kind: 'substituted' }
  | { kind: 'skipped' }
  | { kind: 'excused' };

/** How a single item stands on `today`. The week is the unit: nothing is missed until Sunday has passed. */
export function itemTiming(item: ItemTimingInput, today: LocalDate): ItemTiming {
  switch (item.status) {
    case 'done': {
      if (!item.completedOn) throw new Error('A done item needs completedOn');
      return { kind: 'done', daysLate: Math.max(0, diffDays(item.scheduledDate, item.completedOn)) };
    }
    case 'substituted':
    case 'skipped':
    case 'excused':
      return { kind: item.status };
    case 'pending': {
      if (today > item.weekEnd) return { kind: 'missed' };
      const late = diffDays(item.scheduledDate, today);
      if (late > 0) return { kind: 'overdue', daysLate: late };
      return late === 0 ? { kind: 'due', scheduledToday: true } : { kind: 'upcoming', scheduledToday: false };
    }
  }
}

export const isLateDone = (t: ItemTiming): boolean => t.kind === 'done' && t.daysLate > 0;
