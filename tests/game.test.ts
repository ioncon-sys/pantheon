import { describe, expect, it } from 'vitest';
import { LEVEL_CURVE, celebrationFor, godForLevel, levelForXp, PANTHEON, standingFor, xpForLevel } from '../src/config/game';

describe('levels', () => {
  it('follows round(500 * (n - 1) ^ exponent)', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(500);
    expect(xpForLevel(5)).toBe(Math.round(500 * 4 ** LEVEL_CURVE.exponent));
    expect(xpForLevel(35)).toBe(Math.round(500 * 34 ** LEVEL_CURVE.exponent));
  });

  it('inverts cleanly at every boundary', () => {
    for (let n = 1; n <= 50; n++) {
      expect(levelForXp(xpForLevel(n))).toBe(n);
      if (n > 1) expect(levelForXp(xpForLevel(n) - 1)).toBe(n - 1);
    }
  });
});

describe('the ascent', () => {
  it('climbs Hermes to Zeus in eight ranks, five levels apart, Zeus at 35', () => {
    expect(PANTHEON.map((g) => g.name)).toEqual(['Hermes', 'Apollo', 'Ares', 'Hephaestus', 'Dionysus', 'Poseidon', 'Hades', 'Zeus']);
    expect(PANTHEON.map((g) => g.fromLevel)).toEqual([1, 5, 10, 15, 20, 25, 30, 35]);
    expect(godForLevel(4).name).toBe('Hermes');
    expect(godForLevel(34).name).toBe('Hades');
    expect(godForLevel(60).name).toBe('Zeus');
  });

  it('case 11: level 35 is the summit, level 10 an ascension, level 6 a level-up', () => {
    expect(celebrationFor(34, 35)).toBe('summit');
    expect(celebrationFor(35, 36)).toBe('summit');
    expect(celebrationFor(9, 10)).toBe('ascension');
    expect(celebrationFor(5, 6)).toBe('level_up');
    expect(celebrationFor(3, 6)).toBe('ascension');
    expect(celebrationFor(6, 6)).toBe('none');
  });

  it('reports progress inside the level and to the next god', () => {
    expect(standingFor(0)).toMatchObject({ level: 1, intoLevel: 0, levelSpan: 500, god: { id: 'hermes' }, next: { id: 'apollo' }, xpToNextGod: xpForLevel(5) });
    expect(standingFor(750)).toMatchObject({ level: 2, intoLevel: 250 });
    expect(standingFor(xpForLevel(40)).next).toBeUndefined();
  });
});
