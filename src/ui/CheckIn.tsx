import { useState } from 'react';
import type { LocalDate } from '../date/civil';
import { dayOfMonth, shortMonth } from '../date/format';
import type { CheckInPoint } from '../game/checkins';
import { checkIn } from './actions';
import { LineChart } from './charts/LineChart';

interface Props {
  points: CheckInPoint[];
  today: LocalDate;
  week: number;
  /** Compact card (Sunday prompt) or full section with the chart. */
  variant: 'card' | 'section';
  onDismiss?: () => void;
}

const short = (d: LocalDate) => `${dayOfMonth(d)} ${shortMonth(d)}`;

/** SPEC 9: body weight only. Quick entry any day, a 7-day average, and the trend. Neutral words only. */
export function CheckIn({ points, today, week, variant, onDismiss }: Props) {
  const todays = points.find((p) => p.on === today);
  const [text, setText] = useState(todays ? String(todays.lb) : '');
  const [saved, setSaved] = useState(false);
  const latest = points.at(-1);
  const value = Number(text);
  const valid = text.trim() !== '' && Number.isFinite(value) && value > 50 && value < 500;

  const save = () => {
    if (!valid) return;
    void checkIn(week, today, Math.round(value * 10) / 10).then(() => setSaved(true));
  };

  const form = (
    <div className="checkin-form">
      <label className="checkin-field">
        <span className="sr-only">Body weight in pounds</span>
        <input className="text-in tnum" inputMode="decimal" placeholder={latest ? String(latest.lb) : 'lb'} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} onKeyDown={(e) => e.key === 'Enter' && save()} />
        <span className="muted">lb</span>
      </label>
      <button type="button" className="btn-primary" disabled={!valid} onClick={save}>{todays ? 'Update' : 'Save'}</button>
    </div>
  );

  if (variant === 'card') {
    return (
      <div className="review-card">
        <p><strong>Sunday weigh-in.</strong> One number, morning, before food. The trend matters, not the day.</p>
        {form}
        {saved && <p className="muted" role="status">Saved. 7-day average {points.find((p) => p.on === today)?.avg7 ?? value} lb.</p>}
        {onDismiss && <div className="btn-row"><button type="button" className="btn" onClick={onDismiss}>Not today</button></div>}
      </div>
    );
  }

  return (
    <section className="block" aria-labelledby="bw-h">
      <div className="block-head">
        <h2 id="bw-h" className="block-h">Body weight</h2>
        {latest && <p className="block-note tnum">7-day average {latest.avg7} lb</p>}
      </div>
      {form}
      {saved && <p className="block-text" role="status">Saved for today.</p>}
      {points.length >= 2 ? (
        <LineChart title="7-day average, lb" labels={points.map((p) => short(p.on))} series={[{ name: '7-day average', tone: 'chart-1', values: points.map((p) => p.avg7) }]} unit="lb" zeroBase={false} />
      ) : (
        <p className="block-text">A couple of check-ins and the trend line appears here. Daily numbers bounce; the average shows the direction.</p>
      )}
    </section>
  );
}
