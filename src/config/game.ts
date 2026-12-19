/**
 * Every tunable game number lives here (CLAUDE.md: one config module).
 * SPEC section 10. Calibration against a full year happens in M3.
 */

export const XP = {
  setLogged: 10,
  exerciseCompleted: 15,
  sessionCompleted: 100,
  weekCompleted: 250,
  /**
   * Tuned so PRs are about a third of a perfect year's XP (Casey's call). Retuned 19 Dec 2026 (65 to 48, and
   * 1 to 0.7 per 100 lb) when every load moved to 5 lb steps: smaller jumps mean more PRs and heavier loads.
   */
  personalRecord: 48,
  habitCompleted: 10,
  /** XP per 100 lb actually lifted. */
  per100LbLifted: 0.7,
} as const;

/** Lost gains (missed or skipped work) cost this many times the XP the same weight earns when lifted. */
export const LOST_GAINS_WEIGHT = 1.5;

/** Streak multiplier by consecutive completed weeks. Highest matching tier wins. */
export const STREAK_MULTIPLIERS = [
  { weeks: 16, multiplier: 1.5 },
  { weeks: 8, multiplier: 1.25 },
  { weeks: 3, multiplier: 1.1 },
] as const;

/**
 * XP to reach level n is round(base * (n - 1) ^ exponent). SPEC 10 starts at 1.6; the calibration
 * (npm run calibrate) plays a year through the real engine. 1.86 kept a perfect year at level 34, below Zeus.
 * 19 Dec 2026, Casey: "Reach Zeus in year one". At 1.7 Zeus (level 35) costs about 200k XP: a near-perfect
 * year reaches him in August and ends near level 47, and a good year with some misses reaches him in the autumn.
 */
export const LEVEL_CURVE = { base: 500, exponent: 1.7 } as const;

/** Total XP needed to reach level n. Level 1 is 0 XP. */
export function xpForLevel(n: number): number {
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`Level must be a positive integer, got ${n}`);
  return Math.round(LEVEL_CURVE.base * (n - 1) ** LEVEL_CURVE.exponent);
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

export type GodId = 'hermes' | 'apollo' | 'ares' | 'hephaestus' | 'dionysus' | 'poseidon' | 'hades' | 'zeus';

export interface God {
  id: GodId;
  name: string;
  epithet: string;
  domain: string;
  /** One line tying the god to the training. */
  lore: string;
  /** First level of this rank. */
  fromLevel: number;
}

/** The ascent, lowest to highest. Casey's order, from Hermes to Zeus. */
export const PANTHEON: readonly God[] = [
  { id: 'hermes', name: 'Hermes', epithet: 'The Swift', domain: 'Messenger, travel, speed', lore: 'Messenger of the gods. Every ascent starts the same way: show up, quickly and often.', fromLevel: 1 },
  { id: 'apollo', name: 'Apollo', epithet: 'The Radiant', domain: 'Sun, music, healing', lore: 'God of the sun and of healing. Clean form, steady rhythm, and recovery taken seriously.', fromLevel: 5 },
  { id: 'ares', name: 'Ares', epithet: 'The Warlike', domain: 'War', lore: 'God of war. Heavy sets met head on, without flinching.', fromLevel: 10 },
  { id: 'hephaestus', name: 'Hephaestus', epithet: 'The Forger', domain: 'Fire, metalwork, craft', lore: 'Smith of the gods. Strength hammered out one repetition at a time.', fromLevel: 15 },
  { id: 'dionysus', name: 'Dionysus', epithet: 'The Unbound', domain: 'Wine, festivals, ecstasy', lore: 'God of wine and ecstasy. The point where the work becomes something you enjoy.', fromLevel: 20 },
  { id: 'poseidon', name: 'Poseidon', epithet: 'The Earth-Shaker', domain: 'Sea, earthquakes, horses', lore: 'Lord of the sea and earthquakes. Legs and lungs that move the ground.', fromLevel: 25 },
  { id: 'hades', name: 'Hades', epithet: 'The Unseen', domain: 'The underworld', lore: 'Ruler of the underworld. The discipline of the weeks nobody sees.', fromLevel: 30 },
  { id: 'zeus', name: 'Zeus', epithet: 'King of the Gods', domain: 'Sky, thunder', lore: 'Sky and thunder, king of Olympus. A whole year, kept.', fromLevel: 35 },
];

/** The top rank. Reaching it, and every level-up after, plays the blue lightning. */
export const SUMMIT: GodId = 'zeus';

export function godForLevel(level: number): God {
  return [...PANTHEON].reverse().find((g) => level >= g.fromLevel) ?? PANTHEON[0]!;
}

export function nextGod(level: number): God | undefined {
  return PANTHEON.find((g) => g.fromLevel > level);
}

export type Celebration = 'none' | 'level_up' | 'ascension' | 'summit';

/** What to play when the level changes (SPEC 10). Several levels at once count as one. */
export function celebrationFor(fromLevel: number, toLevel: number): Celebration {
  if (toLevel <= fromLevel) return 'none';
  if (godForLevel(toLevel).id === SUMMIT) return 'summit';
  return godForLevel(toLevel).id !== godForLevel(fromLevel).id ? 'ascension' : 'level_up';
}

export interface Standing {
  xp: number;
  level: number;
  god: God;
  next?: God;
  /** XP earned inside the current level and the size of the level. */
  intoLevel: number;
  levelSpan: number;
  xpToNextGod?: number;
}

export function standingFor(xp: number): Standing {
  const level = levelForXp(xp);
  const floor = xpForLevel(level);
  const next = nextGod(level);
  return {
    xp,
    level,
    god: godForLevel(level),
    next,
    intoLevel: xp - floor,
    levelSpan: xpForLevel(level + 1) - floor,
    xpToNextGod: next ? xpForLevel(next.fromLevel) - xp : undefined,
  };
}
