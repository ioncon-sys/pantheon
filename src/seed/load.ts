import rawSeed from '../../data/program.seed.json';
import { seedSchema, type Seed } from './schema';

export class SeedValidationError extends Error {
  constructor(readonly issues: string[]) {
    super(`Program seed is invalid:\n- ${issues.join('\n- ')}`);
  }
}

export function parseSeed(raw: unknown): Seed {
  const result = seedSchema.safeParse(raw);
  if (!result.success) {
    throw new SeedValidationError(result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`));
  }
  return result.data;
}

/** The validated program. Throws at startup if data/program.seed.json is invalid. */
export const seed: Seed = parseSeed(rawSeed);
