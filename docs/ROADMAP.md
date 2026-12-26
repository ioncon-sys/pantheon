# Pantheon roadmap after M6

SPEC.md defines milestones M0 to M5; M6 finished the parts of the spec that had no milestone.
Everything below is a proposal. Each item says what it needs from Casey before it can start.

## Casey's improvement list
Built 2026-12-13:
- [x] More rotational work: half-kneeling band chop (Lower B, 2 sets) and standing band rotation
  (Sprints + Core, 3 sets), both from week 3 (`from_week` in the seed, so weeks 1 and 2 are unchanged).
  With Thursday's Pallof press that is trunk rotation work on Tuesday, Thursday and Saturday.
- [x] More buttons: sessions are a button grid instead of a sideways scroll, and Log sets, Skip and
  Target sit on every open exercise instead of behind its arrow.
- [x] "Only what's left this week" toggle.
- [x] Overdue is a dropdown, and every workout card folds to its header. Today's opens by itself.
- [x] Every button visibly presses and changes colour when tapped (`src/ui/press.ts`).
- [x] Bronze dusk restyle: gradient page, struck-metal icons, medals and seals, icon-only floating tab bar, new buttons, dropdowns and spacing (`src/styles/dusk.css`, `src/ui/Icons.tsx`).
- [x] Upper / Lower / Core split. Every exercise has an `area` in the seed, and every logged exercise
  event stores it (local database, Firestore, JSON and CSV exports). Older events are filled in when
  the app updates, then uploaded again.

Open, from Casey's "Pantheon" note:
- [x] App logo: a golden Greek helmet (Casey's image, `design/app-icon.webp`; was a lightning bolt).
- [x] God coins: Casey's artwork for all eight gods replaces the line emblems (`src/assets/gods`, originals in `design/gods`).
- [x] Weekly review is an animated full-screen deck: it flies in, and each slide plays as you scroll to it (`src/ui/ReviewSheet.tsx`, `src/ui/deck.css`).
- [x] One label spec for every button and square bronze brick icon buttons in place of circles (`src/styles/tiles.css`).
- [x] Session and body-area filters live in one "Showing" dropdown (`src/ui/WeekScreen.tsx`).
- [x] Every button square-cornered; labels centred on the button box to within half a pixel (`src/styles/tiles.css`).
- [x] Every button is a bronze plaque from Casey's reference image (2026-12-14): gold rim, Greek key band, inner gold line, brown panel, gold inscription capitals. Pressing one sends a band of light across it (`src/styles/plaque.css`, `src/assets/plaque`). Labels were shortened where they did not fit the panel ("Log sets" lost its plus, "Only what's left").
- [x] Muscle maps use Casey's statue artwork (2026-12-14, `design/body-figures.jpg`) in place of the armour-plate figure: Progress, the weekly review, each exercise and the session thumbnails. A worked muscle shows a brighter copy of the statue inside that muscle's outline, so the heat follows the body. The ramp is wider (dark bronze to bright gold) and the key uses the same tones (`src/ui/body/figure.ts`, `scripts/body-figures.py`).
- [x] Casey's four mockups of 2026-12-14 (week top, week list, Weeks by Month, Settings) are built as the default look (`src/styles/laurel.css`, ornaments drawn by `scripts/ornaments.mjs` into `src/assets/ornament`): titles in gold Roman capitals (Cinzel replaces the blackletter everywhere) with laurel branches; the week's progress inside a laurel wreath; a Greek key running through the week header; a gold god chip; the Sunday weigh-in in a scoop-cornered double-line card with a gold Save and a plain "Not today"; Daily as one card with hairline rows; "Showing" as a framed bar with the choice in its own field; Overdue and Done as plain folding headings; each exercise in its own card with its order code (1A, 1B) in the tick box until it is done; week cells with a fine knotted frame, deload weeks lit between laurels; gold switches; settings grouped in cards.
- [x] The plaque buttons are now optional: Settings > Look > "Bronze plaque buttons" (off by default, because the mockups came after the plaque reference and show slim buttons). The band of light on press is on in both looks.
- [x] Badges follow Casey's mockup of 2026-12-14: each badge is a card in a Greek-key frame with a flower in each corner (`badge.svg` and `badge-on.svg`, drawn by `scripts/ornaments.mjs`), a round bronze coin, and a laurel pill reading "Not yet" or "Earned 14 Dec" (a meter and "37% there" while in progress). The four weight milestones up to 500,000 lb use the struck scenes cut from Casey's image (`src/assets/badge`: lion, boar, hydra, Atlas; the corner the lock covered was repaired). Casey sent no art for the other badges (1,000,000 lb, first full week, streaks, 100 sessions, sprint, pull-ups, first PRs), so they use a plain coin from the same image (`blank.webp`) with the line glyph and number raised on it.
- [x] The climb on the Year screen is Casey's "Ascent to Olympus" painting of 2026-12-14 (`src/ui/Olympus.tsx`, `src/assets/olympus/scene.webp`): the painting is cropped to the mountain and its painted coins and pin were painted out, so the app draws its own. One coin per week (53) sits on the painted path: bright for a complete week, a hollow ember ring for a missed one, plain gold for weeks ahead; a pin with a runner and a ring of light marks this week. Tap or drag on the picture to pick the nearest week, or use the 44 px arrows under it (the picture is also a keyboard slider); the picked week's dates and plan show under the picture and the same week lights up in Weeks by month. Coins are spaced evenly and pushed apart at the hairpins so none stack.
- [x] Exercise names are one plain line (2026-12-15, Casey's request): brackets, "or" options and stand-in reasons are gone from every name in `data/program.seed.json`. Each item has a `cue` (how to do the movement well: position, posture, range, tempo, when to stop), shown as the gold hint with a spark on the row, in the logger and in workout mode, and a `note` (kit options, limits, what to cut first), shown only in the opened details with the superset and warm-up lines. A location can carry its own cue and note. Sets, reps, rest, order, priorities and the detected equipment are unchanged.
- [x] The year starts on Friday 1 January 2027 and is reviewed on Saturday 1 January 2028 (2026-12-15, Casey's request). Week 1 runs ten days, to Sunday 10 January (SPEC question 14, not yet confirmed by Casey). Records dated before the start are set aside, never deleted: they count for nothing but still set the weights (`foldEvents` in `src/week/events.ts`, `src/week/season.ts`). Start over keeps the weights the same way. Until 1 January the week screen is a warm-up that shows the current Monday to Sunday week and earns nothing.
- [x] Settings follows Casey's mockup of 2026-12-15: a Greek-key bracket inside each card corner (`key-corners.svg`), switches as a dark slot with a gold rim and a coin knob, and the reading face is now Lato (self-hosted, `@fontsource/lato`) in place of Alegreya Sans, across the app and the welcome page, for clearer small text. Proposed, not yet confirmed by Casey.
- [x] Tap a muscle on the Progress statues to see every exercise that trains it (2026-12-17, Casey's request): the muscle is outlined, and a panel under the statues lists the exercises session by session, with main or also worked, the week's sets and reps, and sets logged that week. The statues are larger so muscles can be tapped, a tap just outside a small muscle still counts, and a "Exercises for a muscle" list does the same job for keyboard and screen-reader use. Names follow each session's Home or Office choice; all of it is read from the seed's `muscles` (`src/ui/body/exercises.ts`, `hit.ts`, `MusclePanel.tsx`, `MuscleWeek.tsx`).
- [x] Typography and spacing pass (2026-12-20, Casey's rules, SPEC section 11): IBM Plex Sans replaces Lato as the reading face (self-hosted, `@fontsource/ibm-plex-sans`) beside Cinzel; one size scale and three weights; every padding, margin and gap on the 8 px grid with shared gutter, section and card tokens; soft shadows and glows removed outside the celebration; one gold main button per screen (`leadSessionId` in `src/week/views.ts`), with Skip and Change target moved inside the opened exercise. `tests/designRules.test.ts` fails the build if a banned font, an off-scale size, an off-grid space or a soft shadow comes back. Screenshots: `screenshots/type-*.png`.
- [x] Set logger rebuilt around how it is used (2026-12-20, Casey's request: minus and plus back to 44 px, better looking, animated, easier): one set is open at a time with full-size steppers and a single gold "Set 2 done · rest 2:30" button; the other sets fold to one line ("50 lb × 8"). Ticking a set starts the rest, folds it with a drawn tick and opens the next; after the last set Save becomes the gold button and scrolls into view. A set cannot be ticked until its reps (or seconds, or weight) are in. Holding minus or plus repeats the step; the first tap on an empty box starts from the set before, last time, or the bottom of the rep range (nothing is filled in for you); the number rolls as it changes. The rest before a set shows as a clock and a teal line on that set. Optional added weight sits under reps. "Change target" stacks its label above the stepper on phones under 360 px. Helpers and tests: `src/ui/setRows.ts`, `tests/setRows.test.ts`; parts: `src/ui/SetCard.tsx`, `src/ui/Stepper.tsx`, `src/styles/logger.css`. Screenshots: `screenshots/logger-*.png`.
- [x] Check marks are bronze, not teal (2026-12-20, Casey's request): the tick on a done exercise, daily habit or set, the undo tick, the check-off burst and row glow, and the session-complete stamp use the new `--bronze` token with a dark tick (contrast tested). Teal stays for progress, rest and logged numbers.
- [x] No teal anywhere (2026-12-20, Casey's request): the progress ring, logged numbers, the rest clock and bar, switches, workout-mode progress, the week-complete card, completed-week bars and chart columns are bronze; the `--teal` token is gone. Because bronze sits close to ember and gold, a missed week is now a broken ember bar (a completed week stays a solid bar), and the second chart line (estimated max) is pale gold and dashed with a matching legend key. Palette checked with the dataviz validator; contrast tested.
- [x] Visual polish pass (2026-12-22, Casey's request "make visuals look better"): one set of week marks everywhere (`src/ui/WeekMark.tsx`): a bronze tick for a complete week, a hollow ember ring for a missed one, replacing the broken ember bar. The week list under the title now uses the same cells and legend as Weeks by Month. "Sick or hurt" and the week review share one row; "Only what's left this week" is a plain switch row, not a plaque; the backup note has its full width. The XP bar sits under the god's name instead of across it. An exercise's priority follows its dose without a stray dot, and a done exercise no longer asks for a starting weight. The Ascent card's arrows sit clear of its frame with the week centred between them. Screenshots: `screenshots/polish-*.png`.
- [x] Today's workout leads the week screen (2026-12-22, Casey's choice): with nothing filtered, Today and the folded Overdue section sit straight under the header, above the cards, daily habits and Showing bar. The header says how many sessions are overdue. Picking a session or body area puts every result under the Showing bar and scrolls the bar to the top. The injury card and deload banner stay above the workout. Order lives in `SECTION_ORDER` (`src/week/views.ts`). Screenshot: `screenshots/polish-today-first.png`.
- [ ] Undecided: SPEC question 14, the ten-day first week and the 1 January 2028 review date.
- [x] Once a set is ticked done, its weight and reps are locked until the tick is removed (2026-12-20, part of the new set logger: "Change this set" unticks it).
- [ ] Undecided: move the "Only what's left this week" switch into the Showing dropdown (Claude's suggestion, 2026-12-13; Casey has not answered).
- [ ] Undecided: give the welcome page the bronze look and helmet logo (it still has the blue night-sky art and crown).

Look and feel, as Casey set it on 2026-12-13 (keep to these):
- Bronze dusk gradient page, never flat black. Struck-metal relief for icons. Icon-only bottom bar.
- Default look is Casey's mockups of 2026-12-14 (`src/styles/laurel.css`, loaded after `tiles.css`): one fine gold line around buttons and cards, sentence-case labels, a gold fill for the main action, plain gold chevrons on rows that open, gold Roman capitals (Cinzel) for titles and headings, laurel on titles, the wreath and deload weeks. Do not bring the blackletter back.
- Bronze plaque buttons (Casey's reference of 2026-12-14, `src/styles/plaque.css`) are an option in Settings > Look. The file is scoped to `html[data-plaque]` and must keep working with every layout: check both looks at 390 and 320 px when a screen changes.
- Button labels are centred on the button's own panel. IBM Plex Sans needs no correction (`--cap-fix: 0em` in `tiles.css`); Cinzel's high capitals are corrected in `plaque.css`.
- Type, spacing, one-main-button and no-soft-shadow rules: SPEC section 11, checked by `tests/designRules.test.ts`.
- A pressed button sinks slightly and a band of light crosses it once (still, brighter panel under reduced motion).
- Week cells stay 44 px tall and the week arrows 44 px (the mockups draw them smaller; the tap-target rule wins).
- Gold = achievement or main action, teal = done, ember = overdue or lost gains, blue = Zeus only.
- App icon, god coins and the muscle-map statues are Casey's own artwork (`design/`); do not redraw them.
- Not yet checked on a real iPhone: the review deck's motion, the laurel look, the plaque buttons and the shine, the home-screen icon.

## M7: Cloud sync (built; waiting on a phone test)
Firebase Auth (Google) and Firestore on the free Spark plan, project `project-pantheon-ad834`.
Each event is one document at `users/{uid}/events/{eventId}`, stamped with the server time it was
stored. A sync round downloads what is new since the last round (with a one-minute overlap), adds
anything missing locally after strict validation, then uploads whatever the cloud lacks in batches of
400. Events are immutable and keyed by id, so this is a set union: nothing is overwritten or deleted.
- Runs on start, when the app comes back to the foreground or online, and 3 s after anything is logged.
- Firebase loads only once sync is turned on (a separate, precached chunk); offline use is unchanged.
- Security rules: `firestore.rules`, pasted into Firestore > Rules. Own documents only, no deletes.
- Tested: two simulated devices logging offline converge; a second round moves nothing; malformed cloud
  documents are rejected; a new account re-uploads; large histories batch under the write limit.
- **Needs from Casey:** paste the rules, then sign in on the phone and on a second device.

## Not planned: push reminders
Dropped by Casey: scheduled push notifications need Firebase's paid (Blaze) plan. The in-app
Friday check and Sunday weigh-in cards cover the same moments while the app is open.

## M8: Settings (done)
Deload rhythm (every 4 to 8 weeks) and a reversible Start over that archives, never deletes.
The kg display was left out: Casey trains in lb on lb equipment.
Note: changing the deload rhythm recalculates which past weeks count as deloads too.

## Shipping (done)
GitHub Pages deploys on every push to main (free). One-time step for Casey: repository
Settings > Pages > Source: GitHub Actions. The app is then at https://ioncon-sys.github.io/pantheon/.

## Phone readiness (done)
Persistent storage request, share-sheet backups with a 14-day reminder, updates that wait for
"Update now", an install hint on iPhone Safari, and a clarity pass (every control framed, 44 px,
check-off animations; `npm run audit:buttons`).

## Training and imagery (done)
- **Workout mode:** Start session opens one exercise at a time with its target, cue and muscle
  map. The screen stays awake, saving moves to the next exercise, and it ends on a session-complete
  screen. Level-ups, PRs, +XP and Undo appear above it (top-layer popovers).
- **Undo** for five seconds after a one-tap check or skip; a **rest chime** (Settings switch).
- **Muscle maps** from the seed's `muscles`: per exercise, per session (thumbnail), and weekly sets
  per muscle as a heat map (Progress and the weekly review). On Progress, tapping a muscle lists
  the exercises that train it.
- **Medals** for badges, **seals** for the gods (pages, ascension, standing card, year review),
  the god ladder drawn as a climb, and the year drawn as a switchback path up Olympus.
- **PR notice** naming the exercise, and a **trend line** in each exercise's history.
- **Clearer text:** a larger type scale (nothing under 13 px), "left in the tank" for RIR,
  "estimated max" for 1RM, labelled targets, "Bodyweight + 2.5 lb", reps per side, plain
  progression reasons, a first-week welcome card, and set rows that wrap on 320 px phones.

## M9: Structured equipment in the seed
Equipment for each variant is read from exercise names today (covered by a snapshot test). A
`variants.<location>.equipment` field would remove the guesswork.
- **Needs from Casey:** approval to change the seed format.

## Decided since M6
1. Past weeks stay read-only. Missed work becomes **lost gains**: its full prescribed weight, costing 1.5x the XP lifting it earns.
2. Home variants without an adjustable bench have their own doses (push-ups, seated DB overhead press, B-stance DB Romanian deadlift for leg curls).
3. PRs stay about a third of all XP (PR XP 65; calibration asserts the share).
4. Sprint logs record total block time; the sub-30-second badge uses it.
5. Firebase on the free Spark plan only: Auth and Firestore are free at this scale.
