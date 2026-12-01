import { describe, expect, it } from 'vitest';
import { seed } from '../src/seed/load';
import { prescriptionAt } from '../src/seed/variants';

const item = (id: string) => seed.sessions.flatMap((s) => s.items).find((i) => i.id === id)!;

describe('per-location prescriptions', () => {
  it('home goblet squat uses its own 8-12 range; office Smith squat keeps 6-8', () => {
    expect(prescriptionAt(item('la_1'), 'home')).toMatchObject({ exercise: expect.stringMatching(/goblet/), sets: 3, reps_min: 8, reps_max: 12, rest_sec: 120 });
    expect(prescriptionAt(item('la_1'), 'office')).toMatchObject({ exercise: expect.stringMatching(/Smith squat/), sets: 3, reps_min: 6, reps_max: 8, rest_sec: 150 });
  });

  it('home stand-in for leg extension is 2 x 12-15 split squats per side', () => {
    expect(prescriptionAt(item('la_3a'), 'home')).toMatchObject({ sets: 2, reps_min: 12, reps_max: 15, per_side: true });
    expect(prescriptionAt(item('la_3a'), 'office')).toMatchObject({ sets: 3, reps_min: 10, reps_max: 15, per_side: false });
  });

  it('a plain-text variant inherits the item prescription', () => {
    expect(prescriptionAt(item('ua_1a'), 'home')).toEqual({ exercise: 'Flat DB bench press', sets: 4, reps_min: 6, reps_max: 10, rest_sec: 90, per_side: false });
  });

  it('items without variants fall back to the exercise name', () => {
    expect(prescriptionAt(item('sc_5'), 'home').exercise).toBe('Dead bug');
  });
});
