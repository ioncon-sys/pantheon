import type { ReactNode } from 'react';
import type { LocalDate } from '../date/civil';
import type { YearSummary } from '../game/yearReview';
import { backUp } from './platform';
import { Emblem } from './Emblem';
import { GodSeal } from './GodSeal';

const fmt = new Intl.NumberFormat('en-CA');
const pct = (x: number) => `${Math.round(x * 100)}%`;

interface Props {
  /** The climb picture, shown under the countdown or the year-one header. */
  climb?: ReactNode;
  summary: YearSummary;
  unlocked: boolean;
  daysLeft: number;
  today: LocalDate;
}

/** SPEC 5.7: countdown until 1 Dec 2027, then the year in full and the plan for year two. */
export function YearReview({ summary: s, unlocked, daysLeft, today, climb }: Props) {
  const exportAs = (kind: 'json' | 'csv') => backUp(kind, today);
  const bw = s.bodyweight;

  return (
    <section className="year-review" aria-labelledby="yr-h">
      {!unlocked ? (
        <div className="countdown-card">
          <p className="countdown-num tight">{daysLeft}</p>
          <p id="yr-h" className="countdown-label">{daysLeft === 1 ? 'day' : 'days'} to your year review</p>
          <p className="muted">It opens on Wednesday 1 December 2027. Here is the year so far.</p>
        </div>
      ) : (
        <div className="yr-hero">
          <span className="yr-emblem standing-seal" data-summit={s.god.id === 'zeus' || undefined} aria-hidden>
            <GodSeal tone={s.god.id === 'zeus' ? 'summit' : 'gold'} />
            <Emblem god={s.god.id} size={44} />
          </span>
          <h2 id="yr-h" className="yr-title tight">Year one</h2>
          <p className="yr-god"><span className="god-name">{s.god.name}</span> · level {s.level}</p>
        </div>
      )}

      {climb}

      <dl className="tiles">
        <div className="tile"><dt>Weeks complete</dt><dd>{s.weeksComplete}<span className="tile-of"> / {s.weeksEnded}</span></dd></div>
        <div className="tile"><dt>Work done</dt><dd>{pct(s.adherence)}</dd></div>
        <div className="tile"><dt>Lifted</dt><dd>{fmt.format(s.tonnage)} lb</dd></div>
        <div className="tile"><dt>Lost gains</dt><dd>{fmt.format(s.lostLb)} lb</dd></div>
        <div className="tile"><dt>Sessions</dt><dd>{fmt.format(s.sessions)}</dd></div>
        <div className="tile"><dt>Personal records</dt><dd>{fmt.format(s.prs)}</dd></div>
        <div className="tile"><dt>Total XP</dt><dd>{fmt.format(s.xp)}</dd></div>
        <div className="tile"><dt>Best streak</dt><dd>{s.bestStreak} {s.bestStreak === 1 ? 'week' : 'weeks'}</dd></div>
      </dl>

      {s.improvements.length > 0 && (
        <div className="yr-block">
          <p className="mini-h">Biggest strength gains (estimated one-rep max)</p>
          <ul className="yr-list">
            {s.improvements.map((i) => (
              <li key={i.variant} className="tnum"><span>{i.name}</span><span>{i.from} → {i.to} lb <span className="muted">+{pct(i.gain)}</span></span></li>
            ))}
          </ul>
        </div>
      )}

      <div className="yr-block">
        <p className="mini-h">Body weight</p>
        <p className="tnum">
          Started at {bw.start} lb{bw.end !== undefined ? `, now averaging ${bw.end} lb across the last week of check-ins.` : '. Add a check-in to compare.'}
        </p>
      </div>

      {unlocked && (
        <div className="yr-block">
          <p className="mini-h">Plan year two</p>
          <p className="block-text">These working loads become your year-two baselines, so nothing starts from scratch.</p>
          <ul className="yr-list">
            {s.carryForward.map((c) => <li key={c.variant} className="tnum"><span>{c.name}</span><span>{c.load} lb{c.reps > 0 ? ` × ${c.reps}` : ''}</span></li>)}
          </ul>
          <p className="block-text">Save everything first. Your full history is yours to keep.</p>
          <div className="btn-row">
            <button type="button" className="btn-primary" onClick={() => void exportAs('json')}>Export JSON</button>
            <button type="button" className="btn" onClick={() => void exportAs('csv')}>Spreadsheet (CSV)</button>
          </div>
        </div>
      )}
    </section>
  );
}
