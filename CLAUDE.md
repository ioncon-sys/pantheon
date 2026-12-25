# Pantheon: instructions for Claude Code

You are building **Pantheon**, a list-based fitness app themed on the Greek gods, for Casey. Read this file, then `SPEC.md`, then `data/program.seed.json`, before writing any code.

## What to build, in one paragraph
A weekly checklist for a fixed five-session program (Upper A, Lower B, Upper B, Lower A, Sprints + Core) that starts 1 January 2027 and is reviewed on 1 January 2028. Each exercise is its own checkbox. Sessions have a suggested day but can be done on any day of the Monday to Sunday week. The app shows what is overdue, supports a filter for each session and an "All" view, logs sets, applies progressive overload, and gamifies the year with XP, levels and total weight lifted.

## Ground rules
1. **The seed file is the program.** `data/program.seed.json` is the single source of truth for exercises, sets, reps, order, priorities and schedule. Never hard-code program content in the UI. Never change it without asking Casey.
2. **The week is the unit.** Completion is judged Monday to Sunday. Do not treat a missed scheduled day as a failure while the week is still open.
3. **Dates are local calendar dates in America/Vancouver.** Do not do week math with 24-hour offsets or UTC. British Columbia is on permanent UTC-7 (no clock changes during the program), but always use the IANA zone rules rather than a fixed offset. Week-boundary tests come before features built on them.
4. **Offline first.** Everything works with no network. Persist locally before anything else.
5. **Never lose data.** Soft-delete only. Provide JSON and CSV export from the start.
6. **Manual edits stick.** If Casey changes a weight, rep or set, the app keeps it and builds the next progression from it.
7. **Explain every target.** Wherever the app shows a target weight, it must be able to say why ("Hit 10 reps on all sets last time, so +5 lb").
8. **Do not guess weights.** With no history, show no target; the exercise details say how to pick a weight, and the first logged session is quietly the baseline. No "first time" messages in the UI (Casey, 2026-12-25).

## Design bar
- Casey wants this app to stand out on UI and UX and has said that default AI-generated UI output looks poor. Treat the design as a core deliverable, not polish.
- **Use all installed Claude Code skills.** In particular use the `frontend-design` skill for the visual language and the `dataviz` skill for every chart and stat tile. Load a skill's instructions before building with it.
- Follow the palette, type and motion rules in SPEC section 11. Check text contrast against WCAG AA.
- Mobile-first, one-handed use, 44 px minimum tap targets, dark theme first, respect reduced-motion.
- Self-host fonts. Avoid emoji as UI, default component-library looks and generic card grids.
- **Type and spacing rules (Casey, 2026-12-20; SPEC section 11; enforced by `tests/designRules.test.ts`):**
  - Two font families only: Cinzel for titles and labels, IBM Plex Sans for reading, controls and numbers. Never fall back to Inter, Roboto, Open Sans, Lato or system fonts.
  - Font sizes come from the `--text-*` tokens (13, 14, 16, 20, 28, 40, 56, 72 px) and weights are 400, 600 or 700. No sizes or weights in between.
  - Padding, margins and gaps come from the 8 px grid tokens (`--s*`, with 4, 12 and 20 as the only small steps). No one-off values such as 13 px.
  - One main (lit gold) button in view per screen. No soft drop shadows or glows outside the lightning celebration; use a fine line or a surface change.
  - Check 390 px and 320 px wide before calling a screen done.
- Take screenshots of key screens at phone width while building and compare them to the spec before calling a milestone done.
- **Lightning celebrations are a signature feature** (SPEC section 10): gold-white lightning on every level-up, larger on each ascension to a new god, and the biggest, brightest **electric blue** lightning when Casey ascends to Zeus (level 35). Blue is reserved for that moment. Build it as polished SVG or canvas with a bright core and glow, not a cartoon sticker. Respect reduced-motion and cap flashing at 3 per second. (Casey removed the Settings switch for flashing on 19 Dec 2026; reduced-motion still calms it.)
- **Home and Office toggle:** every session can be done at either location, using `variants.home` and `variants.office` from the seed file. Track progression separately per variant.

## How to work
- Build milestone by milestone (SPEC section 13). Finish the milestone's acceptance criteria and demo it before starting the next one.
- Write tests as you go. The date engine, overdue logic, progression engine and XP rules must have unit tests. The required date cases are listed in SPEC section 13.
- Ask Casey when a decision is listed in SPEC section 14 and it changes what you are about to build. Until he answers, build to the stated default and mark the code with `// OPEN: Q<number>`.
- Keep XP values, level formula, increments and streak threshold in one config module so they are easy to tune.
- Keep functions small and typed. No dead code. No new dependencies without a reason.
- Commit in small steps with clear messages.
- When something in the seed data looks wrong or unsafe (for example a prescription that conflicts with the schedule rules), stop and raise it. Do not silently fix it.

## Safety notes about the program (do not remove)
- Casey has lower back pain. Keep the cues in the seed file visible, including "stop before your lower back rounds" and the sprint fallback to hill sprints or skipping.
- Warn when Lower B falls within 72 hours before sprints. Warn only, never block.
- The app gives training guidance, not medical advice. The week screen's long-injury card recommends a physiotherapist or doctor if pain radiates, causes numbness, or does not improve. (Casey removed the Settings note about his back on 19 Dec 2026; don't add it back unless he asks.)

## Definition of done for any task
Tests pass, the feature matches the SPEC, it works offline, the UI has been checked at phone width, and the code is committed.
