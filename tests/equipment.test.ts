import { describe, expect, it } from 'vitest';
import { equipmentOf, loadAtOrBelow, loadScale, nextLoad } from '../src/engine/equipment';
import { seed } from '../src/seed/load';
import { prescriptionAt } from '../src/seed/variants';

describe('equipment per variant', () => {
  it('classifies every variant (reviewable snapshot)', () => {
    const map = Object.fromEntries(
      seed.sessions.flatMap((s) =>
        s.items.flatMap((i) => (['home', 'office'] as const).map((loc) => [`${i.id}@${loc}`, equipmentOf(i, prescriptionAt(i, loc), loc, s.location)])),
      ),
    );
    expect(map).toMatchInlineSnapshot(`
      {
        "la_1@home": "dumbbell",
        "la_1@office": "smith",
        "la_2@home": "dumbbell",
        "la_2@office": "dumbbell",
        "la_3a@home": "dumbbell",
        "la_3a@office": "machine",
        "la_3b@home": "bodyweight",
        "la_3b@office": "machine",
        "la_4@home": "dumbbell",
        "la_4@office": "smith",
        "la_5@home": "bodyweight",
        "la_5@office": "bodyweight",
        "la_6@home": "bodyweight",
        "la_6@office": "bodyweight",
        "la_7@home": "bodyweight",
        "la_7@office": "machine",
        "lb_1@home": "dumbbell",
        "lb_1@office": "smith",
        "lb_2a@home": "bodyweight",
        "lb_2a@office": "machine",
        "lb_2b@home": "dumbbell",
        "lb_2b@office": "smith",
        "lb_3@home": "dumbbell",
        "lb_3@office": "smith",
        "lb_4@home": "bodyweight",
        "lb_4@office": "machine",
        "lb_5@home": "dumbbell",
        "lb_5@office": "machine",
        "lb_6@home": "bodyweight",
        "lb_6@office": "machine",
        "sc_0@home": "none",
        "sc_0@office": "none",
        "sc_1@home": "none",
        "sc_1@office": "none",
        "sc_2@home": "bodyweight",
        "sc_2@office": "bodyweight",
        "sc_3@home": "bodyweight",
        "sc_3@office": "bodyweight",
        "sc_4@home": "dumbbell",
        "sc_4@office": "dumbbell",
        "sc_5@home": "bodyweight",
        "sc_5@office": "bodyweight",
        "sc_6@home": "bodyweight",
        "sc_6@office": "bodyweight",
        "sc_7@home": "bodyweight",
        "sc_7@office": "bodyweight",
        "ua_1a@home": "dumbbell",
        "ua_1a@office": "dumbbell",
        "ua_1b@home": "bodyweight",
        "ua_1b@office": "bodyweight",
        "ua_2a@home": "bodyweight",
        "ua_2a@office": "smith",
        "ua_2b@home": "dumbbell",
        "ua_2b@office": "dumbbell",
        "ua_3@home": "dumbbell",
        "ua_3@office": "machine",
        "ua_4@home": "dumbbell",
        "ua_4@office": "machine",
        "ua_5a@home": "dumbbell",
        "ua_5a@office": "machine",
        "ua_5b@home": "dumbbell",
        "ua_5b@office": "dumbbell",
        "ub_1a@home": "dumbbell",
        "ub_1a@office": "smith",
        "ub_1b@home": "bodyweight",
        "ub_1b@office": "machine",
        "ub_2a@home": "dumbbell",
        "ub_2a@office": "machine",
        "ub_2b@home": "dumbbell",
        "ub_2b@office": "machine",
        "ub_3a@home": "bodyweight",
        "ub_3a@office": "bodyweight",
        "ub_3b@home": "dumbbell",
        "ub_3b@office": "machine",
        "ub_4a@home": "dumbbell",
        "ub_4a@office": "dumbbell",
        "ub_4b@home": "dumbbell",
        "ub_4b@office": "machine",
        "ub_5a@home": "dumbbell",
        "ub_5a@office": "barbell",
        "ub_5b@home": "dumbbell",
        "ub_5b@office": "dumbbell",
      }
    `);
  });

  it('every load steps 5 lb with no ceiling, home dumbbells included', () => {
    for (const loc of ['home', 'office'] as const) {
      const db = loadScale('dumbbell', loc, seed)!;
      expect(db).toEqual({ kind: 'step', step: 5, min: 5 });
      expect(nextLoad(db, 20)).toBe(25);
      expect(nextLoad(db, 65)).toBe(70);
    }
    expect(loadScale('bodyweight', 'home', seed)).toEqual({ kind: 'step', step: 5, min: 0 });
  });

  it('Smith steps 5 lb from its 30 lb empty bar', () => {
    const smith = loadScale('smith', 'office', seed)!;
    expect(smith.kind === 'step' && smith.min).toBe(30);
    expect(nextLoad(smith, 95)).toBe(100);
    expect(loadAtOrBelow(smith, 121.5)).toBe(120);
  });
});
