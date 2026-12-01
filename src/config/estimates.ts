/** Rough timings used only to scale a session's est_minutes by what is left. */
export const ESTIMATE = {
  /** Seconds of work per set, before rest. */
  workSecPerSet: 40,
  /** Seconds per sprint rep on top of its rest. */
  sprintSecPerRep: 10,
  /** A checklist block such as the sprint warm-up. */
  checklistBlockMin: 12,
} as const;
