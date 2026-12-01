import type { Seed } from '../seed/schema';
import { allEvents, db } from '../store/db';
import { download, toCsv, toJson } from '../store/export';
import { fullDate } from '../date/format';
import type { LocalDate } from '../date/civil';

export function SettingsScreen({ seed, today }: { seed: Seed; today: LocalDate }) {
  const exportAs = async (kind: 'json' | 'csv') => {
    const events = await allEvents(db);
    if (kind === 'json') download(`pantheon-${today}.json`, toJson(events, seed), 'application/json');
    else download(`pantheon-${today}.csv`, toCsv(events), 'text/csv');
  };
  const p = seed.program;
  return (
    <>
      <header className="wk-head">
        <h1 className="head-title tight">Settings</h1>
      </header>

      <section className="block" aria-labelledby="data-h">
        <h2 id="data-h" className="block-h">Your data</h2>
        <p className="block-text">Everything is stored on this device first. Nothing is ever deleted: un-checking adds a record rather than erasing one.</p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={() => void exportAs('json')}>Export JSON</button>
          <button type="button" className="btn" onClick={() => void exportAs('csv')}>Export CSV</button>
        </div>
      </section>

      <section className="block" aria-labelledby="program-h">
        <h2 id="program-h" className="block-h">Program</h2>
        <dl className="facts">
          <dt>Name</dt><dd>{p.name}</dd>
          <dt>Started</dt><dd>{fullDate(p.start_date)} {p.start_date.slice(0, 4)}</dd>
          <dt>Year review</dt><dd>{fullDate(p.review_date)} {p.review_date.slice(0, 4)}</dd>
          <dt>Time zone</dt><dd>{p.timezone.replace('_', ' ')}</dd>
          <dt>Deload</dt><dd>Every {p.deload.every_n_weeks} weeks</dd>
        </dl>
      </section>

      <section className="block" aria-labelledby="health-h">
        <h2 id="health-h" className="block-h">Your back</h2>
        <p className="block-text">
          Pantheon gives training guidance, not medical advice. If back pain spreads down a leg, causes numbness or tingling, or
          isn't getting better, see a physiotherapist or doctor before training through it.
        </p>
      </section>
    </>
  );
}
