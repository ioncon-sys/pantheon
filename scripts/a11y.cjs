/**
 * Accessibility audit (M4): runs axe-core (WCAG 2.1 A and AA) on every screen and the open sheets.
 * Needs the preview server: `npm run build && npx vite preview --port 4173`, then `npm run a11y`.
 */
const { chromium } = require('playwright');
const axe = require('axe-core');
const base = process.env.BASE ?? 'http://localhost:4173';
// With imported history, audit the fixture's current week so there are open items to interact with.
const date = process.env.FIXTURE ? '2027-02-24' : '2027-01-07';

const pages = [
  ['This week', `/?date=${date}`, null],
  ['Item details', `/?date=${date}`, async (p) => p.locator('.item-head:visible').first().click()],
  ['Set logger', `/?date=${date}`, async (p) => { await p.locator('.item-head:visible').first().click(); await p.getByRole('button', { name: /Log sets/ }).first().click(); }],
  ['Time off sheet', `/?date=${date}`, async (p) => p.getByRole('button', { name: 'Sick or hurt' }).click()],
  ['Item menu', `/?date=${date}`, async (p) => { await p.locator('.item-head:visible').first().click(); await p.getByRole('button', { name: /Skip or excuse/ }).first().click(); }],
  ['Workout mode', `/?date=${date}`, async (p) => p.getByRole('button', { name: /Start session|Continue session/ }).first().click()],
  ['Undo bar', `/?date=${date}`, async (p) => p.locator('.item:not([data-done]) .check:visible').first().click()],
  ['Ascent', `/?date=${date}#ascent`, null],
  ['Muscle exercises', `/?date=${date}#ascent`, async (p) => p.locator('.muscle-pick select:visible').selectOption('chest')],
  ['Year', `/?date=${date}#year`, null],
  ['Settings', `/?date=${date}#prefs`, null],
  ['Celebration', `/?date=${date}&celebrate=summit&frame=1600`, null],
  // Before the program's first day the week screen is the warm-up.
  ['Warm-up', '/?date=2026-12-15', null],
];
// With FIXTURE=<export.json>, history is imported first and the screens with data are audited too.
if (process.env.FIXTURE) {
  pages.push(
    ['Weekly review', '/?date=2027-02-24', async (p) => p.getByRole('button', { name: /review/ }).first().click()],
    ['Year review (unlocked)', '/?date=2028-01-02#year', null],
    ['Sunday weigh-in', '/?date=2027-02-21', null],
    ['God page', '/?date=2027-02-24#ascent', async (p) => p.locator('.ascent-btn').nth(4).click()],
    ['Progress charts', '/?date=2027-02-24#ascent', async (p) => { const s = p.locator('figure.chart svg').first(); await s.focus(); await p.keyboard.press('ArrowRight'); }],
  );
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  let total = 0;
  if (process.env.FIXTURE) {
    await p.goto(base + '/#prefs');
    await p.waitForTimeout(400);
    await p.locator('input[type=file]').setInputFiles(process.env.FIXTURE);
    await p.waitForTimeout(800);
    await p.evaluate(() => localStorage.setItem('pantheon.celebratedLevel', '99'));
  }
  for (const [name, url, act] of pages) {
    await p.goto(base + url);
    await p.waitForTimeout(500);
    if (act) { await act(p); await p.waitForTimeout(300); }
    await p.addScriptTag({ content: axe.source });
    const res = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
    total += res.violations.length;
    console.log(`${res.violations.length ? 'FAIL' : 'pass'}  ${name}`);
    for (const v of res.violations) console.log(`      ${v.id} (${v.impact}): ${v.help} -> ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  }
  await b.close();
  process.exit(total ? 1 : 0);
})();
