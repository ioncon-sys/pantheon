import type { Seed } from './schema';

/** The seed with Casey's program settings applied (deload rhythm). */
export function withProgram(seed: Seed, p: { deloadEvery?: number } | undefined): Seed {
  if (!p?.deloadEvery) return seed;
  return { ...seed, program: { ...seed.program, deload: { ...seed.program.deload, every_n_weeks: p.deloadEvery } } };
}
