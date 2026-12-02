import { diffDays, type LocalDate } from '../date/civil';

export const BACKUP_EVERY_DAYS = 14;
export const BACKUP_SNOOZE_DAYS = 7;

/**
 * A gentle backup reminder: due once there is real history and two weeks have passed since the
 * last backup (or since the first entry, if there has never been one). "Later" snoozes it a week.
 */
export function backupDue(today: LocalDate, entries: number, firstEntry: LocalDate | undefined, last: LocalDate | undefined, snoozedOn: LocalDate | undefined): boolean {
  if (entries < 10 || !firstEntry) return false;
  if (snoozedOn && diffDays(snoozedOn, today) < BACKUP_SNOOZE_DAYS) return false;
  return diffDays(last ?? firstEntry, today) >= BACKUP_EVERY_DAYS;
}
