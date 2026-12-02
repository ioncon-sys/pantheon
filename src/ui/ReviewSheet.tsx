import { useEffect, useRef } from 'react';
import { dateRange } from '../date/format';
import type { WeekReview } from '../week/review';
import { VolumeKey, WeekBody } from './body/MuscleWeek';
import type { Region } from './body/regions';
import { Face } from './Medals';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const fmt = new Intl.NumberFormat('en-CA');
const OUTCOME = { complete: 'Streak kept', paused: 'Streak paused', broken: 'Streak reset', open: 'Week still open' } as const;

/** SPEC 5.5: the week in review. */
/** Missed exercises, one line per session. */
function bySession(items: readonly { session: string; exercise: string }[]): [string, string[]][] {
  const out = new Map<string, string[]>();
  for (const m of items) out.set(m.session, [...(out.get(m.session) ?? []), m.exercise.split(/[,(]/)[0]!.trim()]);
  return [...out];
}

export function ReviewSheet({ review, counts, onClose }: { review: WeekReview | undefined; counts?: Map<Region, number>; onClose: () => void }) {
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
          <div className="review-head">
            <div>
              <p className="muted tnum">{dateRange(review.start, review.end)}</p>
              <h2 id="review-h" className="review-title tight">Week {review.week} review</h2>
            </div>
            {(review.outcome === 'complete' || review.outcome === 'paused') && (
              <span className="review-seal" title="Week complete"><Face id="first-week" earned /></span>
            )}
          </div>
          <p className="review-insight">{review.insight}</p>

          <dl className="tiles review-tiles">
            <div className="tile"><dt>Done</dt><dd>{pct(review.completion)}</dd><dd className="tile-sub tnum">{review.done} of {review.total}</dd></div>
            <div className="tile"><dt>Essentials</dt><dd>{pct(review.essentials)}</dd></div>
            <div className="tile"><dt>Lifted</dt><dd>{fmt.format(review.tonnage)} lb</dd></div>
            <div className="tile"><dt>XP earned</dt><dd>{fmt.format(review.xp)}</dd><dd className="tile-sub">{review.prs} {review.prs === 1 ? 'PR' : 'PRs'}</dd></div>
          </dl>

          {counts && (
            <div className="review-body">
              <p className="mini-h">Sets per muscle</p>
              <WeekBody counts={counts} week={review.week} top={5} empty="No sets logged this week." />
              {counts.size > 0 && <VolumeKey />}
            </div>
          )}

          {review.lostLb > 0 && <p className="review-lost tnum">Lost gains: {fmt.format(review.lostLb)} lb not lifted this week.</p>}
          <p className="review-streak">{OUTCOME[review.outcome]}{review.outcome !== 'open' ? ` · ${review.streak} ${review.streak === 1 ? 'week' : 'weeks'}` : ''}</p>

          {review.missed.length > 0 && (
            <div className="review-list">
              <p className="mini-h">Not done <span className="ember-count tnum">{review.missed.length}</span></p>
              <ul className="review-by-session">{bySession(review.missed).map(([session, names]) => <li key={session}><span className="review-session">{session} <span className="muted tnum">· {names.length}</span></span><span>{names.join(', ')}</span></li>)}</ul>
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
              <ul className="review-by-session">{bySession(review.skipped).map(([session, names]) => <li key={session}><span className="review-session">{session} <span className="muted tnum">· {names.length}</span></span><span>{names.join(', ')}</span></li>)}</ul>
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
