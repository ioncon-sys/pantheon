import type { Location } from '../../seed/schema';
import { prescriptionAt } from '../../seed/variants';
import type { WeekPlan } from '../../week/plan';
import { formatRx } from '../../week/rx';
import { muscleMap, type Region } from './regions';

export interface MuscleExercise {
  itemId: string;
  exercise: string;
  /** Main when the muscle is the exercise's first listed one; otherwise it helps. */
  kind: 'main' | 'also';
  /** Sets and reps for the week, e.g. "4 × 6–10". Missing while the exercise has not started yet. */
  rx?: string;
  /** Set when the exercise joins the program in a later week. */
  fromWeek?: number;
}

export interface MuscleSession {
  sessionId: string;
  name: string;
  location: Location;
  exercises: MuscleExercise[];
}

/**
 * Every exercise in the program that trains a muscle, session by session in the week's order.
 * Names, sets and reps follow the place each session is done that week.
 */
export function exercisesFor(plan: WeekPlan, region: Region, isDeload: boolean): MuscleSession[] {
  return plan.sessions
    .map((session): MuscleSession => ({
      sessionId: session.template.id,
      name: session.template.name,
      location: session.location,
      exercises: session.template.items.flatMap((item): MuscleExercise[] => {
        const kind = muscleMap(item.muscles ?? []).get(region);
        if (!kind) return [];
        const planned = session.items.find((i) => i.template.id === item.id);
        const exercise = prescriptionAt(item, session.location).exercise;
        return planned
          ? [{ itemId: item.id, exercise, kind, rx: formatRx(planned, isDeload).split(' · ')[0] }]
          : [{ itemId: item.id, exercise, kind, fromWeek: item.from_week }];
      }),
    }))
    .filter((s) => s.exercises.length > 0);
}
