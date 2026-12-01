# Pantheon roadmap after M6

SPEC.md defines milestones M0 to M5; M6 finished the parts of the spec that had no milestone.
Everything below is a proposal. Each item says what it needs from Casey before it can start.

## M7: Cloud sync (SPEC 2, decided)
Firebase Auth (Google) and Firestore. The event log is already append-only with unique ids and
client timestamps, so sync is a two-way merge of event ids: no conflicts, nothing overwritten.
Security rules: each user reads and writes only their own documents.
- **Needs from Casey:** a Firebase project (web app config), Google sign-in enabled, and hosting choice.
- Accept when: two devices logging offline converge on the same history once online.

## M8: Push reminders (SPEC 5.8, decided)
Morning nudge on session days at 06:30, the Friday check and the Sunday weigh-in, via Firebase Cloud
Messaging and a scheduled Cloud Function in America/Vancouver. The in-app Friday and Sunday cards exist.
Permission is asked after the first completed session.
- **Needs from Casey:** M7, a Blaze plan for scheduled functions, and the app installed to the iPhone home screen (iOS 16.4+).

## M9: Units and theme tweaks (SPEC 5.9)
kg display option (stored values stay lb), adjustable deload cadence and program start date in Settings,
and a "start over" that archives rather than deletes (a marker event; exports keep everything).
- **Needs from Casey:** nothing. Confirm kg is wanted at all.

## M10: Structured equipment in the seed
Equipment for each variant is read from exercise names today (covered by a snapshot test). A
`variants.<location>.equipment` field would remove the guesswork.
- **Needs from Casey:** approval to change the seed format.

## Open questions carried forward
1. Past weeks are read-only once Sunday ends. Allow logging a forgotten session late, flagged as such?
2. Home variants that describe a different exercise in prose: Upper A 2A (push-ups), Upper B 1A (overhead press), Lower B 2A (slider curls). Give them their own dose like the goblet squat?
3. PRs earn about a third of all XP because double progression adds a rep most sessions. Keep, or count PRs once per exercise per week?
4. The "first sub-30-second sprint block" badge needs sprint times, which are not logged. Add a time field, or drop the badge?
