import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/cinzel/latin-700.css';
import './welcome.css';
import { initPressFeedback } from '../ui/press';
import { PANTHEON } from '../config/game';
import { EMBLEM_PATHS } from '../config/emblems';
import { GOD_IMAGE } from '../config/godImages';

const coin = (id: keyof typeof GOD_IMAGE) => `<img src="${GOD_IMAGE[id]}" alt="" aria-hidden="true" decoding="async">`;
const svg = (d: string, cls = '') => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;

/** What Pantheon does, in five plain claims. Each is true of the app as built. */
const FEATURES: { title: string; body: string; icon: string }[] = [
  { title: 'Every exercise, a step', body: 'Five sessions a week, each exercise its own checkbox. Log the sets, or tick and move on.', icon: 'M7 16.5l5.5 5.5L25 9.5' },
  { title: 'The week is the unit', body: 'Each session has a suggested day, but any day from Monday to Sunday counts. Late is not failed.', icon: 'M5 8h22v19H5z M5 13h22 M11 4v6 M21 4v6' },
  { title: 'Targets that explain themselves', body: 'Hit the top of the range and the weight goes up. Every target says why, in plain words.', icon: 'M5 26l7-8 5 4 10-13 M21 9h6v6' },
  { title: 'Lost gains count', body: 'Skip the work and its weight is logged as lost. It costs half again the XP that lifting it earns.', icon: 'M16 5v15 M10 15l6 6 6-6 M7 27h18' },
  { title: 'Lightning at every level', body: 'Gold bolts on every level up, more at each new god, and blue lightning only for Zeus.', icon: EMBLEM_PATHS.zeus },
];

initPressFeedback();

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;

// The eight gods as waypoints on the rail, Hermes at the foot.
$('.ascent-gods').innerHTML = PANTHEON.map((g) => `<li data-god="${g.id}">${coin(g.id)}</li>`).join('');

// The gods, listed after the climb.
$('.gods-list').innerHTML = [...PANTHEON]
  .reverse()
  .map((g, i, all) => {
    const next = all[i - 1];
    const levels = next ? `Levels ${g.fromLevel}–${next.fromLevel - 1}` : `Level ${g.fromLevel}`;
    return `<li data-god="${g.id}"><span class="seal">${coin(g.id)}</span><span class="name">${g.name}<span class="epithet">${g.epithet}. ${g.domain}.</span></span><span class="lvl">${levels}</span></li>`;
  })
  .join('');

const features = $('.features');
features.innerHTML = FEATURES.map((f, i) => `<article class="feature" data-side="${i === 4 ? 'right' : i % 2 ? 'right' : 'left'}">${svg(f.icon, 'feature-icon')}<h3>${f.title}</h3><p>${f.body}</p></article>`).join('');

const track = $<HTMLElement>('.track');
const intro = $<HTMLElement>('.intro');
const sky = $<HTMLVideoElement>('.sky');
const fill = $<HTMLElement>('.ascent-fill');
const rail = $<HTMLElement>('.ascent');
const flash = $<HTMLElement>('.flash');
const summit = $<HTMLElement>('.summit');
const gods = [...document.querySelectorAll<HTMLElement>('.ascent-gods li')];
const blocks = [...features.querySelectorAll<HTMLElement>('.feature')];
const narrow = () => matchMedia('(max-width: 609px), (orientation: portrait)').matches;

let end = 1;
/** Place the feature blocks below the intro (paired across the rail on wide screens) and size the track. */
function layout() {
  const vh = innerHeight;
  let y = intro.offsetTop + intro.offsetHeight + vh * 0.45;
  if (narrow()) {
    for (const b of blocks) {
      b.style.top = `${y}px`;
      y += b.offsetHeight + vh * 0.32;
    }
  } else {
    for (let i = 0; i < blocks.length; i += 2) {
      const row = blocks.slice(i, i + 2);
      if (row.length === 1) row[0]!.style.left = `calc(50% + 84 * var(--u))`;
      for (const b of row) b.style.top = `${y}px`;
      y += Math.max(...row.map((b) => b.offsetHeight)) + vh * 0.38;
    }
  }
  const last = blocks.at(-1)!;
  end = last.offsetTop + last.offsetHeight + vh * 0.6;
  track.style.height = `${end + vh}px`;
}

let target = 0;
let shown = 0;
let flashed = false;
function onScroll() {
  const top = track.offsetTop;
  target = Math.min(1, Math.max(0, (scrollY - top) / end));
}

/** Each frame, ease towards the scroll position: the sky rises and zooms, the rail fills, gods light. */
function frame() {
  shown += (target - shown) * (reduced ? 1 : 0.14);
  const p = shown;
  if (!reduced) sky.style.transform = `translate3d(0, ${p * 7}%, 0) scale(${1 + p * 0.28})`;
  fill.style.height = `${p * 100}%`;
  // The rail appears once the headline has gone, so the two never overlap.
  const introBottom = intro.getBoundingClientRect().bottom;
  rail.style.opacity = String(Math.min(1, Math.max(0, (innerHeight * 0.55 - introBottom) / (innerHeight * 0.25))));
  gods.forEach((g, i) => {
    const at = 0.04 + (i / (gods.length - 1)) * 0.9;
    g.toggleAttribute('data-lit', p >= at);
  });
  // One flash of blue as Zeus lights. Never repeated while he stays lit; never with reduced motion.
  if (p >= 0.94 && !flashed) {
    flashed = true;
    if (!reduced) flash.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
  }
  if (p < 0.85) flashed = false;
  summit.toggleAttribute('data-on', p >= 0.94);
  requestAnimationFrame(frame);
}

const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
if (!reduced && !save) void sky.play().catch(() => undefined);

addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => {
  layout();
  onScroll();
});
void document.fonts.ready.then(() => {
  layout();
  onScroll();
});
layout();
onScroll();
requestAnimationFrame(frame);
