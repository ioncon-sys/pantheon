# Pantheon: Product Spec (v0.1 draft)

Owner: Casey. Program start: **Friday 1 January 2027**. Year-one review: **Saturday 1 January 2028**. (Moved from 1 December 2026 at Casey's request on 15 December 2026; anything logged before the start only sets the weights.)
Status: draft. Open decisions are in section 14. Where a decision is open, build to the stated default.

Program content (exercises, sets, reps, order, schedule) lives in `data/program.seed.json`. That file is the source of truth. Do not edit program content without asking Casey.

---

## 1. What Pantheon is

Pantheon is a list-based fitness app themed on the Greek gods. It is a weekly checklist for a fixed strength and sprint program, in the spirit of a chores checklist. Every week the same exercises are prescribed. Each one can be checked off on its own, on any day of that week. At the end of the week Casey should have done everything, whether or not he did it on the scheduled day.

It also logs weights and reps, applies progressive overload automatically, and turns the year into a game with XP, levels and milestones.

### Design principles
1. **The week is the unit, not the day.** Scheduled days are suggestions. Completion is judged over Monday to Sunday.
2. **Every exercise is its own checkbox.** Partial sessions are normal and first-class.
3. **Fast in the gym.** One tap to check off an exercise as prescribed. Logging real numbers takes two or three taps. Works offline.
4. **Honest about what is overdue.** The app shows what was missed without guilt-tripping.
5. **High-end look and feel.** It should feel like a premium product, not a generated template. See section 11.
6. **Built to last a year.** Data must survive a full year and be exportable for the 1 January 2028 review.

---

## 2. Platform (decided)

Decided: a **progressive web app**, installable on iPhone and desktop, offline-first.

- React + TypeScript + Vite.
- Local database in IndexedDB (Dexie). All logic works with no network.
- **Cloud sync is decided.** Firebase Auth + Firestore keep the data safe across devices and survive a lost phone. The app is still offline-first: every write goes to the local database first and syncs when online.
  - Sign in once with **Google** (Firebase Auth Google provider).
  - Logs (set logs, XP events, habit logs, check-ins) are append-only with client timestamps, so two devices never overwrite each other. Mutable state (settings, working loads, overrides) uses last-write-wins per field with a timestamp.
  - Firestore security rules: each user can read and write only their own documents.
  - Hosting on Firebase is fine; this is a separate project from Gear Up v1.
- Timezone: `America/Vancouver`. Store every date as a local calendar date string (`YYYY-MM-DD`) plus a timestamp. Never compute week boundaries by adding 24-hour blocks. **Decided:** British Columbia is on permanent daylight time (UTC-7) from 8 March 2026, so there is no clock change during the program. Use the IANA zone rules, not a fixed offset, so a future rule change is picked up automatically.

---

## 3. Core concepts

| Term | Meaning |
|---|---|
| **Program** | The fixed year-one plan from the seed file. |
| **Week** | Monday 00:00 to Sunday 23:59, local time. Weeks are numbered from the week containing the start date (week 1). |
| **Session** | One of five workouts: Upper A, Lower B, Upper B, Lower A, Sprints + Core. |
| **Scheduled day** | The weekday a session is suggested for (see `weekly_schedule`). |
| **Item** | One exercise (or one superset half) inside a session. This is the checkbox. |
| **Area** | Upper, lower or core. Set per item in the seed and stored on every logged exercise event. |
| **Set log** | Weight, reps and optional RIR for one set. |
| **Habit** | A daily item outside the workouts (morning mobility, evening mobility, walk). |

Schedule: Mon Upper A, Tue Lower B, Wed Upper B, Thu Lower A, Fri rest, Sat Sprints + Core, Sun rest.

---

## 4. Checklist and overdue logic

Each week, the app generates one instance of every session with every item in `pending` state. Instances are created when the week begins (or lazily when first viewed). Nothing depends on the user opening the app on any given day.

### Item states
- `pending`: not done yet.
- `done`: checked off. Store `completed_on` (local date) and `completed_at` (timestamp).
- `excused`: not done because of **sickness or injury or pain**. Needs one tap on "I'm sick" or "I'm hurt" (see Sick and injury pass below). Excused items do not count against completion and do not break the streak.
- `skipped`: deliberately skipped for any other reason (time, equipment, travel, other). Counts as not done, so a week with a skipped item does not complete the streak. Not shown as overdue; shown in the weekly review. Optional reason.
- `substituted`: the sprint block was replaced with other cardio (see section 7). Counts as done.
- `missed`: derived. A `pending` item whose week has ended.

### Derived flags
- **Scheduled today**: the item's session has `scheduled_date == today`.
- **Overdue**: item is `pending`, its `scheduled_date < today`, and the week has not ended. Show in ember colour with how many days late ("2 days late").
- **Late-done**: item was `done` with `completed_on > scheduled_date`. Record it. It is not penalised, only visible in the weekly review.
- **Session status**: `not started`, `in progress`, `complete` (all non-skipped items done), or `partial` (week ended with some done).

### Week end
At the end of Sunday (local), any `pending` item becomes `missed`. Default behaviour: **missed items do not roll over** into the next week; they are recorded and shown in the weekly review. See open question 3.

### Adherence numbers (shown everywhere they are relevant)
- Week completion % = (done + substituted items) / (total items minus excused items).
- Essentials completion % = same, counting only priority 1 items.
- Week streak: **decided: 100% rule.** A week counts when every item is `done`, `substituted` or `excused`. Any `missed` or `skipped` (non-excused) item means the week does not count and the streak resets. If the week contains an `excused` day, the streak is shown as "paused" for that week instead of broken, as long as everything else was done.

### Sick and injury pass
- One tap (Home menu, session or item) on **"I'm sick"** or **"I'm hurt"**, choosing a single item, the rest of today, or a date range.
- Affected pending items become `excused`. Sets, loads and progression are paused for those exercises: no stall flag, no hold rule, no deload counter change.
- When Casey returns, targets resume from the last working loads. If more than 7 days passed, drop the first session back by about 10 percent and show why.
- Excused items are visible in the weekly review and the year review. There is no cap on passes, but a running count is shown ("4 excused days this year"). For injury or pain lasting more than 2 weeks, show a gentle prompt to see a physiotherapist or doctor.

### Time-flexible use
- Every view lists all of the week's items. There is no short-on-time mode (removed 19 Dec 2026 at Casey's request). Session cards show the estimated minutes for what remains (see `est_minutes`, scaled by remaining sets).
- Priority tiers in the seed data: 1 essential, 2 important, 3 optional. They drive the essentials completion % in the weekly review; no view hides any tier.

---

## 5. Screens and interactions

### 5.1 Home (default view): "This week"
- Header: week number, date range, week completion ring, streak flame, level chip.
- The arrows either side of the week number move to the previous or next week: the old week is pushed off, the new one slides in, runs slightly past centre and locks into place, and the week title gives a small click. Off with reduced motion.
- **Filter bar** (segmented, sticky, horizontally scrollable): `All` · `Today` · `Upper A` · `Lower B` · `Upper B` · `Lower A` · `Sprints`.
  - **Session chip**: shows only that session's items for the current week.
  - **All**: shows every session for the week, grouped by session, ordered by scheduled date. "Today" comes first, at the very top of the screen above the cards, daily habits and filter bar (Casey, 2026-12-22), then a clearly marked "Overdue" section (folded), then, below the filter bar, "Coming up" and "Done" (collapsed). The header counts what is overdue in ember. Picking a session or body area puts every result under the filter bar.
  - **Today**: shows today's scheduled session plus anything overdue. On rest days it shows habits and a "do a session early" shortcut.
- Each session card shows: name, scheduled day, location (Home or Office), progress (e.g. 5 of 8), estimated minutes remaining.

### 5.2 Session view
- Items listed in program order, with superset groups visually joined (1A and 1B share a bracket).
- Each item row: checkbox, exercise name, prescription (e.g. "3 x 6-10 @ 1-3 RIR"), **target weight** from the progression engine, priority marker, and status (pending, done, overdue, skipped).
- Tap row to expand: cues, equipment, fallback exercise, rest timer, last session's numbers.
- **One-tap check**: tapping the checkbox marks the exercise done with the prescribed target weight and reps for every set (assumes prescribed). Confirm with a light haptic and a satisfying animation.
- **Log sets**: opens the set logger with weight and reps pre-filled from the target. One set is open at a time, with 44 px minus and plus (hold to repeat) and one "Set done" button that starts the rest and opens the next set; the others fold to one line. A ticked set's numbers are locked until it is unticked. Optional RIR on the last set. Saving marks the item done.
- **Skip**: swipe or menu. Optional reason.
- Un-check must always be possible and undo XP.
- **Home and Office toggle (decided).** Every lifting session can be done at either location. A small toggle at the top of the session view switches the whole session between its **Home** and **Office** variants (`variants.home` and `variants.office` in the seed file). Each session has a default location (Upper A and Lower B: Home; Upper B and Lower A: Office). Within a session, each exercise row also shows the other location's variant as a tap-to-switch line. Loads, ladders and available weights follow the location's equipment profile. **Decided:** a variant can carry its own prescription (sets, reps, rest, per side) when the substitute needs a different dose, for example home goblet squat at 8-12 reps.
- A ramp-set reminder (3 ramp sets) appears on the first lift of each lifting session. It is not scored.
- The Sprints + Core session shows a warm-up block and a sprint block that picks the correct week range automatically (weeks 1-2, 3-4, 5+). Sprint logging records reps completed, distance, rest taken and optional perceived effort.

### 5.3 Rest timer
Optional timer that starts when a set is logged, using the prescribed `rest_sec`. It must keep running when the screen locks, and it is dismissible. Superset items use a short rest between the pair and the longer rest after the second item.

### 5.4 Daily habits strip
Morning mobility, evening mobility and walk appear as a compact daily strip on Home and Today. Each is one checkbox that expands to show the moves and doses. Habits give small XP and have their own streak, but they never block week completion.

### 5.5 Weekly review (appears on Monday, or on demand)
- Completion %, essentials %, what was missed, what was done late, tonnage lifted, PRs hit, XP earned, streak status.
- One line of plain-English insight (for example "Lower A was done two days late; hamstrings were still sore on Saturday's sprints").
- Next week preview, including whether it is a deload week.

### 5.6 Progress and profile
- Level, rank name and XP bar.
- Lifetime stats: total weight lifted, total reps, sessions completed, PRs, longest streak.
- Per-exercise history: a chart of load and estimated one-rep max over time, PR list, current target.
- Weekly tonnage and adherence charts. Use the `dataviz` skill for all charts.

### 5.7 Year review (unlocks 1 January 2028)
- Full-year summary: weeks completed, adherence, total tonnage, PRs, biggest improvements per exercise, level reached, best streak.
- Compare start and end check-in numbers (section 9).
- Prompt to plan year two: carry forward all current loads as the new baselines, and export everything (JSON and CSV).
- Before that date the screen shows a countdown card ("X days to your year review").

### 5.8 Reminders (decided: in-app only)
**Update:** push notifications are dropped because they need Firebase's paid plan. The Friday check and Sunday weigh-in appear as in-app cards.

One notification each morning on a session day, and a Friday check when items are still open.
- Time: default 6:30 AM local, editable. Never send on rest days except the Friday check.
- Session-day message: the session name, location (Home or Office), number of exercises and estimated minutes. Do not send it if the session is already done.
- Friday check: only if items are still open for the week. Lists how many items are left and the minutes they take.
- Technical note: Web Push on iPhone works only for an installed (Add to Home Screen) web app on iOS 16.4 or later, and needs a server to send notifications. Use Firebase Cloud Messaging with a scheduled Cloud Function, and respect the America/Vancouver timezone. Ask for permission at a sensible moment (after the first completed session), not on first launch.
- Add "Notifications" to Settings: on and off, time, Friday check on and off.

### 5.9 Settings
Units (lb default, kg option), equipment increments, deload cadence, streak threshold, reminders, theme tweaks, program start date, data export, data reset.

---

## 6. Progressive overload engine

The engine decides the **target weight and reps for every exercise every week**. It must be deterministic, explainable (always show why a target changed), and editable by Casey.

### Double progression (default for all loaded exercises)
- Each exercise has a rep range (`reps_min` to `reps_max`) and a target RIR.
- If, in the most recent session, **every set reached `reps_max`** and the last set met the RIR target, then next session the target load goes **up by the increment** and target reps reset to `reps_min`.
- Otherwise keep the same load and ask for one more rep on the sets that fell short.
- **Hold rule**: if the lifter misses `reps_min` on two sessions in a row, hold the load. On a third miss, suggest reducing load by 5 to 10 percent.
- **Stall flag**: if no progress in any metric for 3 weeks, surface a gentle "stalled" note with suggestions (check sleep, food, swap variation, deload early).
- **Decided 19 Dec 2026 (Casey):** every load goes up in plain 5 lb steps with no ceiling, at home and at the office, dumbbells and added bodyweight load included. Casey adjusts for his 10 lb home pairs himself. The Equipment section in Settings is gone. The rest of this subsection describes the earlier fixed-list design; the engine still supports a fixed list, but the app no longer uses one.

### Discrete loads at home (important)
Home dumbbells are **fixed pairs: 10, 20, 30, 40 and 50 lb per hand**. Jumps are 10 lb, which is huge for small muscles (10 to 20 lb on a lateral raise doubles the load). The engine therefore uses the rules in `progression.discrete_load_rules`:
1. Load options come from the equipment profile for the session's location (`home` or `office`), not from a fixed increment.
2. Do not jump to the next load just because the top of the rep range was hit. Estimate the reps expected at the next load from the e1RM (Epley). Recommend the jump only if the predicted reps are at least `reps_min - 2`.
3. Until then, use the **progression ladder**: more reps, extended range (up to +5 reps), slower lowering, a pause, a harder variation, then the jump.
4. After a jump, falling to or below the bottom of the range for two sessions is expected. Do not treat it as a miss and do not trigger the hold rule.
5. At the heaviest load (50 lb per hand at home) with the ladder used up, show an "Equipment ceiling" note with options (harder variation, do it at the office, or add equipment such as micro-plates). Never stop progressing silently.
6. Settings has an **equipment inventory** per location. Casey can add micro-plates, change dumbbell sets, or list office loads. Office loads are known to be fine: the Smith machine takes plates in small jumps (smallest plate 2.5 lb per side, so 5 lb total), and cables and machines have small pin increments. Use `office` profile values in the seed file; ask once in Settings if the real steps differ.

Items affected most: lateral raise, curls, triceps extension, fly and calf raise (small loads), and RDL, hip thrust and incline press (they can outgrow 50 lb per hand). The seed lists `harder_variation` where one exists and `home_ceiling_lb_per_hand: 50` on home dumbbell items.

### Bodyweight and timed work
- Pull-ups, push-ups, hanging leg raises, dead bugs and ab wheel: progress reps first, then add load or reduce assistance. The engine tracks reps and (if used) added load or band level.
- Dead hangs: progress seconds up to 60, then add load.
- Carries: progress load first, then distance.

### First sessions (no history)
Show no "first time" or baseline message anywhere (Casey, 2026-12-25). The exercise details only say how to choose a load: pick a weight that hits `reps_min` to `reps_max` with the target RIR. Record the first logged session as the baseline. Do not guess weights.

### Deload weeks
- Every 6th program week (weeks 6, 12, 18 ...) is a deload.
- Sets x 0.5 (round up), load x 0.9 of the last working load. Sprint reps are halved.
- **Fixed loads (decided):** use the heaviest available load at or below 0.9 x working. If that is lighter than 0.8 x working (for example 20 lb would drop to 10 lb), keep the working load and instead work at the bottom of the rep range with 2 more reps in reserve. See `program.deload.fixed_load_rule`.
- Show a clear "Deload week" banner. Deload sessions give normal XP but do not count as stalls and never reset progression.
- After a deload, resume from the pre-deload working loads (not the reduced ones).

### Variants and progression state
Progression state, PRs and working loads are tracked **per exercise variant**. Smith squat is separate from goblet squat, and DB lateral raise is separate from cable lateral raise. Switching location never overwrites another variant's numbers. A variant with no history shows "Find your starting weight". Do not guess a load from another variant. Tonnage and XP count normally for every variant.

### Manual override
Casey can edit any target weight or rep for any exercise in one tap. The app must retain the change (this was a complaint about Gear Up v1) and the engine builds from it going forward.

### Estimated 1RM
Compute with the Epley formula for loaded lifts and show trends. This is for display and PR detection only.

---

## 7. Sprints and core
- Sprint blocks come from `sprints_core.items[sc_1].blocks`. The app picks the block from the program week number.
- Log: number of reps completed, distance, effort, notes (e.g. back flare, hamstring tightness).
- If Casey reports back or hamstring symptoms, offer the fallback from the seed cue (hill sprints or skip) and log it as skipped with reason `pain`.
- Never schedule or suggest sprints within 72 hours after a Lower B session. If Lower B slips late in the week, warn.

### Replacing sprints with other cardio (decided)
Casey can replace the sprint block with a different cardio session, for example skiing, when conditions or plans change.
- On the sprint item, tap **"Swap for other cardio"**. Choose: skiing (downhill or cross-country), cycling intervals, rowing, hill sprints, swimming, or other (free text).
- Log duration (minutes), perceived effort (1 to 10) and optional notes (for example distance or vertical).
- Marks `sc_0` (sprint warm-up) and `sc_1` (sprints) as `substituted`. They count as done for the week and the streak and earn the same XP as sprints. The pull-ups, dead hangs, carry and dead bug items remain separate and are still needed.
- Substitution does not advance the sprint block week range for progression. Sprint progression continues from the last real sprint session.
- A hard ski day counts as heavy leg work. Show a gentle note to keep the next Lower session to normal effort and to avoid placing Lower B within 72 hours before the next sprint session.

---

## 8. Scheduling rules and warnings
Only warn, never block.
- Lower B within 72 hours before sprints.
- Lower A and Lower B on consecutive days.
- Upper A and Upper B on consecutive days.
- Doing a session on a different day is always allowed. The session keeps its original scheduled date for overdue calculations, and the actual completion date is recorded.

---

## 9. Body weight check-ins (decided)
Track **body weight only**: no waist measurement and no photos. Starting point is 165 lb and about 24 percent body fat (from the program file; body fat is not tracked going forward).
- A quick entry field (one tap from Home or Profile) that can be used any day.
- A gentle weekly prompt on **Sunday morning** (decided; default 8:00 AM, can be switched off). It appears as an in-app card and as a notification. Show a 7-day moving average so daily noise does not mislead.
- A line chart in Progress and a start-to-end comparison in the year review.
- Never use language that shames weight changes. Show the trend only.

---

## 10. Gamification

Tone: aspirational and classical (Greek mythology). Motivating, not childish. The look is dark marble, bronze and gold under storm light, as in Casey's reference images.

### XP (all values tunable in a single config file)
| Event | XP |
|---|---|
| Set logged | 10 |
| Exercise completed | +15 bonus |
| Session completed | +100 |
| Week completed (every item done, substituted or excused for sickness or injury) | +250 |
| New exercise PR (load, reps or e1RM) | +65 (about a third of all XP, Casey's call) |
| Weight lifted | +1 per 100 lb |
| **Lost gains** (missed or skipped work, full prescribed weight) | −1.5 per 100 lb (1.5× the weight lifted rate). Excused items never count. |
| Habit completed | +10 |
| Streak multiplier | x1.1 at 3 weeks, x1.25 at 8 weeks, x1.5 cap at 16 weeks |

Un-checking an item removes its XP. Late completion earns the same XP as on-time (the week is the unit).

### Levels and ranks
- XP needed to reach level n: `round(500 * (n - 1) ^ 1.7)`. Level 1 is 0 XP. (Started at 1.6, then 1.86, which held a perfect year at level 34, below Zeus. On 19 Dec 2026 Casey chose to reach Zeus in year one, so it is 1.7: Zeus costs about 200k XP, a near-perfect year reaches him around August and ends near level 47, and a good year with some misses reaches him in the autumn.)
- Calibrate with a simulation: a year of near-perfect adherence should reach Zeus (level 35) partway through the year and end in the mid 40s, so the Zeus stories and his children's stories (see Myths) fill the rest of the year. Adjust the exponent or XP values to hit that.
- **Myths:** every level has a real Greek myth about its god (`src/config/myths.ts`), retold from the ancient sources and cited. Levels 35 to 41 are myths of Zeus and 42 to 50 myths of his children; above 50 the Zeus stories repeat. The level-up celebration opens the new level's story, and every unlocked story can be reread from its god's page in Ascent.
- **Ranks are gods (decided).** Casey ascends through the pantheon: Hermes, The Swift (1-4) · Apollo, The Radiant (5-9) · Ares, The Warlike (10-14) · Hephaestus, The Forger (15-19) · Dionysus, The Unbound (20-24) · Poseidon, The Earth-Shaker (25-29) · Hades, The Unseen (30-34) · Zeus, King of the Gods (35+). Each god has a line emblem (winged sandal, sun, helmet, anvil, grapes, trident, bident, thunderbolt). Reaching a new god is an "ascension" (the rank-up celebration); reaching Zeus is the summit. Ranks live in `src/config/game.ts`.
- God names are set in Cinzel, an inscriptional capital face, shared only with titles and small labels (section 11, Type). The current god's emblem is gold; Zeus's is electric blue, the only blue in the app.
- **Lightning celebrations (decided).**
  - **Every level-up:** lightning bolts strike across the screen in gold-white, about 1.2 seconds, skippable.
  - **Every rank-up** (new rank name): larger bolts, a bigger flash and a rank-title reveal, about 2 seconds.
  - **Becoming Zeus (level 35):** the biggest and brightest effect in the app. Huge **electric blue** lightning, a full-screen flash, a deep haptic pattern, a God title card, about 3 seconds, skippable. Later level-ups as Zeus also use blue lightning.
  - Blue lightning is **reserved for Zeus only** so it always feels special. It is the only blue in the app.
  - Build the effect with SVG or canvas: branching bolts with a bright core and soft outer glow, jittered per strike and layered with a brief screen flash and bloom. It must look electric and premium, not like a cartoon sticker.
  - Accessibility: respect `prefers-reduced-motion` (replace bolts with a soft static glow and a title card), never flash more than 3 times per second, and the lightning is always on otherwise (the Settings switch was removed at Casey's request, 19 Dec 2026).

### Lift counters and milestones
- **Total weight lifted** (tonnage): sum of weight x reps, counting both sides for per-side exercises. Bodyweight movements count added load only; track their reps separately.
- **Total reps** and **total sets**.
- Milestone badges at round numbers (for example 10,000 lb, 50,000 lb, 100,000 lb, 500,000 lb, 1,000,000 lb) and fun equivalents (such as "lifted a pickup truck").
- Badges for: first full week, 4 / 8 / 12 / 26 / 52 week streaks, first PR on each exercise, 100 sessions, first sub-30-second sprint block, 10 pull-ups.

### Weekly and daily feedback
- Weekly ring (items done), essentials ring, and a streak flame.
- A "week saved" moment when a week reaches 100% on Saturday or Sunday after a slow start.
- Missed items show as an ember count, never as a red "failure" screen.

---

## 11. Design

Bar: premium, calm, confident. It must look designed, not generated. Avoid default component-library looks, generic card grids, emoji-heavy UI and purple gradients.

**Use all installed Claude Code skills, especially `frontend-design` for the visual language and `dataviz` for charts and stat tiles.**

### Theme: "Future medieval" (Casey, replacing Obsidian and Gold's look)
Blackletter titles and god names (Grenze Gotisch), an angular technical face for everything else (Chakra Petch), cooler steel neutrals, parchment text, brass gold, chamfered plate corners instead of rounding, octagonal medallions, engraved small-caps labels. Colour meanings are unchanged. Implemented in `src/styles/theme.css` and the tokens. The fonts named here were later replaced: the Type rules below are the current ones.

### Palette (tokens; meanings from Obsidian and Gold)
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0C0D10` | App background (near black, slightly warm) |
| `--surface` | `#15171C` | Cards |
| `--surface-2` | `#1D2027` | Raised and selected elements |
| `--line` | `#2A2E37` | Borders, dividers |
| `--text` | `#F3EFE6` | Primary text (ivory) |
| `--text-muted` | `#9AA0AB` | Secondary text |
| `--gold` | `#D9A441` | Primary accent: level, XP, main actions, streak |
| `--bronze` | `#CD8A45` | Done, progress and rest: check marks, the progress ring, logged numbers, the rest clock, switches, completed weeks (Casey, 2026-12-20; replaced Aegean teal `#2FBFAE`, which is no longer used) |
| `--ember` | `#E8643C` | Overdue and missed |
| `--bolt` | `#FFE9A8` core, `#D9A441` glow | Level-up and rank-up lightning |
| `--bolt-god` | `#BFF0FF` core, `#3DA9FF` glow, `#1B6BFF` outer | God-rank lightning only. The only blue in the app |

The palette is all warm metal: gold for achievement and the main action, bronze for done and progress. Check marks are polished bronze with a dark tick. Ember is reserved for overdue only. Bronze is close in hue to ember and gold, so done and missed must also differ in shape (a completed week has a bronze tick, a missed week a hollow ember ring, the same marks everywhere weeks are listed), and a chart's second line is pale gold and dashed. Verify every text and control pairing meets WCAG AA contrast. Dark theme first; a light theme is out of scope for v1.

### Type (Casey's rules of 2026-12-20; enforced by `tests/designRules.test.ts`)
- **Two families, no more.** Cinzel 700 (Roman inscription capitals) for titles, section headings, god names and small labels. IBM Plex Sans (400, 600, 700) for everything you read or tap, and for numbers; its figures are tabular.
- **No default faces.** Never Inter, Roboto, Open Sans, Lato, Arial, Helvetica or a system-font stack. The only fallbacks are the generic `serif` and `sans-serif`. Font families are named once, in `src/styles/tokens.css`.
- **One size scale:** 13, 14, 16, 20, 28, 40, 56, 72 px (`--text-xs` to `--text-4xl`). Every font size is one of these tokens. Body is 16 regular; a heading is at least one clear step up and bold.
- **Three weights:** 400 for reading, 600 for names and controls, 700 for headings and numbers. Nothing in between.
- Self-host the fonts so the app works offline.

### Spacing (Casey's rules of 2026-12-20; same test)
- **8 px grid.** Padding, margins and gaps are multiples of 8, with 4, 12 and 20 as the only smaller steps (`--s1` to `--s16`). No one-off values. A value that has to differ carries a `space-ok:` comment saying why.
- **Containers:** 16 px page gutter, 32 px between sections, 16 px inside a card, 16 px from a heading to its content (`--gutter`, `--section-gap`, `--card-pad`).
- **Inside components:** 8 px between rows and controls, 4 px between a label and its value (`--stack-gap`, `--pair-gap`).
- **One main button per screen.** Only one lit gold button is in view at a time (on the week it is the session to do next, see `leadSessionId`). Other actions are plain bronze. Rarely used actions (Skip, Change target) sit inside the opened exercise.
- **No soft drop shadows or glows** on cards and buttons: depth comes from a fine line or a change of surface. The lightning celebration is the one exception.

### Layout and motion
- Mobile-first, one-handed use, large tap targets (at least 44 px), bottom-anchored primary actions.
- Sticky filter bar. Session cards with progress rings. Subtle gradient and hairline borders for depth.
- Checking an item: a crisp tick animation, a gold flash on XP gain, and a light haptic where supported. Respect reduced-motion.
- XP and level-up animation should be brief (under 1.5 seconds) and skippable.
- Empty states and the year-review screen deserve real design attention.

---

## 12. Data model (suggested)

```
Program(id, name, start_date, review_date, version, timezone)
Exercise(id, name, equipment, muscles[], per_side, type, progression_type)
SessionTemplate(id, name, subtitle, scheduled_weekday, location, est_minutes)
ItemTemplate(id, session_id, order, group, label, exercise_id, sets, reps_min, reps_max,
             seconds_min, seconds_max, distance_m, rest_sec, rir, priority, cue, fallback)
Week(number, start_date, end_date, is_deload, first_week_override)
SessionInstance(id, week_number, session_id, scheduled_date, status)
ItemInstance(id, session_instance_id, item_template_id, status [pending|done|skipped|excused|substituted|missed],
             completed_on, completed_at, skipped_reason, excuse_reason [sick|injury_or_pain], target_load, target_reps)
Substitution(id, item_instance_id, activity, minutes, effort_1_to_10, notes)
SetLog(id, item_instance_id, set_number, load, reps, rir, seconds, distance_m, side, logged_at)
ExerciseState(exercise_id, working_load, last_top_range_hit, consecutive_misses, e1rm, pr_*)
HabitInstance(date, habit_id, done)
XpEvent(id, type, amount, ref_id, at)
Badge(id, earned_at)
CheckIn(id, date, bodyweight, waist, photo_ref)
Settings(...)
```

Keep every table append-friendly and exportable. Store derived values (overdue, week %, level) as computed, not stored, wherever cheap. Never delete logs: soft-delete only.

---

## 13. Build plan and acceptance criteria

Work in milestones. Finish and demo each before starting the next. Write tests as you go.

**M0: Foundations.** Project scaffold, seed loader, date engine (week boundaries, week numbers, deload weeks, DST-safe), design tokens, fonts. 
Accept when: unit tests pass for the date cases below, and the seed file loads and validates with no unknown fields.

**M1: Checklist.** Weekly generation, Home screen with filter bar (All, Today, each session), item states, one-tap check, skip, overdue and missed logic, offline persistence.
Accept when: on any date I can see which items are overdue; "All" and each session chip show the right items; completing an item late keeps its scheduled date and records the actual date.

**M2: Logging and progression.** Set logger, rest timer, double progression, deload, manual overrides, first-session starting-weight flow, exercise history.
Accept when: hitting the top of every rep range raises next week's target by the right increment; a manual edit persists; deload weeks apply correctly.

**M3: Gamification.** XP, levels, ranks, streaks, tonnage and rep counters, milestone badges, celebration screens, XP config and calibration script.
Accept when: the calibration script shows a perfect year reaching Zeus partway through and ending in the mid 40s; un-checking removes XP.

**M4: Polish and habits.** Daily habit strip, weekly review, charts, empty states, accessibility pass, PWA install, optional sync.
Accept when: the app passes a contrast and screen-reader pass, and works fully offline.

**M5: Year review and export.** Year-review screen with countdown, JSON and CSV export, check-ins, year-two planning prompt.
Accept when: exporting and re-importing reproduces the same history.

**M6: Spec completion.** Equipment inventory in Settings (micro-plates, office dumbbell step and maximum, Smith empty bar, machine step), sick and injury pass for the rest of today or a date range, excused-day count, physiotherapist prompt after two weeks of injury, the "week saved" moment, and the in-app Friday check.
Accept when: micro-plates change home targets; a date-range pass excuses the right items; a slow start finished at the weekend shows "Week saved".

Later milestones are proposed in `docs/ROADMAP.md`.

### Required date-logic test cases (America/Vancouver)
1. 1 Jan 2027 is Friday = program day 1. Week 1 is long: it runs from Fri 1 Jan to Sun 10 Jan, so no session is squeezed into the first three days. 31 Dec 2026 is before the program (the warm-up).
2. Lower B in week 1 is scheduled on Tue 5 Jan 2027. On Wed 6 Jan an unchecked Lower B item is **overdue** (1 day late). On Mon 11 Jan it is **missed**.
3. An item completed Thu 7 Jan for a session scheduled Tue 5 Jan shows `late-done`, with `completed_on` = 7 Jan and `scheduled_date` unchanged.
4. Week 6 and week 12 are deload weeks.
5. Week boundaries stay Monday to Sunday around Sunday 14 March 2027 (no clock change in Vancouver; DST handling is proven on a zone that still changes, America/Los_Angeles).
6. Sat 1 Jan 2028 triggers the year-review screen.
7. Every view lists all of the week's items, whatever their priority (short-on-time mode was removed).
8. In week 1 every session sits on its normal weekday from Mon 4 Jan 2027 (Upper A on the Monday), with no `week_1_overrides`. A mid-week start that keeps a seven-day first week still uses `week_1_overrides`; that rule stays under test on the December 2026 calendar (`tests/decemberSeed.ts`).
9. Every target, home dumbbells included, goes up in 5 lb steps with no ceiling (was: the fixed 10 to 50 lb list and its ladder, replaced 19 Dec 2026).
10. Records dated before 1 Jan 2027 count for nothing in the year (no checks, XP, streaks, badges or weight lifted) but still set the weights: week 1's target builds on the last session logged before the start. Before 1 Jan the app is a warm-up that shows the current Monday to Sunday week only.

---

## 14. Open questions and defaults

| # | Question | Default used until answered |
|---|---|---|
| 1 | Platform and stack | **DECIDED:** web app (PWA) installed on the phone. React + TypeScript + Vite, Dexie, offline-first. Native iOS may be wrapped later |
| 2 | New app or successor to Gear Up v1? | **DECIDED:** brand-new codebase. Hosting on Firebase is still fine |
| 3 | Missed items at week end | **DECIDED:** count as missed, do not roll over; show in the weekly review |
| 4 | Week 1 handling | **DECIDED** for the December 2026 start: week 1 runs Tue 1 Dec to Sun 6 Dec. Upper A is scheduled on Fri 4 Dec. All five sessions are available. Superseded by the 1 January 2027 start: see question 14 |
| 5 | Units and equipment loads | **DECIDED:** lb. Home dumbbells: fixed pairs 10 to 50 lb in 10 lb jumps. Office: Smith machine with 30 lb empty bar and small plate jumps, dumbbells up to 65 lb. **Still open:** office dumbbell step size (assumed 5 lb), whether the office has a 45-degree back extension bench and an adjustable bench, and whether micro-plates will be added at home |
| 6 | Equipment variants | **DECIDED:** show home and office versions. Session toggle plus per-exercise switch (section 5.2). Progression is tracked per variant |
| 7 | Reminders and notifications | **DECIDED:** light daily nudge (section 5.9) |
| 8 | Visual direction and palette | **DECIDED:** Obsidian and Gold (section 11) |
| 9 | Gamification naming and tone | **DECIDED:** Greek ranks (Mortal to God). Lightning on every level-up, bigger on rank-ups, biggest and bright blue on becoming God (section 10) |
| 10 | Body check-ins | **DECIDED:** body weight only, weekly prompt on **Sunday** (section 9) |
| 11 | Sync and backup | **DECIDED:** cloud sync via Firebase, offline-first. **DECIDED:** sign in with a Google account |
| 12 | Streak threshold | **DECIDED:** 100% of items, with the sick and injury pass and sprint substitution (section 4) |
| 13 | Rest timer and haptics default | **DECIDED:** always on, with the rest chime, Sunday weigh-in card, lightning and bronze plaque buttons. No switches in Settings (19 Dec 2026) |
| 14 | First week after the Friday 1 January 2027 start | Week 1 runs ten days, Fri 1 Jan to Sun 10 Jan, with the five sessions on their normal weekdays from Mon 4 Jan and free to be done earlier. Alternatives: a three-day mini week, or starting week 1 on Mon 4 Jan. Review date assumed to be 1 Jan 2028. Casey has not confirmed either. |

10. Switching Upper B from Office to Home shows the home variants (for example incline DB press on an adjustable bench) and its own 5 lb load steps. Progression state for each variant stays separate.
11. Reaching level 35 (Zeus) plays the summit celebration with electric blue lightning; reaching level 10 (Ares) plays the ascension lightning in gold; reaching level 6 plays the level-up lightning.
