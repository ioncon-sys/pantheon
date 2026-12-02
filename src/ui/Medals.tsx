import { useId, useState } from 'react';
import type { LocalDate } from '../date/civil';
import { dayOfMonth, shortMonth } from '../date/format';
import type { Badge } from '../game/badges';
import { Collapse } from './Collapse';
import { ChevronDown, Lock } from './Icons';

/** One line glyph per badge family, on the same 32 x 32 grid as the god emblems. */
const GLYPH: Record<string, string> = {
  // Weight plate
  tonnage: 'M16 4a12 12 0 1 1 0 24 12 12 0 0 1 0-24z M16 12a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M16 4v4 M16 24v4 M4 16h4 M24 16h4',
  // Laurel wreath
  'first-week': 'M11 27C5.5 23 3.5 15 7.5 6.5 M21 27c5.5-4 7.5-12 3.5-20.5 M7.8 11.5 4.5 10 M6.6 16.5H3 M7.6 21.5l-3.2 1.4 M24.2 11.5l3.3-1.5 M25.4 16.5H29 M24.4 21.5l3.2 1.4 M12.5 28h7',
  // Flame
  streak: 'M16 29c-5 0-8.5-3.5-8.5-8.2 0-5.3 4.3-7.6 5.3-12.8 3.2 2.1 4.5 5.3 4.5 7.6 1.2-1 2-2.9 2.1-5 3.3 3 5.1 6.4 5.1 10.2 0 4.7-3.5 8.2-8.5 8.2z M16 29c-2.2 0-3.6-1.6-3.6-3.7 0-2.4 1.8-3.4 2.6-5.6 2.4 1.7 4.6 3.4 4.6 5.6 0 2.1-1.4 3.7-3.6 3.7z',
  // Shield
  sessions: 'M16 3.5l10.5 3.8v7.9c0 6.6-4.5 11.4-10.5 13.3C10 26.6 5.5 21.8 5.5 15.2V7.3L16 3.5z M11 15.5l3.5 3.5 6.5-7',
  // Speed chevrons
  'sprint-sub-30': 'M4 9l7 7-7 7 M12 9l7 7-7 7 M20 9l7 7-7 7',
  // Bar and a figure hanging from it
  'pullups-10': 'M3 6h26 M10.5 6v5 M21.5 6v5 M10.5 11c0 4 2.5 6 5.5 6s5.5-2 5.5-6 M16 9.5a2.5 2.5 0 1 1 0 5 M16 17v6 M16 23l-3 5 M16 23l3 5',
  // Crown
  pr: 'M5 25h22 M5.5 25 4 10.5l7 5.5 5-9 5 9 7-5.5-1.5 14.5 M16 7V5',
};

const family = (id: string) => (id.startsWith('tonnage-') ? 'tonnage' : id.startsWith('streak-') ? 'streak' : id.startsWith('pr-') ? 'pr' : id);

const OCT = (r: number, c = 30) => {
  const k = r * 0.4142;
  return [[c - k, c - r], [c + k, c - r], [c + r, c - k], [c + r, c + k], [c + k, c + r], [c - k, c + r], [c - r, c + k], [c - r, c - k]].map((p) => p.join(',')).join(' ');
};
const compact = new Intl.NumberFormat('en-CA', { notation: 'compact' });

/** The number struck on the medal, so medals of one family tell apart at a glance. */
function engraving(id: string): string | undefined {
  const n = Number(id.split('-')[1]);
  if (id.startsWith('tonnage-')) return compact.format(n);
  if (id.startsWith('streak-')) return `${n} wk`;
  return undefined;
}

/** An octagonal medal: a rim, a struck face and the family glyph, drawn as one SVG. */
export function Face({ id, earned }: { id: string; earned: boolean }) {
  const num = engraving(id);
  return (
    <span className="medal-face" data-earned={earned || undefined} aria-hidden>
      <svg width="64" height="64" viewBox="0 0 60 60">
        <polygon className="medal-rim" points={OCT(28.5)} />
        <polygon className="medal-field" points={OCT(23)} />
        <g transform={`translate(${num ? 16 : 15} ${num ? 11 : 15}) scale(${num ? 0.875 : 0.9375})`} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
          <path d={GLYPH[family(id)] ?? GLYPH.sessions} />
        </g>
        {num && <text className="medal-num" x="30" y="48.5" textAnchor="middle">{num}</text>}
      </svg>
      {!earned && <span className="medal-lock"><Lock /></span>}
    </span>
  );
}

const when = (d: LocalDate) => `${dayOfMonth(d)} ${shortMonth(d)}`;

function Medal({ b }: { b: Badge }) {
  const earned = !!b.earnedOn;
  return (
    <li className="medal" data-earned={earned || undefined}>
      <Face id={b.id} earned={earned} />
      <span className="medal-title">{b.title}</span>
      <span className="medal-detail">{b.detail}</span>
      {!earned && b.progress !== undefined && b.progress > 0 ? (
        <span className="medal-progress tnum">
          <span className="medal-meter" aria-hidden><span style={{ width: `${b.progress * 100}%` }} /></span>
          {Math.floor(b.progress * 100)}% there
        </span>
      ) : (
        <span className="medal-date tnum">{earned ? `Earned ${when(b.earnedOn!)}` : 'Not yet'}</span>
      )}
    </li>
  );
}

/** Earned medals first, then the next few to chase; first PRs fold into one medal with a list. */
export function Medals({ badges }: { badges: Badge[] }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const prs = badges.filter((b) => b.id.startsWith('pr-') && b.earnedOn).sort((a, b) => b.earnedOn!.localeCompare(a.earnedOn!));
  const others = badges.filter((b) => !b.id.startsWith('pr-'));
  const earned = others.filter((b) => b.earnedOn).sort((a, b) => b.earnedOn!.localeCompare(a.earnedOn!));
  const next = others.filter((b) => !b.earnedOn).slice(0, 4);
  return (
    <>
      <ul className="medals">
        {earned.map((b) => <Medal key={b.id} b={b} />)}
        {next.map((b) => <Medal key={b.id} b={b} />)}
      </ul>
      {prs.length > 0 && (
        <div className="pr-medal">
          <button type="button" className="pr-medal-head" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
            <Face id="pr" earned />
            <span className="pr-medal-text">
              <span className="medal-title">First PRs on {prs.length} {prs.length === 1 ? 'exercise' : 'exercises'}</span>
              <span className="medal-detail">Latest: {prs[0]!.title.replace('First PR: ', '')}, {when(prs[0]!.earnedOn!)}</span>
            </span>
            <span className="disclose" aria-hidden><ChevronDown /></span>
          </button>
          <Collapse open={open} id={listId}>
            <ul className="pr-list">
              {prs.map((b) => (
                <li key={b.id}>
                  <span>{b.title.replace('First PR: ', '')}</span>
                  <span className="muted tnum">{when(b.earnedOn!)}</span>
                </li>
              ))}
            </ul>
          </Collapse>
        </div>
      )}
    </>
  );
}
