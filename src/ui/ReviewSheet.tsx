import { useEffect, useRef } from 'react';
import { dateRange } from '../date/format';
import type { WeekReview } from '../week/review';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const fmt = new Intl.NumberFormat('en-CA');
const OUTCOME = { complete: 'Streak kept', paused: 'Streak paused', broken: 'Streak reset', open: 'Week still open' } as const;

/** SPEC 5.5: the week in review. */
export function ReviewSheet({ review, onClose }: { review: WeekReview | undefined; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (review && !d.open) d.showModal();
    if (!review && d.open) d.close();
  }, [review]);

  return (
    <dialog ref={ref} className="sheet review" onClose={onClose} aria-labelledby="review-h">
      {review && (
        <div className="sheet-body">
          <p className="muted tnum">{dateRange(review.start, review.end)}</p>
          <h2 id="review-h" className="review-title tight">Week {review.week} review</h2>
          <p className="review-insight">{review.insight}</p>

          <dl className="tiles review-tiles">
            <div className="tile"><dt>Done</dt><dd>{pct(review.completion)}</dd><dd className="tile-sub tnum">{review.done} of {review.total}</dd></div>
            <div className="tile"><dt>Essentials</dt><dd>{pct(review.essentials)}</dd></div>
            <div className="tile"><dt>Lifted</dt><dd>{fmt.format(review.tonnage)} lb</dd></div>
            <div className="tile"><dt>XP earned</dt><dd>{fmt.format(review.xp)}</dd><dd className="tile-sub">{review.prs} {review.prs === 1 ? 'PR' : 'PRs'}</dd></div>
          </dl>

          {review.lostLb > 0 && <p className="review-lost tnum">Lost gains: {fmt.format(review.lostLb)} lb not lifted this week.</p>}
          <p className="review-streak">{OUTCOME[review.outcome]}{review.outcome !== 'open' ? ` · ${review.streak} ${review.streak === 1 ? 'week' : 'weeks'}` : ''}</p>

          {review.missed.length > 0 && (
            <div className="review-list">
              <p className="mini-h">Not done <span className="ember-count tnum">{review.missed.length}</span></p>
              <ul>{review.missed.map((m) => <li key={m.session + m.exercise}><span>{m.exercise}</span><span className="muted">{m.session}</span></li>)}</ul>
            </div>
          )}
          {review.late.length > 0 && (
            <div className="review-list">
              <p className="mini-h">Done late</p>
              <ul>{review.late.map((l) => <li key={l.session}><span>{l.session}</span><span className="muted tnum">{l.days} {l.days === 1 ? 'day' : 'days'} late</span></li>)}</ul>
            </div>
          )}
          {review.skipped.length > 0 && (
            <div className="review-list">
              <p className="mini-h">Skipped</p>
              <ul>{review.skipped.map((m) => <li key={m.session + m.exercise}><span>{m.exercise}</span><span className="muted">{m.session}</span></li>)}</ul>
            </div>
          )}
          {review.excused > 0 && <p className="muted">{review.excused} excused for sickness or injury.</p>}

          {review.next && (
            <div className="review-next">
              <p className="mini-h">Next week</p>
              <p>
                Week {review.next.week}{review.next.isDeload ? ': deload week. Half the sets, lighter loads.' : '.'}
                {review.next.sprints && ` Sprints: ${review.next.sprints.replace(/-/g, '–')}.`}
              </p>
            </div>
          )}
          <button type="button" className="sheet-close" onClick={onClose}>Close</button>
        </div>
      )}
    </dialog>
  );
}
