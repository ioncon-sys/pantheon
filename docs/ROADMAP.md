# Pantheon roadmap after M6

SPEC.md defines milestones M0 to M5; M6 finished the parts of the spec that had no milestone.
Everything below is a proposal. Each item says what it needs from Casey before it can start.

## M7: Cloud sync (SPEC 2, decided)
Firebase Auth (Google) and Firestore. The event log is already append-only with unique ids and
client timestamps, so sync is a two-way merge of event ids: no conflicts, nothing overwritten.
Security rules: each user reads and writes only their own documents.
- **Needs from Casey:** a Firebase project on the free Spark plan (web app config) with Google sign-in enabled. Firebase Hosting is free too.
- Accept when: two devices logging offline converge on the same history once online.

## Not planned: push reminders
Dropped by Casey: scheduled push notifications need Firebase's paid (Blaze) plan. The in-app
Friday check and Sunday weigh-in cards cover the same moments while the app is open.

## M8: Units and theme tweaks (SPEC 5.9)
kg display option (stored values stay lb), adjustable deload cadence and program start date in Settings,
and a "start over" that archives rather than deletes (a marker event; exports keep everything).
- **Needs from Casey:** nothing. Confirm kg is wanted at all.

## M9: Structured equipment in the seed
Equipment for each variant is read from exercise names today (covered by a snapshot test). A
`variants.<location>.equipment` field would remove the guesswork.
- **Needs from Casey:** approval to change the seed format.

## Decided since M6
1. Past weeks stay read-only. Missed work becomes **lost gains**: its full prescribed weight, costing 1.5x the XP lifting it earns.
2. Home variants without an adjustable bench have their own doses (push-ups, seated DB overhead press, prone DB leg curl).
3. PRs stay about a third of all XP (PR XP 65; calibration asserts the share).
4. Sprint logs record total block time; the sub-30-second badge uses it.
5. Firebase on the free Spark plan only: Auth and Firestore are free at this scale.
