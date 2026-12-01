import { db } from './store/db';
import { importEvents, parseExport } from './store/import';

/** Demo build only: fills an empty log with the sample history published beside the page. */
export async function loadDemoHistory(): Promise<void> {
  try {
    if ((await db.events.count()) > 0) return;
    const res = await fetch('./demo-history.json');
    if (res.ok) await importEvents(db, parseExport(await res.text()));
  } catch (e) {
    console.error('Demo history could not load', e);
  }
}
