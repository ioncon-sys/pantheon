import { useEffect, useRef, useState, type ReactNode } from 'react';
import { dateRange } from '../date/format';
import type { WeekReview } from '../week/review';
import { VolumeKey, WeekBody } from './body/MuscleWeek';
import type { Region } from './body/regions';
import { ChevronDown, Flame } from './Icons';
import { Face } from './Medals';
import './deck.css';

const fmt = new Intl.NumberFormat('en-CA');
const OUTCOME = { complete: 'Streak kept', paused: 'Streak paused', broken: 'Streak reset', open: 'Week still open' } as const;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Missed exercises, one line per session. */
function bySession(items: readonly { session: string; exercise: string }[]): [string, string[]][] {
  const out = new Map<string, string[]>();
  for (const m of items) out.set(m.session, [...(out.get(m.session) ?? []), m.exercise.split(/[,(]/)[0]!.trim()]);
  return [...out];
}

/** Counts up to `target` once `on`; lands on the exact figure even if frames are throttled. */
function useCount(target: number, on: boolean, ms = 1100): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on) return;
    if (calm()) return setV(target);
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      setV(target * (1 - (1 - p) ** 3));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const land = setTimeout(() => setV(target), ms + 150);
    return () => { cancelAnimationFrame(frame); clearTimeout(land); };
  }, [target, on, ms]);
  return v;
}

const Count = ({ to, on, suffix = '' }: { to: number; on: boolean; suffix?: string }) => <>{fmt.format(Math.round(useCount(to, on)))}{suffix}</>;

/** A ring that draws itself to `ratio` when its slide arrives. */
function BigRing({ ratio, on }: { ratio: number; on: boolean }) {
  const r = 84;
  const c = 2 * Math.PI * r;
  return (
    <div className="deck-ring">
      <svg viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r={r} className="deck-ring-track" />
        <circle cx="100" cy="100" r={r} className="deck-ring-arc" strokeDasharray={c} strokeDashoffset={on ? c * (1 - ratio) : c} transform="rotate(-90 100 100)" />
      </svg>
      <span className="deck-ring-num tnum"><Count to={Math.round(ratio * 100)} on={on} /><small>%</small></span>
    </div>
  );
}

interface Slide { id: string; tone?: 'gold' | 'ember' | 'teal'; body: (on: boolean) => ReactNode }

/** Each direct child rises in, one after the other. */
const Rise = ({ children, i }: { children: ReactNode; i: number }) => <div className="rise" style={{ '--i': i } as React.CSSProperties}>{children}</div>;

function slidesFor(review: WeekReview, counts?: Map<Region, number>): Slide[] {
  const kept = review.outcome === 'complete' || review.outcome === 'paused';
  const slipped = review.missed.length + review.skipped.length + review.late.length + review.excused > 0;
  const out: Slide[] = [];
  out.push({
    id: 'cover',
    body: () => (
      <>
        <Rise i={0}><p className="deck-eyebrow tnum">{dateRange(review.start, review.end)}</p></Rise>
        <Rise i={1}><h2 id="review-h" className="deck-title">Week {review.week}</h2></Rise>
        {kept && <Rise i={2}><span className="deck-seal" title="Week complete"><Face id="first-week" earned /></span></Rise>}
        <Rise i={3}><p className="deck-lead">{review.insight}</p></Rise>
      </>
    ),
  });
  out.push({
    id: 'done',
    tone: 'teal',
    body: (on) => (
      <>
        <Rise i={0}><p className="deck-eyebrow">The work</p></Rise>
        <Rise i={1}><BigRing ratio={review.completion} on={on} /></Rise>
        <Rise i={2}><p className="deck-lead tnum"><b>{review.done}</b> of {review.total} exercises done</p></Rise>
        <Rise i={3}><p className="deck-chip tnum">Essentials <b><Count to={Math.round(review.essentials * 100)} on={on} suffix="%" /></b></p></Rise>
      </>
    ),
  });
  out.push({
    id: 'lifted',
    tone: 'gold',
    body: (on) => (
      <>
        <Rise i={0}><p className="deck-eyebrow">Lifted</p></Rise>
        <Rise i={1}><p className="deck-big tnum"><Count to={review.tonnage} on={on} /><small> lb</small></p></Rise>
        <Rise i={2}>
          <dl className="deck-pair">
            <div><dt>XP earned</dt><dd className="tnum"><Count to={review.xp} on={on} /></dd></div>
            <div><dt>{review.prs === 1 ? 'Personal record' : 'Personal records'}</dt><dd className="tnum"><Count to={review.prs} on={on} /></dd></div>
          </dl>
        </Rise>
        {review.lostLb > 0 && <Rise i={3}><p className="deck-lost tnum">Lost gains: {fmt.format(review.lostLb)} lb not lifted</p></Rise>}
      </>
    ),
  });
  if (counts) {
    out.push({
      id: 'muscles',
      body: () => (
        <>
          <Rise i={0}><p className="deck-eyebrow">Sets per muscle</p></Rise>
          <Rise i={1}><div className="deck-panel"><WeekBody counts={counts} week={review.week} top={5} empty="No sets logged this week." />{counts.size > 0 && <VolumeKey />}</div></Rise>
        </>
      ),
    });
  }
  out.push({
    id: 'streak',
    tone: review.outcome === 'broken' ? 'ember' : 'gold',
    body: (on) => (
      <>
        <Rise i={0}><p className="deck-eyebrow">Streak</p></Rise>
        <Rise i={1}><span className="deck-flame" data-out={review.outcome}><Flame /></span></Rise>
        <Rise i={2}><p className="deck-big tnum">{review.outcome === 'open' ? '–' : <Count to={review.streak} on={on} />}<small> {review.streak === 1 ? 'week' : 'weeks'}</small></p></Rise>
        <Rise i={3}><p className="deck-lead">{OUTCOME[review.outcome]}</p></Rise>
      </>
    ),
  });
  if (slipped) {
    out.push({
      id: 'slipped',
      tone: 'ember',
      body: () => (
        <>
          <Rise i={0}><p className="deck-eyebrow">What slipped</p></Rise>
          {review.missed.length > 0 && (
            <Rise i={1}>
              <div className="deck-list">
                <p className="deck-list-h">Not done <span className="ember-count tnum">{review.missed.length}</span></p>
                <ul>{bySession(review.missed).map(([session, names]) => <li key={session}><b>{session} <span className="muted tnum">· {names.length}</span></b><span>{names.join(', ')}</span></li>)}</ul>
              </div>
            </Rise>
          )}
          {review.skipped.length > 0 && (
            <Rise i={2}>
              <div className="deck-list">
                <p className="deck-list-h">Skipped</p>
                <ul>{bySession(review.skipped).map(([session, names]) => <li key={session}><b>{session} <span className="muted tnum">· {names.length}</span></b><span>{names.join(', ')}</span></li>)}</ul>
              </div>
            </Rise>
          )}
          {review.late.length > 0 && (
            <Rise i={3}>
              <div className="deck-list">
                <p className="deck-list-h">Done late</p>
                <ul>{review.late.map((l) => <li key={l.session}><b>{l.session}</b><span className="tnum">{l.days} {l.days === 1 ? 'day' : 'days'} late</span></li>)}</ul>
              </div>
            </Rise>
          )}
          {review.excused > 0 && <Rise i={4}><p className="muted">{review.excused} excused for sickness or injury.</p></Rise>}
        </>
      ),
    });
  }
  if (review.next) {
    const next = review.next;
    out.push({
      id: 'next',
      body: () => (
        <>
          <Rise i={0}><p className="deck-eyebrow">Next</p></Rise>
          <Rise i={1}><h3 className="deck-title">Week {next.week}</h3></Rise>
          <Rise i={2}>
            <p className="deck-lead">
              {next.isDeload ? 'Deload week. Half the sets, lighter loads.' : 'Same plan, a little more than last time.'}
              {next.sprints && ` Sprints: ${next.sprints.replace(/-/g, '–')}.`}
            </p>
          </Rise>
        </>
      ),
    });
  }
  return out;
}

/** SPEC 5.5: the week in review, as a deck. It flies in, and each slide plays as you scroll to it. */
export function ReviewSheet({ review, counts, onClose }: { review: WeekReview | undefined; counts?: Map<Region, number>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set([0]));

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (review && !d.open) {
      setAt(0);
      setSeen(new Set([0]));
      d.showModal();
      track.current?.scrollTo({ top: 0 });
    }
    if (!review && d.open) d.close();
  }, [review]);

  // Whichever slide fills the screen is the current one; a slide plays the first time it arrives.
  useEffect(() => {
    const root = track.current;
    if (!review || !root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.i);
          setAt(i);
          setSeen((s) => (s.has(i) ? s : new Set(s).add(i)));
        }
      },
      { root, threshold: 0.6 },
    );
    root.querySelectorAll('.deck-slide').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [review, counts]);

  const slides = review ? slidesFor(review, counts) : [];
  const go = (i: number) => track.current?.children[i]?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  const last = at >= slides.length - 1;

  return (
    <dialog ref={ref} className="deck" onClose={onClose} aria-labelledby="review-h">
      {review && (
        <>
          <ol className="deck-dots" aria-label="Slides">
            {slides.map((s, i) => (
              <li key={s.id}>
                <button type="button" className="deck-dot" aria-label={`Slide ${i + 1} of ${slides.length}`} aria-current={i === at ? 'step' : undefined} data-seen={seen.has(i) || undefined} onClick={() => go(i)} />
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-sm deck-close" onClick={onClose}>Close</button>
          <div ref={track} className="deck-track" tabIndex={-1}>
            {slides.map((s, i) => (
              <section key={s.id} className="deck-slide" data-i={i} data-id={s.id} data-tone={s.tone} data-on={seen.has(i) || undefined}>
                <div className="deck-inner">{s.body(seen.has(i))}</div>
              </section>
            ))}
          </div>
          <div className="deck-foot">
            {last ? (
              <button type="button" className="btn-primary deck-next" onClick={onClose}>Done</button>
            ) : (
              <button type="button" className="btn deck-next" onClick={() => go(at + 1)}>{at === 0 ? 'Start' : 'Next'} <ChevronDown /></button>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
