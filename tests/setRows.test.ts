import { describe, expect, it } from 'vitest';
import { firstOpen, nextOpen, restClock, rowNeeds, rowSummary, seedFrom, type Row } from '../src/ui/setRows';

const row = (patch: Partial<Row> = {}): Row => ({ done: false, ...patch });

describe('which set opens next', () => {
  it('opens the first set still to do', () => {
    expect(firstOpen([row({ done: true }), row(), row()])).toBe(1);
  });
  it('opens nothing when every set is logged, so Save is the next step', () => {
    expect(firstOpen([row({ done: true }), row({ done: true })])).toBeUndefined();
  });
  it('moves to the set after the one just ticked', () => {
    expect(nextOpen([row({ done: true }), row(), row()], 0)).toBe(1);
  });
  it('skips sets already done', () => {
    expect(nextOpen([row({ done: true }), row({ done: true }), row()], 0)).toBe(2);
  });
  it('goes back to a set that was passed over once the last one is ticked', () => {
    expect(nextOpen([row(), row({ done: true }), row({ done: true })], 2)).toBe(0);
  });
  it('closes everything after the final tick', () => {
    expect(nextOpen([row({ done: true }), row({ done: true })], 1)).toBeUndefined();
  });
});

describe('a folded set in one line', () => {
  it('shows weight and reps', () => {
    expect(rowSummary(row({ load: 50, reps: 8 }), 'reps', 'main')).toBe('50 lb × 8');
    expect(rowSummary(row({ load: 27.5, reps: 1 }), 'reps', 'main')).toBe('27.5 lb × 1');
  });
  it('shows only the weight until reps are in', () => {
    expect(rowSummary(row({ load: 50 }), 'reps', 'main')).toBe('50 lb');
  });
  it('counts reps alone for bodyweight work, and names added weight as extra', () => {
    expect(rowSummary(row({ reps: 8 }), 'reps', 'none')).toBe('8 reps');
    expect(rowSummary(row({ reps: 1 }), 'reps', 'added')).toBe('1 rep');
    expect(rowSummary(row({ reps: 6, load: 5 }), 'reps', 'added')).toBe('6 reps + 5 lb');
    expect(rowSummary(row({ reps: 6, load: 0 }), 'reps', 'added')).toBe('6 reps');
    expect(rowSummary(row({ load: 5 }), 'reps', 'added')).toBe('+ 5 lb');
  });
  it('ignores a weight the exercise does not use', () => {
    expect(rowSummary(row({ reps: 12, load: 20 }), 'reps', 'none')).toBe('12 reps');
  });
  it('shows holds in seconds', () => {
    expect(rowSummary(row({ seconds: 45 }), 'timed', 'added')).toBe('45 s');
    expect(rowSummary(row({ seconds: 45, load: 10 }), 'timed', 'added')).toBe('45 s + 10 lb');
  });
  it('shows carries as weight and distance', () => {
    expect(rowSummary(row({ load: 40, distance_m: 30 }), 'carry', 'main')).toBe('40 lb · 30 m');
    expect(rowSummary(row({ distance_m: 30 }), 'carry', 'main')).toBe('30 m');
  });
  it('shows a sprint by its time, not its distance or rest', () => {
    expect(rowSummary(row({ time_sec: 5.42, distance_m: 40, seconds: 90, reps: 1 }), 'sprint', 'none')).toBe('5.4 s');
  });
  it('is empty when nothing is entered', () => {
    expect(rowSummary(row(), 'reps', 'main')).toBe('');
    expect(rowSummary(row({ distance_m: 40, seconds: 90 }), 'sprint', 'none')).toBe('');
    expect(rowSummary(row(), 'timed', 'added')).toBe('');
  });
});

describe('what a set needs before it can be ticked', () => {
  it('needs reps', () => {
    expect(rowNeeds(row({ load: 50 }), 'reps', true)).toBe('reps');
    expect(rowNeeds(row({ load: 50, reps: 8 }), 'reps', true)).toBeUndefined();
  });
  it('counts zero reps as an answer', () => {
    expect(rowNeeds(row({ reps: 0 }), 'reps', false)).toBeUndefined();
  });
  it('needs a weight first when the exercise is loaded', () => {
    expect(rowNeeds(row({ reps: 8 }), 'reps', true)).toBe('a weight');
    expect(rowNeeds(row({ reps: 8 }), 'reps', false)).toBeUndefined();
  });
  it('needs seconds for a hold', () => {
    expect(rowNeeds(row(), 'timed', false)).toBe('seconds');
    expect(rowNeeds(row({ seconds: 30 }), 'timed', false)).toBeUndefined();
  });
  it('lets a sprint run or a carry be ticked as it is', () => {
    expect(rowNeeds(row(), 'sprint', false)).toBeUndefined();
    expect(rowNeeds(row(), 'carry', false)).toBeUndefined();
  });
});

describe('where an empty stepper starts', () => {
  it('starts from the nearest earlier set that has a value', () => {
    const rows = [row({ reps: 8 }), row(), row()];
    expect(seedFrom(rows, 2, 'reps')).toBe(8);
  });
  it('does not look at later sets', () => {
    expect(seedFrom([row(), row({ load: 50 })], 0, 'load')).toBeUndefined();
  });
  it('has nothing to offer on the first set', () => {
    expect(seedFrom([row({ reps: 8 })], 0, 'reps')).toBeUndefined();
  });
});

describe('rest as a clock', () => {
  it('shows minutes and seconds', () => {
    expect(restClock(90)).toBe('1:30');
    expect(restClock(150)).toBe('2:30');
    expect(restClock(20)).toBe('0:20');
    expect(restClock(60)).toBe('1:00');
  });
});
