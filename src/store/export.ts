import type { PantheonEvent } from '../week/events';
import type { Seed } from '../seed/schema';

export interface ExportFile {
  app: 'pantheon';
  format: 1;
  exportedAt: string;
  program: { name: string; version: number };
  events: PantheonEvent[];
}

export function toJson(events: readonly PantheonEvent[], seed: Seed, now = new Date()): string {
  const file: ExportFile = {
    app: 'pantheon',
    format: 1,
    exportedAt: now.toISOString(),
    program: { name: seed.program.name, version: seed.program.version },
    events: [...events],
  };
  return JSON.stringify(file, null, 2);
}

const COLUMNS = ['id', 'at', 'week', 'kind', 'key', 'on', 'reason', 'sessionId', 'location', 'variant', 'sets', 'technique', 'effort', 'notes', 'load', 'reps', 'habitId', 'done', 'activity', 'minutes', 'bodyweight_lb', 'deloadEvery', 'archived', 'area'] as const;

const cell = (v: unknown): string => {
  if (v === undefined || v === null) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** One row per event, every field in a fixed column. */
export function toCsv(events: readonly PantheonEvent[]): string {
  const rows = events.map((e) => {
    const fields = new Map(Object.entries(e));
    return COLUMNS.map((c) => cell(fields.get(c))).join(',');
  });
  return [COLUMNS.join(','), ...rows].join('\n') + '\n';
}

export function download(filename: string, contents: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
