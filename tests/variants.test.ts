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

  it('home stand-in for leg curls is a B-stance deadlift, each side; the office machines keep 10-12', () => {
    for (const id of ['lb_2a', 'la_3b']) {
      expect(prescriptionAt(item(id), 'home')).toMatchObject({ exercise: 'B-stance DB Romanian deadlift', sets: 3, reps_min: 8, reps_max: 12, per_side: true });
      expect(prescriptionAt(item(id), 'home').cue).toMatch(/Stop before your lower back rounds/);
      expect(prescriptionAt(item(id), 'office')).toMatchObject({ exercise: expect.stringMatching(/leg curl/i), sets: 3, reps_min: 10, reps_max: 12, per_side: false });
    }
  });

  it('a plain-text variant inherits the item prescription', () => {
    expect(prescriptionAt(item('ua_1a'), 'home')).toMatchObject({ exercise: 'Flat DB bench press', sets: 4, reps_min: 6, reps_max: 10, rest_sec: 90, per_side: false });
  });

  it('a location can carry its own form cue; otherwise the item cue applies', () => {
    expect(prescriptionAt(item('la_1'), 'office').cue).toMatch(/^Feet slightly forward/);
    expect(prescriptionAt(item('la_1'), 'home').cue).toMatch(/^Heels on a plate/);
    expect(prescriptionAt(item('la_3b'), 'office').cue).toBe('Lean your torso forward.');
    expect(prescriptionAt(item('la_2'), 'home').cue).toBeUndefined();
  });

  it("side notes join the location's own with the item's", () => {
    expect(prescriptionAt(item('la_2'), 'home').note).toBe('First to cut if short on time.');
    expect(prescriptionAt(item('ua_1a'), 'home').note).toBe('4th set can be done alone.');
    expect(prescriptionAt(item('ua_3'), 'home').note).toBeUndefined();
  });

  it('every exercise name is short and plain enough for one line', () => {
    for (const s of seed.sessions) for (const i of s.items) for (const loc of ['home', 'office'] as const) {
      const name = prescriptionAt(i, loc).exercise;
      expect(name, `${i.id}@${loc}`).not.toMatch(/[(),]| or /);
      expect(name.length, `${i.id}@${loc}: ${name}`).toBeLessThanOrEqual(32);
    }
  });

  it('the back-safety cues stay on the exercises they protect', () => {
    expect(prescriptionAt(item('lb_1'), 'home').cue).toBe('Stop before your lower back rounds.');
    expect(prescriptionAt(item('lb_1'), 'office').cue).toBe('Stop before your lower back rounds.');
    expect(prescriptionAt(item('sc_1'), 'home').cue).toMatch(/hill sprints or skip/);
    expect(prescriptionAt(item('la_6'), 'home').cue).toMatch(/Stop before your lower back sags/);
  });

  it('items without variants fall back to the exercise name', () => {
    expect(prescriptionAt(item('sc_5'), 'home').exercise).toBe('Dead bug');
  });
});
