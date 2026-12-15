// Draws the laurel and frame ornaments in src/assets/ornament (run: node scripts/ornaments.mjs).
// Everything is plain SVG paths, so the files stay small and sharp at any size.
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../src/assets/ornament/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const n = (v) => Number(v.toFixed(2));
const rad = (deg) => (deg * Math.PI) / 180;
const GOLD = '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe6a6"/><stop offset=".5" stop-color="#e0b04e"/><stop offset="1" stop-color="#a87726"/></linearGradient>';

/** A leaf: a pointed lens from (x, y), `len` long, heading `dir` degrees. */
function leaf(x, y, dir, len, wide) {
  const c = Math.cos(rad(dir));
  const s = Math.sin(rad(dir));
  const at = (u, v) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
  return `M${at(0, 0)}Q${at(len * 0.45, -wide)} ${at(len, 0)}Q${at(len * 0.55, wide)} ${at(0, 0)}Z`;
}

/** A laurel branch along a circle arc: leaves alternate outward and inward, one at the tip. */
function branch({ cx, cy, r, from, to, pairs, len, wide, splay = 34 }) {
  const turn = Math.sign(to - from);
  const leaves = [];
  for (let i = 0; i < pairs; i++) {
    const a = from + ((to - from) * (i + 0.35)) / pairs;
    const x = cx + r * Math.cos(rad(a));
    const y = cy + r * Math.sin(rad(a));
    const heading = a + 90 * turn;
    const grow = 1 - (0.3 * i) / pairs;
    leaves.push(leaf(x, y, heading + splay * turn, len * grow, wide), leaf(x, y, heading - splay * turn, len * grow * 0.86, wide * 0.9));
  }
  const tipX = cx + r * Math.cos(rad(to));
  const tipY = cy + r * Math.sin(rad(to));
  leaves.push(leaf(tipX, tipY, to + 90 * turn, len * 0.7, wide * 0.9));
  const p = (a) => `${n(cx + r * Math.cos(rad(a)))} ${n(cy + r * Math.sin(rad(a)))}`;
  const stem = `M${p(from)}A${r} ${r} 0 0 ${turn > 0 ? 1 : 0} ${p(to)}`;
  return { leaves: leaves.join(''), stem };
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${GOLD}</defs>${body}</svg>\n`;
const draw = (b, stemWidth) => `<path d="${b.stem}" fill="none" stroke="url(#g)" stroke-width="${stemWidth}" stroke-linecap="round"/><path d="${b.leaves}" fill="url(#g)"/>`;

// The two sides of a title: a branch that curves like an opening bracket, and its mirror image.
const side = branch({ cx: 47, cy: 28, r: 38, from: 143, to: 212, pairs: 5, len: 11.5, wide: 2.7 });
writeFileSync(new URL('laurel.svg', OUT), svg(24, 52, draw(side, 1)));
writeFileSync(new URL('laurel-r.svg', OUT), svg(24, 52, `<g transform="translate(24 0) scale(-1 1)">${draw(side, 1)}</g>`));

// A full wreath, open at the top: the week's progress sits inside it.
const left = branch({ cx: 50, cy: 50, r: 39, from: 97, to: 248, pairs: 9, len: 15, wide: 3.6, splay: 30 });
const right = branch({ cx: 50, cy: 50, r: 39, from: 83, to: -68, pairs: 9, len: 15, wide: 3.6, splay: 30 });
writeFileSync(new URL('wreath.svg', OUT), svg(100, 100, draw(left, 1.4) + draw(right, 1.4)));

/** A fine frame for border-image: a gold rim, then an inner line with a small square knot in each corner. */
function frame(rim, line, knot) {
  const size = 48;
  const inner = 11;
  const k = 8;
  const corner = (x, y) => `<rect x="${x - k / 2}" y="${y - k / 2}" width="${k}" height="${k}" fill="#2a1c0e" stroke="${knot}" stroke-width="1.5"/>`;
  const far = size - inner;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset=".5" stop-color="${rim[1]}"/><stop offset="1" stop-color="${rim[2]}"/></linearGradient></defs>` +
    `<rect x="1.5" y="1.5" width="${size - 3}" height="${size - 3}" rx="9" fill="none" stroke="url(#g)" stroke-width="3"/>` +
    `<rect x="${inner}" y="${inner}" width="${size - 2 * inner}" height="${size - 2 * inner}" fill="none" stroke="${line}" stroke-width="1.5"/>` +
    corner(inner, inner) + corner(far, inner) + corner(inner, far) + corner(far, far) +
    '</svg>\n'
  );
}
writeFileSync(new URL('frame.svg', OUT), frame(['#e9c878', '#b98a35', '#8a6424'], '#a57c33', '#c79a45'));
writeFileSync(new URL('frame-on.svg', OUT), frame(['#fff1c4', '#f3cb6b', '#d19a35'], '#f3cb6b', '#ffe7a3'));

// The prompt card: two fine lines with scooped corners, over its own bronze panel.
function scooped() {
  const size = 72;
  const path = (inset, scoop) => {
    const a = inset;
    const b = size - inset;
    const s = scoop;
    return `M${a + s} ${a}H${b - s}A${s} ${s} 0 0 0 ${b} ${a + s}V${b - s}A${s} ${s} 0 0 0 ${b - s} ${b}H${a + s}A${s} ${s} 0 0 0 ${a} ${b - s}V${a + s}A${s} ${s} 0 0 0 ${a + s} ${a}Z`;
  };
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a17"/><stop offset="1" stop-color="#241a0f"/></linearGradient></defs>` +
    `<path d="${path(1, 10)}" fill="url(#p)" stroke="#c79a45" stroke-width="1.6"/>` +
    `<path d="${path(6, 8.5)}" fill="none" stroke="#8e6b2c" stroke-width="1.2"/>` +
    '</svg>\n'
  );
}
writeFileSync(new URL('card.svg', OUT), scooped());

/**
 * The badge card frame for border-image: a gold rim and a fine line, a strip of Greek key along each side
 * and a small flower with two scrolls in each corner. The strip repeats every 6 units, so the edges tile cleanly.
 */
function badgeFrame(rim, line, key) {
  const size = 72;
  const unit = 6;
  const hook = (i) => `M${i * unit + 0.5} 0.4V4.6H${i * unit + 4.4}V2.1H${i * unit + 2.4}`;
  const strip = `M0 0.4H${4 * unit}` + [0, 1, 2, 3].map(hook).join('');
  const sides = [
    `translate(24 7)`,
    `translate(${size - 7} 24) rotate(90)`,
    `translate(${size - 24} ${size - 7}) rotate(180)`,
    `translate(7 ${size - 24}) rotate(270)`,
  ].map((t) => `<path transform="${t}" d="${strip}"/>`).join('');
  const petals = leaf(0, 0, 45, 8.5, 2.5) + leaf(0, 0, 225, 5.5, 2.1) + leaf(0, 0, 135, 5.5, 2.1) + leaf(0, 0, 315, 5.5, 2.1);
  const scroll = 'M2.6 -2.9C4.6 -6.4 9.6 -6.6 10.2 -3.6C10.5 -1.7 8.2 -1.2 7.7 -2.8';
  const corner = (x, y, turn) =>
    `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="${petals}" fill="${key}"/><path d="${scroll}" fill="none" stroke="${key}" stroke-width=".8" stroke-linecap="round"/>` +
    `<path d="${scroll}" transform="matrix(0 1 1 0 0 0)" fill="none" stroke="${key}" stroke-width=".8" stroke-linecap="round"/><circle r="1.3" fill="${rim[0]}"/></g>`;
  const c = 13.5;
  const far = size - c;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset=".5" stop-color="${rim[1]}"/><stop offset="1" stop-color="${rim[2]}"/></linearGradient></defs>` +
    `<rect x=".75" y=".75" width="${size - 1.5}" height="${size - 1.5}" rx="9.25" fill="none" stroke="url(#g)" stroke-width="1.5"/>` +
    `<rect x="3.6" y="3.6" width="${size - 7.2}" height="${size - 7.2}" rx="6.4" fill="none" stroke="${line}" stroke-width=".8"/>` +
    `<g fill="none" stroke="${key}" stroke-width=".8">${sides}</g>` +
    corner(c, c, 0) + corner(far, c, 90) + corner(far, far, 180) + corner(c, far, 270) +
    '</svg>\n'
  );
}
writeFileSync(new URL('badge.svg', OUT), badgeFrame(['#d9b667', '#a57c33', '#7d5b22'], '#8e6b2c', '#b08a43'));
writeFileSync(new URL('badge-on.svg', OUT), badgeFrame(['#fff1c4', '#f3cb6b', '#c9942f'], '#d2a64a', '#f0cf7e'));

// Settings cards: a small Greek-key bracket tucked inside each corner (Casey's Settings mockup, 2026-12-15).
// Only the corners are drawn, so as a border-image the edges and middle stay clear.
function keyCorners() {
  const size = 64;
  const one = '<path d="M1 23V1h22M4.6 10.6v-6h6v6h-3.3V7.9"/>';
  const at = (sx, sy) => `<g transform="translate(${sx < 0 ? size : 0} ${sy < 0 ? size : 0}) scale(${sx} ${sy})">${one}</g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<g fill="none" stroke="#c79a45" stroke-width="1.1" stroke-linecap="square">${at(1, 1)}${at(-1, 1)}${at(1, -1)}${at(-1, -1)}</g></svg>\n`
  );
}
writeFileSync(new URL('key-corners.svg', OUT), keyCorners());
