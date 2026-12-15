import { z } from 'zod';
import { isLocalDate, isoWeekday, mondayOf, addDays, type LocalDate } from '../date/civil';

/** Every object is .strict(): an unknown field in the seed file is a validation error. */

const localDateStr = z.string().refine(isLocalDate, 'must be a valid YYYY-MM-DD date').transform((s) => s as LocalDate);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'must be HH:MM');
const weekday = z.number().int().min(1).max(7);
const rirRange = z.string().regex(/^\d+(-\d+)?$/, 'must look like "2" or "1-3"');
const posInt = z.number().int().positive();

const celebration = z
  .object({
    effect: z.literal('lightning'),
    color: z.enum(['gold_white', 'electric_blue']),
    duration_ms: posInt,
    skippable: z.boolean(),
    scale: z.string().optional(),
  })
  .strict();

const programSchema = z
  .object({
    name: z.string(),
    version: posInt,
    start_date: localDateStr,
    review_date: localDateStr,
    timezone: z.string().min(1),
    week_starts_on: z.literal('monday'),
    default_units: z.enum(['lb', 'kg']),
    bodyweight_lb: z.number().positive(),
    body_fat_pct_start: z.number().positive(),
    goal: z.string(),
    session_length_target_min: posInt,
    deload: z
      .object({
        every_n_weeks: posInt,
        set_multiplier: z.number().positive().max(1),
        load_multiplier: z.number().positive().max(1),
        note: z.string(),
        fixed_load_rule: z.object({ min_ratio: z.number().positive().max(1), note: z.string() }).strict(),
      })
      .strict(),
    week_1_overrides: z.array(z.object({ session_id: z.string(), scheduled_date: localDateStr, reason: z.string() }).strict()),
    /** The Sunday that closes week 1: the first one on or after start_date, or the one after it for a late-week start. */
    first_week_end_date: localDateStr,
    first_week_note: z.string().optional(),
    streak: z
      .object({
        rule: z.literal('all_items_done_or_excused'),
        threshold_pct: z.number().min(0).max(100),
        excused_reasons: z.array(z.enum(['sick', 'injury_or_pain'])),
        counts_against: z.array(z.enum(['skipped', 'missed'])),
      })
      .strict(),
    notifications: z
      .object({
        daily_nudge: z.boolean(),
        default_time: hhmm,
        friday_check: z.boolean(),
        timezone: z.string(),
        weigh_in_prompt: z
          .object({
            day: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
            time: hhmm,
            in_app_card: z.boolean(),
            notification: z.boolean(),
          })
          .strict(),
      })
      .strict(),
    sign_in: z.literal('google'),
    variants_note: z.string(),
    celebrations: z
      .object({
        level_up: celebration,
        rank_up: celebration,
        god_rank: celebration.extend({ rank: z.string(), level: posInt, applies_to: z.string() }).strict(),
        accessibility: z.string(),
      })
      .strict(),
    rest_timer_default: z.boolean(),
    haptics_default: z.boolean(),
  })
  .strict();

const numOrNote = z.union([z.number().positive(), z.string()]);

const progressionSchema = z
  .object({
    default_rule: z.literal('double_progression'),
    description: z.string(),
    hold_rule: z.string(),
    stall_flag_weeks: posInt,
    equipment_profiles: z
      .object({
        home: z
          .object({
            dumbbells_lb_per_hand: z.array(z.number().positive()).min(1),
            dumbbell_note: z.string(),
            micro_plates_lb: z.array(z.number().positive()),
            micro_plates_note: z.string(),
            other: z.array(z.string()),
          })
          .strict(),
        office: z
          .object({
            smith_machine: z
              .object({ plate_increment_lb_total: z.number().positive(), note: z.string(), empty_bar_lb: z.number().nonnegative() })
              .strict(),
            cables_and_machines: z.object({ stack_increment_lb: numOrNote }).strict(),
            dumbbells_lb_per_hand: z.object({ max: z.number().positive(), step_lb: numOrNote }).strict(),
            note: z.string(),
          })
          .strict(),
      })
      .strict(),
    discrete_load_rules: z
      .object({
        description: z.string(),
        jump_readiness: z.string(),
        after_jump: z.string(),
        ladder: z.array(z.object({ step: posInt, name: z.string(), detail: z.string() }).strict()).min(1),
        ceiling: z.string(),
        equipment_suggestion: z.string(),
      })
      .strict(),
    increments_lb: z
      .object({
        barbell_or_smith: z.number().positive(),
        machine_or_cable: z.number().positive(),
        bodyweight_added_load: z.number().positive(),
        note: z.string(),
      })
      .strict(),
    default_rir: z
      .object({
        week_1_2: z.number().int().nonnegative(),
        week_3_plus_compound: z.number().int().nonnegative(),
        week_3_plus_isolation: z.number().int().nonnegative(),
        last_set_isolation: z.number().int().nonnegative(),
      })
      .strict(),
    bodyweight_progression: z.string(),
    time_progression: z.string(),
  })
  .strict();

const substitutionFields = {
  substitutable: z.boolean().optional(),
  substitutions: z.array(z.string()).optional(),
  substitution_log: z.array(z.enum(['minutes', 'effort_1_to_10', 'notes'])).optional(),
};

/** A location's version of an item: just a name, or a name plus its own prescription. */
const variant = z.union([
  z.string().min(1),
  z
    .object({
      exercise: z.string().min(1),
      sets: posInt.optional(),
      reps_min: posInt.optional(),
      reps_max: posInt.optional(),
      rest_sec: posInt.optional(),
      per_side: z.boolean().optional(),
      /** Form hint for this location; replaces the item's cue. */
      cue: z.string().min(1).optional(),
      /** Kit options and other side notes for this location; shown with the item's note. */
      note: z.string().min(1).optional(),
      /** What it is loaded with, when the name alone does not say (engine/equipment.ts). */
      kit: z.enum(['dumbbell', 'smith', 'machine', 'barbell', 'bodyweight']).optional(),
    })
    .strict(),
]);

const sprintBlock = z
  .object({
    weeks: z.string().regex(/^\d+(-\d+|\+)$/, 'must look like "1-2" or "5+"'),
    reps: z.union([posInt, z.string()]),
    distance_m: z.union([posInt, z.string()]),
    effort_pct: z.string(),
    rest_sec_range: z.tuple([posInt, posInt]),
  })
  .strict();

export const itemSchema = z
  .object({
    id: z.string().min(1),
    order: posInt,
    group: z.string(),
    label: z.string(),
    exercise: z.string(),
    /** Upper body, lower body or core. Stored on every logged event too (week/area.ts). */
    area: z.enum(['upper', 'lower', 'core']),
    /** First program week this item belongs to. Earlier weeks never see it, so adding one cannot break them. */
    from_week: posInt.optional(),
    type: z.enum(['checklist_block', 'sprint', 'timed', 'distance']).optional(),
    equipment: z.string().optional(),
    sets: posInt.optional(),
    reps_min: posInt.optional(),
    reps_max: posInt.optional(),
    seconds_min: posInt.optional(),
    seconds_max: posInt.optional(),
    distance_m: posInt.optional(),
    rest_sec: posInt.optional(),
    rir: rirRange.optional(),
    priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    per_side: z.boolean().optional(),
    muscles: z.array(z.string()).optional(),
    /** How to do the movement well: position, posture, range, tempo, when to stop. Shown as the gold hint. */
    cue: z.string().optional(),
    /** Everything else worth knowing (kit, what to cut first). Shown only in the opened details. */
    note: z.string().optional(),
    fallback: z.string().optional(),
    progression: z.enum(['double_progression', 'bodyweight', 'time_progression', 'sprint_blocks']).optional(),
    ramp_sets: posInt.optional(),
    harder_variation: z.string().optional(),
    home_ceiling_lb_per_hand: z.number().positive().optional(),
    variants: z.object({ home: variant, office: variant }).strict().optional(),
    blocks: z.array(sprintBlock).optional(),
    deload_note: z.string().optional(),
    ...substitutionFields,
  })
  .strict()
  .superRefine((item, ctx) => {
    const need = (keys: (keyof typeof item)[]) => {
      for (const k of keys) if (item[k] === undefined) ctx.addIssue({ code: 'custom', message: `${item.id}: missing "${String(k)}"` });
    };
    switch (item.type) {
      case undefined:
        need(['sets', 'reps_min', 'reps_max', 'rest_sec', 'progression']);
        if (item.reps_min !== undefined && item.reps_max !== undefined && item.reps_min > item.reps_max)
          ctx.addIssue({ code: 'custom', message: `${item.id}: reps_min is above reps_max` });
        for (const [where, v] of Object.entries(item.variants ?? {})) {
          if (typeof v === 'string') continue;
          const min = v.reps_min ?? item.reps_min ?? 0;
          const max = v.reps_max ?? item.reps_max ?? 0;
          if (min > max) ctx.addIssue({ code: 'custom', message: `${item.id}: ${where} variant reps_min is above reps_max` });
        }
        break;
      case 'timed':
        need(['sets', 'seconds_min', 'seconds_max', 'rest_sec']);
        break;
      case 'distance':
        need(['sets', 'distance_m', 'rest_sec']);
        break;
      case 'sprint':
        need(['blocks']);
        break;
      case 'checklist_block':
        need(['cue']);
        break;
    }
  });

const sessionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    subtitle: z.string(),
    scheduled_weekday: weekday,
    location: z.enum(['home', 'office']),
    est_minutes: posInt,
    items: z.array(itemSchema).min(1),
  })
  .strict()
  .superRefine((s, ctx) => {
    s.items.forEach((item, i) => {
      if (item.order !== i + 1) ctx.addIssue({ code: 'custom', message: `${s.id}: item ${item.id} has order ${item.order}, expected ${i + 1}` });
    });
  });

const habitSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    time_of_day: z.enum(['morning', 'evening', 'any']),
    est_minutes: posInt,
    frequency: z.string(),
    required: z.boolean().optional(),
    note: z.string().optional(),
    items: z.array(z.object({ exercise: z.string(), dose: z.string() }).strict()).optional(),
  })
  .strict();

export const seedSchema = z
  .object({
    _readme: z.string(),
    program: programSchema,
    progression: progressionSchema,
    priority_tiers: z.object({ '1': z.string(), '2': z.string(), '3': z.string() }).strict(),
    weekly_schedule: z
      .array(z.object({ weekday, name: z.string(), session_id: z.string().nullable(), rest_note: z.string().optional() }).strict())
      .length(7),
    schedule_rules: z.array(z.string()),
    warmup_default: z.object({ ramp_sets: z.string(), applies_to: z.string() }).strict(),
    sessions: z.array(sessionSchema).min(1),
    daily_habits: z.array(habitSchema),
    reference: z.object({ evidence_reports: z.array(z.string()), notes: z.string() }).strict(),
  })
  .strict()
  .superRefine((seed, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
    const { program } = seed;
    const sessionIds = new Set(seed.sessions.map((s) => s.id));

    // Unique item ids across the whole program.
    const seen = new Set<string>();
    for (const item of seed.sessions.flatMap((s) => s.items)) {
      if (seen.has(item.id)) issue(`duplicate item id "${item.id}"`);
      seen.add(item.id);
    }

    // Weekly schedule: Monday..Sunday exactly once, matching each session's scheduled_weekday.
    seed.weekly_schedule.forEach((day, i) => {
      if (day.weekday !== i + 1) issue(`weekly_schedule[${i}] should be weekday ${i + 1}`);
      if (day.session_id !== null && !sessionIds.has(day.session_id)) issue(`weekly_schedule: unknown session "${day.session_id}"`);
      if (day.session_id === null && !day.rest_note) issue(`weekly_schedule: rest day ${day.name} has no rest_note`);
    });
    for (const s of seed.sessions) {
      const day = seed.weekly_schedule.find((d) => d.session_id === s.id);
      if (!day) issue(`session "${s.id}" is not in weekly_schedule`);
      else if (day.weekday !== s.scheduled_weekday) issue(`session "${s.id}" weekday ${s.scheduled_weekday} disagrees with weekly_schedule (${day.weekday})`);
    }

    // Program dates.
    const firstSunday = addDays(mondayOf(program.start_date), 6);
    if (program.first_week_end_date !== firstSunday && program.first_week_end_date !== addDays(firstSunday, 7))
      issue(`first_week_end_date should be ${firstSunday}, or ${addDays(firstSunday, 7)} for a long first week`);
    const firstMonday = addDays(program.first_week_end_date, -6);
    if (program.review_date <= program.start_date) issue('review_date must be after start_date');
    if (program.notifications.timezone !== program.timezone) issue('notifications.timezone differs from program.timezone');
    for (const o of program.week_1_overrides) {
      if (!sessionIds.has(o.session_id)) issue(`week_1_overrides: unknown session "${o.session_id}"`);
      if (o.scheduled_date < program.start_date || o.scheduled_date > firstSunday)
        issue(`week_1_overrides: ${o.session_id} on ${o.scheduled_date} is outside week 1`);
    }
    // A session whose normal weekday falls before the start date in week 1 needs an override.
    for (const s of seed.sessions) {
      const normal = addDays(firstMonday, s.scheduled_weekday - 1);
      const overridden = program.week_1_overrides.some((o) => o.session_id === s.id);
      if (normal < program.start_date && !overridden) issue(`session "${s.id}" falls before start_date in week 1 and has no override`);
    }
    if (isoWeekday(program.start_date) === 1 && program.week_1_overrides.length > 0)
      issue('week_1_overrides are only needed when the program starts mid-week');
  });

export type Seed = z.infer<typeof seedSchema>;
export type SessionTemplate = Seed['sessions'][number];
export type ItemTemplate = SessionTemplate['items'][number];
export type Location = SessionTemplate['location'];
export type Area = ItemTemplate['area'];
