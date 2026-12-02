import { describe, expect, it } from 'vitest';
import { loggedLine, targetLine } from '../src/ui/targetText';
import type { VariantInfo } from '../src/week/targets';

const info = (mode: VariantInfo['mode']) => ({ mode }) as VariantInfo;

describe('target text', () => {
  it('spells out added weight on bodyweight moves', () => {
    expect(targetLine({ status: 'set', sets: 3, load: 2.5, reps: [8, 7, 7], why: '', flags: [] }, info('reps'))).toBe('Bodyweight + 2.5 lb × 8, 7, 7');
    expect(targetLine({ status: 'set', sets: 3, reps: [10, 10, 10], why: '', flags: [] }, info('reps'))).toBe('Bodyweight × 10');
  });
  it('keeps loaded lifts short', () => {
    expect(targetLine({ status: 'set', sets: 4, load: 20, reps: [13, 13, 12, 13], why: '', flags: [] }, info('load'))).toBe('20 lb × 13, 13, 12, 13');
    expect(loggedLine([{ load: 20, reps: 12 }, { load: 20, reps: 11 }], info('load'), false)).toBe('20 lb × 12, 11');
  });
});
