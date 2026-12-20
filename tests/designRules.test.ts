import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The type and spacing rules Casey set on 2026-12-19 (SPEC section 11), checked against every
 * stylesheet so they cannot drift back. A line may opt out with a reason in a comment:
 * "type-ok: ..." for a size that is not CSS text (SVG user units), "space-ok: ..." for spacing.
 */
const SRC = join(__dirname, '..', 'src');
const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? cssFiles(path) : name.endsWith('.css') ? [path] : [];
  });

interface Line { file: string; n: number; raw: string; code: string }
const lines: Line[] = cssFiles(SRC).flatMap((path) =>
  readFileSync(path, 'utf8').split('\n').map((raw, i) => ({ file: path.slice(SRC.length + 1), n: i + 1, raw, code: raw.replace(/\/\*.*?\*\//g, '') })),
);
const at = (l: Line) => `${l.file}:${l.n}`;
const declarations = (prop: RegExp) =>
  lines.flatMap((l) => [...l.code.matchAll(new RegExp(`(?<![\\w-])(${prop.source})\\s*:\\s*([^;}]+)`, 'g'))].map((m) => ({ l, prop: m[1]!, value: m[2]!.trim() })));

const FAMILIES = ['IBM Plex Sans', 'Cinzel'];
const BANNED = /\b(Inter|Roboto|Open Sans|Lato|Arial|Helvetica|Segoe UI|system-ui|-apple-system|BlinkMacSystemFont|ui-sans-serif|Georgia|Times)\b/i;
const SCALE_PX = [13, 14, 16, 20, 28, 40, 56, 72];
const WEIGHTS = ['400', '600', '700'];
/** Multiples of 8, plus the three micro-steps. */
const onGrid = (px: number) => px % 8 === 0 || [4, 12, 20].includes(px);

describe('typography rules', () => {
  it('names no default or system typeface anywhere', () => {
    const hits = lines.filter((l) => /font/.test(l.code) && BANNED.test(l.code.replace(/var\([^)]*\)/g, '')));
    expect(hits.map(at)).toEqual([]);
  });

  it('uses two families only, each with nothing but a generic fallback', () => {
    const named = new Set<string>();
    for (const l of lines) for (const m of l.code.matchAll(/'([^']+)',\s*(sans-serif|serif)\s*;/g)) named.add(m[1]!);
    expect([...named].sort()).toEqual([...FAMILIES].sort());
    const literal = declarations(/font-family/).filter((d) => !/^var\(--(font|body|display)[\w-]*\)$/.test(d.value) && d.value !== 'inherit');
    expect(literal.map((d) => `${at(d.l)} ${d.value}`)).toEqual([]);
  });

  it('keeps every text size on the scale', () => {
    const sizes = [
      ...declarations(/font-size/).map((d) => ({ ...d, size: d.value })),
      ...declarations(/font/).filter((d) => d.value !== 'inherit').map((d) => ({ ...d, size: d.value.replace(/^\d{3}\s+/, '').split(/[\s/]/)[0]! })),
    ];
    const bad = sizes.filter(({ l, size }) => {
      if (/type-ok:/.test(l.raw)) return false;
      if (/^var\(--text-[\w]+\)$/.test(size) || size === '0' || /^[\d.]+em$/.test(size)) return false;
      // The welcome page is one painted scene scaled to the window, so its headline sizes are fluid.
      if (l.file.startsWith('welcome/') && /^(clamp|calc)\(/.test(size)) return false;
      if (/^clamp\(var\(--text-\w+\), [\d.]+vw, var\(--text-\w+\)\)$/.test(size)) return false;
      const px = /^([\d.]+)px$/.exec(size)?.[1] ?? (/^([\d.]+)rem$/.exec(size) ? String(Number(/^([\d.]+)rem$/.exec(size)![1]) * 16) : undefined);
      return px === undefined || !SCALE_PX.includes(Number(px));
    });
    expect(bad.map(({ l, size }) => `${at(l)} ${size}`)).toEqual([]);
  });

  it('defines the scale it checks', () => {
    const tokens = readFileSync(join(SRC, 'styles', 'tokens.css'), 'utf8');
    const px = [...tokens.matchAll(/--text-\w+:\s*([\d.]+)rem/g)].map((m) => Number(m[1]) * 16);
    expect(px).toEqual(SCALE_PX);
  });

  it('uses three weights: 400, 600 and 700', () => {
    const weights = [
      ...declarations(/font-weight/).map((d) => ({ l: d.l, w: d.value })),
      ...declarations(/font/).flatMap((d) => (/^(\d{3})\s/.test(d.value) ? [{ l: d.l, w: d.value.slice(0, 3) }] : [])),
    ];
    expect(weights.filter(({ w }) => !WEIGHTS.includes(w) && w !== 'inherit').map(({ l, w }) => `${at(l)} ${w}`)).toEqual([]);
  });
});

describe('spacing rules', () => {
  it('keeps padding, margins and gaps on the 8 px grid (4, 12 and 20 as micro-steps)', () => {
    const bad = declarations(/(?:padding|margin)(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?|gap|row-gap|column-gap/).flatMap((d) =>
      /space-ok:/.test(d.l.raw) ? [] : [...d.value.matchAll(/(-?\d*\.?\d+)px\b/g)].filter((m) => !onGrid(Math.abs(Number(m[1])))).map((m) => `${at(d.l)} ${d.prop}: ${m[0]}`),
    );
    expect(bad).toEqual([]);
  });

  it('keeps the spacing tokens on the same grid', () => {
    const tokens = readFileSync(join(SRC, 'styles', 'tokens.css'), 'utf8');
    const px = [...tokens.matchAll(/--s\d+:\s*(\d+)px/g)].map((m) => Number(m[1]));
    expect(px.length).toBeGreaterThan(5);
    expect(px.filter((n) => !onGrid(n))).toEqual([]);
  });
});

describe('depth rules', () => {
  it('has no soft drop shadows or glows outside the lightning celebration', () => {
    const allowed = /celebrate|bolt|lightning|zeus|flash|summit/;
    const soft = declarations(/box-shadow|text-shadow/).flatMap((d) => {
      if (/glow-ok:/.test(d.l.raw)) return [];
      const context = lines.filter((x) => x.file === d.l.file && x.n <= d.l.n && x.n > d.l.n - 4).map((x) => x.code).join(' ');
      if (allowed.test(context)) return [];
      const layers = d.value.replace(/\([^()]*(\([^()]*\)[^()]*)*\)/g, (m) => m.replace(/,/g, ' ')).split(',');
      return layers.filter((layer) => {
        if (/inset/.test(layer)) return false;
        const lengths = [...layer.replace(/(rgba?|color-mix|var)\([^)]*\)/g, '').matchAll(/(-?[\d.]+)(?:px)?(?=\s|$)/g)].map((m) => Number(m[1]));
        return (lengths[2] ?? 0) >= 8;
      }).map((layer) => `${at(d.l)} ${layer.trim().slice(0, 50)}`);
    });
    expect(soft).toEqual([]);
  });
});
