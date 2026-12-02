import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { backupDue } from '../src/week/backup';

describe('backup reminder', () => {
  it('waits for real history and two weeks', () => {
    expect(backupDue(d('2026-12-10'), 50, d('2026-12-01'), undefined, undefined)).toBe(false);
    expect(backupDue(d('2026-12-15'), 50, d('2026-12-01'), undefined, undefined)).toBe(true);
    expect(backupDue(d('2026-12-15'), 5, d('2026-12-01'), undefined, undefined)).toBe(false);
  });
  it('counts from the last backup, and Later snoozes for a week', () => {
    expect(backupDue(d('2026-12-20'), 50, d('2026-12-01'), d('2026-12-10'), undefined)).toBe(false);
    expect(backupDue(d('2026-12-24'), 50, d('2026-12-01'), d('2026-12-10'), undefined)).toBe(true);
    expect(backupDue(d('2026-12-24'), 50, d('2026-12-01'), d('2026-12-10'), d('2026-12-20'))).toBe(false);
    expect(backupDue(d('2026-12-27'), 50, d('2026-12-01'), d('2026-12-10'), d('2026-12-20'))).toBe(true);
  });
});
