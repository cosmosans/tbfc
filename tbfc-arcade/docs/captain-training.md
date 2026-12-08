# Captain Career weekly training

The weekly planner sits at the top of Team Development. Five saved opportunities compete for three weekly session slots. Select the sessions before launching; selected sessions remain available throughout the pre-match week, so the captain can wait until ready without scheduling a date. Leading a session uses Candler Park, switches control between participants, and returns to the same career day. Delegating uses the same development award path with deterministic simulated results.

## Implemented systems

- Stable weekly opportunities, participant lists, requests in Messages, practice commitments, scheduling, cancellation, delegation, completion history, and missed-session handling.
- Finishing Clinic (8 attempts), Passing Gates (10 exchanges), Defensive Duels (6 encounters), Dribbling Circuit (3 circuits), Sprint Challenge (3 races), Shuttle Challenge (3 turns), Combination Play (6 sequences), and Small-Sided Scrimmage (90 seconds).
- Actual possession, pass, shot, regain, movement, gate, and sprint evidence drive led sessions. The normal match actor and goalkeeper systems remain available; career drills do not use Free Practice's empty opposing roster.
- Shared attribute progression, cap, notch animations, and Captain XP. Successful sessions award 1 whole notch per participant, or 2 for excellent personally led sessions. Failed and abandoned drills award nothing. Scrimmages allocate whole notches to each participant’s strongest recorded actions.
- Completed drills persist immediately. Leaving discards unfinished drill evidence and leaves those needs unresolved. Reloading cannot duplicate a completed award. Doing nothing earns no completion credit.
- Supported post-match training callbacks, limited to two per match with a per-player cooldown. Partnership evidence is saved without claiming a new chemistry bonus.
- Five descriptive Vibe states backed by a continuous score. Event history is recorded, but emotional decay and gameplay consequences are deliberately inert.
- New instant Captain Career simulations generate participant evidence for the existing squad-development calculation. Historical reports are not retroactively rewarded.
- Career practice shares the three-track First Touch/Practice soundtrack. Stadium ambience and crowd reactions are disabled; ball, tackle, whistle, and UI effects remain available.

## Scope and tuning

Goalkeeper-specific drills remain outside this milestone. Group participants prioritize the upcoming lineup. Instant simulation evidence uses the current simulated lineup and the existing match duration assumptions; its generated actions reconcile with recorded team shots and player goals. Practice rewards are intentionally smaller than unlimited match farming and use whole-notch rewards.

The full interactive drill set still needs a human controller playtest for difficulty, timing, camera framing, and reward balance. In particular, the late fix separating career drills from Free Practice requires another live defensive/goalkeeper regression pass. Automated checks establish state and scoring behavior, not that every drill feels good on a controller.

## Validation

- 46 focused tests pass across training, drills, commitments, abandonment, inbox, squad development, and multi-season Captain Career behavior.
- Pure drill tests cover gate order, possession requirements, passing exchanges, combinations, defensive outcomes, sprint requirements, and recovery.
- Persistence tests cover all eight drills, one-time rewards, stale identities, abandonment, twelve weeks of opportunity rotation, and simulation evidence reconciliation.
- TypeScript check and Vite production build pass.
- Browser checks exercised a led finishing session, delegated completion, saved results, same-day return, and abandonment. They exposed the Free Practice roster issue described above, which is fixed in source.
- The broader suite has existing failures reproduced against the original code; these are separate from the focused training checks.

No public changelog entry has been added.

## Developer audit export

With Developer Mode enabled, Team Development includes **Export Career Audit**, using the same local JSON download as Player Career. Captain exports include all saved season reports, per-player squad evidence and growth histories, leadership XP breakdowns, current attributes and notches, training metrics and results, scheduling/commitment logs, rewarded event IDs, Vibe events, and the current lineup. Inbox conversations are excluded.

New live matches started with Developer Mode enabled also collect per-player traces of pass attempts, completed/filtered passes, shots and results, regains, resisted tackles, combination bonuses, and movement samples. Traces are limited to 1,000 events per player per fixture, with omitted-event counts; aggregate evidence continues beyond that limit. Recording never changes progression. Historical matches cannot acquire missing traces retroactively.

New training results snapshot their training and development tuning. Training exports contain aggregate drill evidence rather than raw frame-by-frame traces. Full simulation evidence is generated and identified by the report's simulation fields; it is not proof of live actions. In Captain Career's squad evidence, legacy `human*` counters mean qualifying actions by that player, including AI-controlled actions.
