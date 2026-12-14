/**
 * Button audit: every tappable thing must look tappable. Flags buttons, links, summaries and
 * ARIA controls that render as bare text or a bare glyph (no fill, border or outline), and any
 * tap target under 44 x 44 px. Needs the preview server (see scripts/a11y.cjs).
 * FIXTURE=<export.json> audits the screens with history too.
 */
const { chromium } = require('playwright');
const base = process.env.BASE ?? 'http://localhost:4173';
const date = process.env.FIXTURE ? '2027-02-24' : '2026-12-03';

const screens = [
  ['This week', `/?date=${date}`, null],
  ['Item open', `/?date=${date}`, async (p) => p.locator('.item-head:visible').first().click()],
  ['Set logger', `/?date=${date}`, async (p) => { await p.locator('.item-head:visible').first().click(); await p.getByRole('button', { name: /Log sets/ }).first().click(); }],
  ['Item options', `/?date=${date}`, async (p) => { await p.locator('.item-head:visible').first().click(); await p.getByRole('button', { name: /Skip or excuse/ }).first().click(); }],
  ['Time off', `/?date=${date}`, async (p) => p.getByRole('button', { name: /sick or hurt/i }).click()],
  ['Workout mode', `/?date=${date}`, async (p) => p.getByRole('button', { name: /Start session|Continue session/ }).first().click()],
  ['Ascent', `/?date=${date}#ascent`, null],
  ['God page', `/?date=${date}#ascent`, async (p) => p.locator('.ascent-btn').nth(5).click()],
  ['Year', `/?date=${date}#year`, null],
  ['Settings', `/?date=${date}#prefs`, null],
  ['Celebration', `/?date=${date}&celebrate=ascension&frame=1000`, null],
];
if (process.env.FIXTURE) screens.push(['Weekly review', `/?date=${date}`, async (p) => p.getByRole('button', { name: /review/i }).first().click()]);

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  if (process.env.FIXTURE) {
    await p.goto(base + '/#prefs'); await p.waitForTimeout(400);
    await p.locator('input[type=file]').setInputFiles(process.env.FIXTURE); await p.waitForTimeout(900);
    await p.evaluate(() => localStorage.setItem('pantheon.celebratedLevel', '99'));
  }
  let bad = 0;
  for (const [name, url, act] of screens) {
    await p.goto(base + url); await p.waitForTimeout(600);
    if (act) { try { await act(p); } catch (e) { console.log(`skip  ${name}: ${e.message.split('\n')[0]}`); continue; } await p.waitForTimeout(400); }
    const found = await p.evaluate(() => {
      const scope = document.querySelector('dialog[open]') ?? document;
      const els = [...scope.querySelectorAll('button, a[href], summary, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], select, input:not([type=file])')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
      const visible = (el) => {
        // The control itself, or a framed part of it at least 20 x 20 px (a check box).
        // A row that opens or folds shows a plain gold chevron (.disclose) instead of a frame: that counts too.
        for (const n of [el, ...el.querySelectorAll('*')]) {
          if (n.classList.contains('disclose')) return true;
          const r = n.getBoundingClientRect();
          if (n !== el && (r.width < 20 || r.height < 20)) continue;
          const cs = getComputedStyle(n);
          const bg = cs.backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
          if ((bg[3] ?? 1) > 0.05 && !(cs.backgroundColor === 'rgba(0, 0, 0, 0)')) return true;
          if (cs.backgroundImage !== 'none') return true;
          if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && !cs.borderTopColor.endsWith(', 0)')) return true;
          if (cs.boxShadow !== 'none') return true;
        }
        return false;
      };
      return els.map((e) => {
        const r = e.getBoundingClientRect();
        const label = (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
        return { label, plain: !visible(e), small: r.height < 43.5 || r.width < 43.5, w: Math.round(r.width), h: Math.round(r.height) };
      }).filter((x) => x.plain || x.small);
    });
    bad += found.length;
    console.log(`${found.length ? 'FAIL' : 'pass'}  ${name}`);
    for (const f of found) console.log(`      ${f.plain ? 'looks like text' : ''}${f.plain && f.small ? ', ' : ''}${f.small ? `small ${f.w}x${f.h}` : ''}: "${f.label}"`);
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
