export interface DeloadTarget {
  load: number;
  /** True when no lighter load fits, so intensity drops through reps and RIR instead. */
  keepsLoad: boolean;
  why: string;
}

/**
 * Deload load for one exercise (SPEC 6, seed program.deload).
 * Takes the heaviest available load at or below multiplier x working. If that is a
 * bigger drop than minRatio allows (fixed dumbbells: 20 -> 10 lb), keeps the working
 * load and asks for the bottom of the rep range with 2 more reps in reserve.
 */
export function deloadTarget(working: number, available: readonly number[], multiplier: number, minRatio: number): DeloadTarget {
  const ceiling = working * multiplier;
  const below = available.filter((l) => l <= ceiling + 1e-9);
  const best = below.length ? Math.max(...below) : undefined;
  if (best !== undefined && best >= working * minRatio) {
    return { load: best, keepsLoad: false, why: `Deload week: ${best} lb is the closest load to ${Math.round(multiplier * 100)}% of ${working} lb.` };
  }
  const drop = best === undefined ? 'there is no lighter load' : `${best} lb would be too big a drop`;
  return {
    load: working,
    keepsLoad: true,
    why: `Deload week: ${drop}, so keep ${working} lb, do half the sets at the bottom of the rep range and stop 2 reps earlier.`,
  };
}
