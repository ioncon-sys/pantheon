import { describe, expect, it } from 'vitest';
import { godForLevel, PANTHEON } from '../src/config/game';
import { LAST_MYTH_LEVEL, MYTHS, mythForLevel, mythsForGod } from '../src/config/myths';

describe('myths', () => {
  it('has one story for every level from 1 to the last, each in its own god\'s band', () => {
    MYTHS.forEach((m, i) => {
      expect(m.level).toBe(i + 1);
      expect(m.god).toBe(godForLevel(m.level).id);
      expect(m.title.length).toBeGreaterThan(0);
      expect(m.body.length).toBeGreaterThanOrEqual(2);
      expect(m.sources.length).toBeGreaterThanOrEqual(1);
    });
    expect(LAST_MYTH_LEVEL).toBe(50);
  });

  it('gives every god a story per level, and Zeus his own myths before his children\'s', () => {
    for (const g of PANTHEON) {
      const next = PANTHEON[PANTHEON.indexOf(g) + 1];
      const count = mythsForGod(g.id).length;
      expect(count).toBe(next ? next.fromLevel - g.fromLevel : LAST_MYTH_LEVEL - g.fromLevel + 1);
    }
    const zeus = mythsForGod('zeus');
    const firstChild = zeus.findIndex((m) => m.about);
    expect(firstChild).toBeGreaterThan(0);
    expect(zeus.slice(firstChild).every((m) => m.about?.includes('son of Zeus') || m.about?.includes('daughter of Zeus'))).toBe(true);
  });

  it('brings the Zeus stories round again above the last level', () => {
    expect(mythForLevel(1).title).toBe('The cattle of Apollo');
    expect(mythForLevel(LAST_MYTH_LEVEL + 1)).toBe(mythForLevel(35));
    expect(mythForLevel(LAST_MYTH_LEVEL + 17)).toBe(mythForLevel(35));
    expect(mythForLevel(LAST_MYTH_LEVEL + 2)).toBe(mythForLevel(36));
  });

  it('keeps titles unique', () => {
    expect(new Set(MYTHS.map((m) => m.title)).size).toBe(MYTHS.length);
  });
});
