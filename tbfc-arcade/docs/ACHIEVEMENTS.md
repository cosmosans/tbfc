# Achievement rollout — December 1, 2026

Player-facing name: **Challenges**. Internal achievement IDs and storage keys remain unchanged to preserve saved progress.

### Unlock styling preview

Open **Debug → Challenge Unlock Preview**. Choose any active challenge, then use Trigger unlock, Trigger three unlocks, Preview save error, or Clear preview. Previous/Next buttons allow controller navigation. The preview uses the same independent alert queue as matches: each award has a 900 ms Burn Burst entrance, a four-second readable hold with drifting embers, and a 300 ms burn-away exit before the next award. Reduced-motion settings disable the burst and movement. Timing lives in `alertQueue.ts`; the effects are in `achievements.css`. Clearing or leaving the preview cancels its pending alerts. It never calls the achievement evaluator or writes saved progress. The revised supplied recording (impact cue at 0.9 seconds), stored as `audio/challenge-unlock.mp3`, plays once at the start of each award through the sound-effects bus, including in the preview. Clearing the preview stops playback; save errors have no celebratory sound.

The production notification and preview both use `src/achievements/unlock.html`, `appendUnlocks` in `ui.ts`, and the `.achievement-results` rules in `achievements.css`. Edit those to style the actual notification; `preview.css` only styles the workshop surrounding it. Each queued alert uses the heading “Challenge complete”. Alerts use a manual popover outside the post-match modal, do not move focus or pause play, and remain above other dialogs. Changes to the shared CSS update the local preview immediately. Style the separate `.challenge-complete-heading` (`h3`), `.challenge-complete-name` (`strong`), and `.challenge-complete-description` (`p`) elements independently. Each award is wrapped in `.challenge-complete-item`, including when multiple awards appear together.

This is the first playable achievement collection, not the completed 99-achievement approved catalog. The source workbook contains 120 rows, including seven distinct stadium variants sharing ACH-041. `src/achievements/seed.json` preserves source IDs, titles, conditions, hidden suggestions, review status, and notes. Stadium variants use stable IDs such as `ACH-041-eastside`. Cut, Review, Revise, and Retired mode entries cannot unlock. Approved entries without verified gameplay instrumentation are staged, not displayed as obtainable.

## Confirmed design decisions

- All standard lengths — 2, 3½, and 5 minutes per half — qualify for competitive single-match and cumulative achievements. No blanket difficulty restriction. Arcade and Classic (formerly Simulation) controls qualify equally.
- 100/300 career goals accumulate across the whole human-controlled team, across players and eligible gameplay; goals commit immediately.
- Collection requirements are frozen to this release, not automatically expanded with future content. House Party uses `classic`, `street`, `snowpocalypse`, `longRange`, `firstToFive`, `inferno`, `survival`, `beatTheClock`, `airBalls`, `mysteryMatch`, `penaltyShootout`, and `houseRules`. Street is one mode regardless of size.
- Tourist uses the six classic arenas: `school` (Grant Park / High School), `westend`, `southside` (Old 4th Ward), `mill` (Cabbagetown), `eastside` (Candler Park), and `topdeck` (Midtown). Frequent Flyer adds `gulch`, with Day, Evening, and Night at each.
- The Craftsman accepts any successfully curved goal by Daniel, the existing internal identity for Daniel Lee. José's signature uses the existing `José` identity on Turf Burners FC only.
- Return Ticket means the next kickoff possession after conceding, without a time limit while possession is retained. It remains staged until authoritative possession-chain tracking is available.
- Gulch Greatness explicitly allows official Street wins, overriding the competitive stadium-win default.
- Five Alive requires the five-goal target, not the optional three- or ten-goal targets.

## Architecture and integrity

`eligibility.ts` owns policy checks and UI labels. Context captures match ID, mode, arena, difficulty, controls, duration, human/AI teams, modifiers, debug/simulation/attract status, and career save identity. Canonical rules are compared at entry; unknown rule changes and gameplay modifiers fail closed. All current House Rules and Mystery modifiers are classified; Mystery's `normal` modifier never changes Mystery Match's exclusion. Cosmetic, audio, camera, and ordinary control settings do not enter gameplay-modifier evaluation.

`engine.ts` evaluates irreversible goal, action, and environmental conditions during eligible gameplay. Wins, clean sheets, exact final scores, full-match foul-free conditions, participation and completed-match collections wait for the final result. Local storage key `tbfc.achievements.v1` contains counters, unlocked timestamps, and processed-match receipts in one write. Receipts are not pruned. Season fixture identity combines save ID, season, and round to prevent restored fixture farming. Kick Off and shootout attempts receive new UUIDs. Already earned live awards and cumulative event counters survive quitting or restarting; incomplete match/win credit is never awarded. Live counter receipts prevent double counting at full time or when replaying the same stable fixture ID. Subsequent invalidation blocks further progress without revoking awards earned beforehand. Duplicate event IDs and repeated finalization callbacks are ignored. Storage errors preserve existing data and do not announce unsaved unlocks.

Changes of human-controlled teams, rules, difficulty, duration, or environmental settings invalidate the active attempt permanently. A new attempt is required to restore eligibility. Gameplay integrations must call `invalidate` immediately for any future debug action or modifier introduced outside the rules object; do not allow a later toggle-off to repair eligibility. Future replay integrations must never forward authoritative gameplay events. Existing highlight playback does not call the scoring hooks.

Competitive and mode-performance achievements require humans on exactly one side against CPU opposition. Cooperative controllers on that side are eligible. Opposing players never contribute attacking goals, and own goals are counted only by explicit own-goal challenges. Environmental and participation achievements allow human opponents. House Rules and Mystery only contribute to House Party, never competitive or general participation counters.

All discoveries currently settle at match completion, including rooftop balls. This avoids granting an immediate achievement that could later be invalidated. Practice does not feed match progress; training entries remain staged. Historical career statistics are not backfilled because their eligibility is unknown. Progress is device-local, without account/cloud synchronization or tamper-proof server verification.

The menu shows only active approved entries, hides secret conditions until earned, and uses a four-column grid on desktop with two/one columns on narrower displays. Result screens show new unlocks. Side Select and season lineup setup use the centralized eligibility indicator.

## Deferred instrumentation and decisions

- Open play/direct free kicks: record the authoritative restart origin through all shot, rebound, and loose-ball paths before enabling ACH-003/007.
- Headers, volleys, first touch, saves, burn activation, passing chains, assists on both sides, substitutions, formation changes, individual tackles, and complete-match appearances need complete event coverage before their corresponding challenges activate.
- Uprights and passing trains need authoritative stadium triggers; rooftop discoveries already use actual roof-fall physics.
- Return Ticket needs kickoff-possession tracking. Don't Mind Me needs proof that the trajectory passed around a defender, not just curl input.
- Season outcomes, streaks, attendance, promotion, tutorial completion, and active practice time need dedicated save-aware evaluators that exclude simulated fixtures. Do not infer these from historical aggregate stats.
- Everybody Eats needs a frozen roster review: the current art/playable Burner pool is broader than the default squad. Sean must be excluded as instructed in the seed. Club collection achievements likewise need a reviewed release club list.
- Maximum Survival disadvantage needs a precise minimum-team-size definition. Park the Bus needs a halftime lead/score timeline. Ultimate Turf Burner stays deferred until the final achievement dependency set is agreed.

## Validation

The achievement test suite covers both controls and all durations, José's eligible and prohibited hat tricks, Mystery counters, own goals, away-side attribution, co-op/HvH, Survival, rooftop discovery, monotonic invalidation, abandonment, duplicate events/finalization/reloaded match IDs, replay/simulation/debug/attract exclusion, cosmetic settings, the actual modifier registries, frozen House Party coverage, UI consistency, save failures, and seed integrity.

Run `node --experimental-transform-types --test tbfc-arcade/tests/achievements.test.mjs` and `npm run build`. The wider arcade suite currently also reports failures in the untouched career division-seeding expectation and Street shared-material expectation. A standalone arcade type check reports an existing `grounds.ts` callable-union error; the main application build passes.

## Approved catalog and overrides

The table below is a snapshot of this rollout; `seed.json` plus the explicit live-ID list in `engine.ts` remain authoritative. Competitive entries use the three standard half-length presets. Mode, arena, and season-only overrides are shown explicitly.

| ID                | Achievement              | Class         | Overrides                      | Rollout |
| ----------------- | ------------------------ | ------------- | ------------------------------ | ------- |
| ACH-001           | Taste the Turf           | participation | —                              | Active  |
| ACH-002           | Off the Mark             | competitive   | —                              | Active  |
| ACH-003           | Finding Your Feet        | competitive   | —                              | Staged  |
| ACH-004           | Goal Machine             | competitive   | —                              | Active  |
| ACH-005           | Certified Baller         | competitive   | —                              | Active  |
| ACH-006           | From the Spot            | competitive   | —                              | Active  |
| ACH-007           | Bend It                  | competitive   | —                              | Staged  |
| ACH-008           | Three's Company          | competitive   | —                              | Active  |
| ACH-009           | Take a Bow               | competitive   | —                              | Staged  |
| ACH-010           | Use Your Head            | competitive   | —                              | Staged  |
| ACH-011           | Safe Hands               | competitive   | —                              | Staged  |
| ACH-012           | Brick Wall               | competitive   | —                              | Active  |
| ACH-013           | We Are Turf Burners FC   | competitive   | —                              | Active  |
| ACH-014           | Everybody Eats           | competitive   | —                              | Staged  |
| ACH-015           | Total Football           | competitive   | —                              | Active  |
| ACH-018           | Friendship Goals         | competitive   | —                              | Staged  |
| ACH-019           | Super Sub                | competitive   | —                              | Staged  |
| ACH-020           | The Usual Suspects       | competitive   | —                              | Staged  |
| ACH-021           | Squad Rotation           | competitive   | Season only                    | Staged  |
| ACH-022           | Club Legend              | participation | Season only                    | Staged  |
| ACH-023           | The Craftsman            | competitive   | —                              | Active  |
| ACH-024           | Mexican Hat Trick        | competitive   | —                              | Active  |
| ACH-025           | Marathon Man             | competitive   | —                              | Staged  |
| ACH-027           | Wrong Football           | environmental | school                         | Staged  |
| ACH-028           | Extra Point              | environmental | school                         | Staged  |
| ACH-030           | That's a Liability       | environmental | topdeck                        | Active  |
| ACH-031           | Air Mail                 | environmental | topdeck                        | Active  |
| ACH-034           | Right on Schedule        | environmental | westend                        | Staged  |
| ACH-037           | Express Service          | competitive   | —                              | Active  |
| ACH-038           | Return Ticket            | competitive   | westend                        | Staged  |
| ACH-039           | Touch Grass              | training      | eastside                       | Staged  |
| ACH-040           | Atlanta Summer           | competitive   | eastside                       | Active  |
| ACH-041-eastside  | Parkside Player          | competitive   | eastside                       | Active  |
| ACH-041-school    | Friday Night Lights      | competitive   | school                         | Active  |
| ACH-041-mill      | King of the Mill         | competitive   | mill                           | Active  |
| ACH-041-westend   | Station Soccer           | competitive   | westend                        | Active  |
| ACH-041-southside | Little League            | competitive   | southside                      | Active  |
| ACH-041-topdeck   | High Riser               | competitive   | topdeck                        | Active  |
| ACH-041-gulch     | Gulch Greatness          | modeSpecific  | street; gulch                  | Active  |
| ACH-042           | Heavy Metal              | competitive   | —                              | Staged  |
| ACH-045           | Feeling Hot              | competitive   | —                              | Staged  |
| ACH-046           | Turf Burner              | competitive   | —                              | Active  |
| ACH-047           | Absolute Inferno         | competitive   | —                              | Active  |
| ACH-048           | Fire With Fire           | competitive   | —                              | Active  |
| ACH-049           | Fire Extinguisher        | competitive   | —                              | Staged  |
| ACH-050           | Physics is Phun          | competitive   | —                              | Active  |
| ACH-051           | Don't Mind Me            | competitive   | —                              | Staged  |
| ACH-054           | Liquid Football          | competitive   | —                              | Staged  |
| ACH-056           | Frame Perfect            | competitive   | —                              | Staged  |
| ACH-057           | It's Not Over            | competitive   | —                              | Active  |
| ACH-058           | Resurgens                | competitive   | —                              | Active  |
| ACH-059           | Never Say Die            | competitive   | —                              | Active  |
| ACH-061           | Giant Killer             | competitive   | —                              | Active  |
| ACH-062           | I Didn't Hear No Bell    | competitive   | —                              | Active  |
| ACH-063           | Park the Bus             | competitive   | —                              | Staged  |
| ACH-064           | Smash and Grab           | competitive   | —                              | Active  |
| ACH-066           | The Great Escape         | competitive   | —                              | Staged  |
| ACH-067           | Unbreachable             | competitive   | —                              | Active  |
| ACH-068           | Invincible               | competitive   | Season only                    | Staged  |
| ACH-069           | House Party              | participation | Custom participation exception | Active  |
| ACH-072           | The Floor Is Lava        | modeSpecific  | airBalls                       | Staged  |
| ACH-073           | Air Traffic Control      | modeSpecific  | airBalls                       | Active  |
| ACH-074           | Last Man Standing        | modeSpecific  | survival                       | Active  |
| ACH-075           | Less Is More             | modeSpecific  | survival                       | Staged  |
| ACH-076           | From Downtown            | modeSpecific  | longRange                      | Active  |
| ACH-077           | No Trespassing           | modeSpecific  | longRange                      | Active  |
| ACH-078           | Five Alive               | modeSpecific  | firstToFive                    | Active  |
| ACH-079           | Small Side, Big Heart    | modeSpecific  | street                         | Active  |
| ACH-080           | Cool Under Pressure      | modeSpecific  | penaltyShootout                | Staged  |
| ACH-081           | Matchday One             | participation | Season only                    | Active  |
| ACH-082           | The Long Haul            | participation | Season only                    | Staged  |
| ACH-083           | Moving On Up             | competitive   | Season only                    | Staged  |
| ACH-084           | Started From the Bottom  | competitive   | Season only                    | Staged  |
| ACH-085           | Champions                | competitive   | Season only                    | Staged  |
| ACH-086           | Dynasty                  | competitive   | Season only                    | Staged  |
| ACH-089           | Fortress                 | competitive   | Season only                    | Staged  |
| ACH-090           | Road Warriors            | competitive   | Season only                    | Staged  |
| ACH-091           | Who's Available Tonight? | competitive   | Season only                    | Staged  |
| ACH-092           | Club Historian           | participation | Season only                    | Staged  |
| ACH-094           | Agent of Chaos           | competitive   | —                              | Active  |
| ACH-095           | We Changed Sides?        | competitive   | —                              | Active  |
| ACH-096           | Woodwork Enthusiast      | competitive   | —                              | Active  |
| ACH-097           | Have a Word, Ref         | competitive   | —                              | Active  |
| ACH-098           | Early Bath               | competitive   | —                              | Staged  |
| ACH-099           | Tactical Mastermind      | competitive   | —                              | Staged  |
| ACH-101           | Ball Ball Ball           | competitive   | —                              | Staged  |
| ACH-102           | Personal Space           | competitive   | —                              | Staged  |
| ACH-103           | That Was Fun             | competitive   | —                              | Active  |
| ACH-104           | Participation Trophy     | competitive   | —                              | Active  |
| ACH-105           | Is This Thing On?        | modeSpecific  | penaltyShootout                | Staged  |
| ACH-107           | Meteorologist            | participation | —                              | Active  |
| ACH-108           | Night Shift              | participation | —                              | Active  |
| ACH-109           | Tourist                  | participation | —                              | Active  |
| ACH-110           | Frequent Flyer           | participation | —                              | Active  |
| ACH-111           | Back to School           | training      | —                              | Staged  |
| ACH-113           | Equal Opportunity        | competitive   | —                              | Staged  |
| ACH-114           | Know Your Enemy          | competitive   | —                              | Staged  |
| ACH-115           | Arcade Addict            | participation | —                              | Active  |
| ACH-116           | The Ultimate Turf Burner | participation | —                              | Staged  |
