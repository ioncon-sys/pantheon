import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const token = (name: string): string => {
  const m = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(css);
  if (!m) throw new Error(`token --${name} not found`);
  return m[1]!;
};

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

// [foreground, background, minimum]. 4.5 for body text (WCAG AA), 3 for non-text UI.
const pairs: [string, string, number][] = [
  ...['bg', 'bg-top', 'bg-mid', 'surface', 'surface-2'].flatMap((bg): [string, string, number][] => [
    ['text', bg, 4.5],
    ['text-muted', bg, 4.5],
    ['gold', bg, 4.5],
    ['teal', bg, 4.5],
    ['bronze', bg, 4.5],
    ['ember', bg, 4.5],
  ]),
  ['text-faint', 'bg', 3], // inactive text only
  ['line-strong', 'surface', 3], // control edges (WCAG 1.4.11)
  ['line-strong', 'bg', 3],
  ['line-strong', 'bg-top', 3],
  ['text-faint', 'bg-top', 3],
  ['line-strong', 'surface-2', 2.6], // inner edge on raised controls; the fill already differs from the page
  ['bg', 'gold', 4.5], // label on a gold button
  ['bronze-ink', 'bronze', 4.5], // tick on a bronze check box
];

describe('palette contrast (WCAG AA)', () => {
  it.each(pairs)('%s on %s ≥ %s', (fg, bg, min) => {
    expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(min);
  });
});
