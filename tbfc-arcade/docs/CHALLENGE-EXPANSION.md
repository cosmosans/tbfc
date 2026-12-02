# Final challenge expansion — December 1, 2026

Source: `TBFC_Arcade_Achievements_Expansion (2).xlsx`, “Expansion Catalogue”. The actual catalog has 81 rows: 75 Approved, five Review, one Cut. The “142 candidate ideas” heading and overview candidate counts are stale. Individual row review statuses govern eligibility; the overview's generic candidate guidance is not an instruction to disregard those statuses. The source workbook was not modified.

## Release decisions

- Preserve original `ACH-*` IDs and saves; the expansion has a separate `EXP-*` namespace. Missing source IDs become `EXP-JAN-MOONEY`, `EXP-ENERGIZER-BUNNY`, and `EXP-ROCKET-MAN`, retaining `?` as their source ID and the original worksheet row.
- EXP-089 Head Office is merged into existing ACH-073 Air Traffic Control. It does not award twice and does not add a second mastery prerequisite.
- EXP-088 is renamed First Class. The original stadium collection keeps Frequent Flyer.
- EXP-107 Time Traveller and EXP-115 The 90-Second Club remain deferred until Beat the Clock's win condition is defined. EXP-111 Efficiency Expert is live and requires five attributed attacking goals, unlocking as the fifth goes in.
- All 11 mastery challenges are included. Requirements are frozen explicitly in `src/achievements/mastery.ts`: approved, mode-specific, non-failure challenges from both catalogs. Classic mastery includes only entries explicitly labeled Classic (EXP-035 and EXP-038), not general competitive or player-signature challenges. Survival excludes Extinction Event; Penalty Shootout excludes Is This Thing On?; Review and Cut entries never become prerequisites.
- Approved prerequisites that still need implementation remain in the mastery requirement lists. A mode cannot be mastered simply by finishing the subset currently live. Arcade Royalty requires all ten mode mastery rewards, and is evaluated after those rewards so completion can cascade on the same match result.
- Chris, Meghan, and Jan's tackle signatures each require five tackles in one completed match with zero fouls by that player. Fouls by teammates do not disqualify the player's personal condition. These signatures require the named player on the human-controlled TBFC team.
- Olympic Figure Skater counts actual, boundary-clamped displacement on ice with a neutral movement stick, for a human-controlled player only. Pauses, replays, celebrations, restarts, and AI teammates are excluded. Distances use the existing pitch convention of approximately one metre per world unit; counters commit during eligible Snowpocalypse play, and full time commits any remaining fractional distance.
- Stadium milestones now read Parkside Player (eastside/Candler Park), Friday Night Lights (school/Grant Park), King of the Mill (mill/Cabbagetown), Station Soccer (westend), Little League (southside/Old 4th Ward), High Riser (topdeck/Midtown), and Gulch Greatness. Names change without altering IDs, unlocks, counters, or requirements. Friday Night Lights does not introduce a night-only restriction.

## Implementation

This pass adds 45 performance challenges and 11 mastery rewards: 108 active challenges including the original 52. Of the 75 approved expansion rows, one is merged, two are explicitly delayed, and 16 still require additional event coverage. Five Review entries and the Cut entry stay inactive.

`expansion-seed.json` preserves the submitted content, source locations, review status and user corrections. `expansion.ts` evaluates the live expansion; `mastery.ts` stores the final dependency graph. The existing engine retains atomic progress/receipt persistence, provisional events, permanent invalidation, CPU-opponent requirements, away-side attribution, duplicate protection, and unchanged storage keys.

New live hooks record individual tackles, fouls and saves; exact Air Balls finish types; shot origin relative to the penalty area; controlled neutral-stick snow motion; and shootout kick history as each kick resolves. Debug unlock previews automatically include all new active challenges, without changing progress.

Winter Wonderland freezes the five outdoor classic stadiums: school, westend, southside, eastside, topdeck. It excludes the indoor mill and Street-only gulch. First to Five rewards require the five-goal target. Volleywood counts `VOLLEY`, not half-volleys or bicycle kicks. Special Delivery counts airborne HEADER/VOLLEY/BICYCLE KICK BURN finishes, not penalties or grounded shots. At the Death uses the decisive goal against the opponent's final score in minutes 45–50 of the established 50-minute game clock. Own-goal winners are excluded from that attacking challenge.

Shootout rewards use the existing early-termination and sudden-death rules. Kick order must alternate correctly, and no kick after a decided shootout is accepted. Saves require the Save outcome; a Wide or Woodwork miss is not a goalkeeper save. Pressure Makes Diamonds uses the real rule engine to ask whether missing that particular kick would immediately have lost the shootout. Only the official standalone shootout mode qualifies in this pass.

## Remaining work

The following approved challenges are preserved but cannot unlock yet. They need authoritative tracking across both teams and all relevant gameplay paths, rather than heuristics:

- Energizer Bunny, Swiss Army Knife, Safe in Her Hands: full-match appearances and position/keeper history, including substitutions and dismissals.
- Left Wing Supremacy, The Complete Footballer, The Maestro, Left Side Story, Captain's Orders, Everyone Gets a Turn: reliable assist attribution on both sides, plus save-aware season aggregation for Captain's Orders.
- Speed Demon, From the Back, No Room to Breathe: continuous possession origin, turnovers, passes and active-time sequences.
- The Engine Room: completed perfect-pass events, not just timing inputs.
- Derby Destroyer: header attribution through all Classic aerial paths; Air Balls already has authoritative finish types.
- The Beautiful Game: authoritative open-play versus set-piece origin through shots, rebounds and loose balls.
- Bank Shot: a court-wall rebound linked to the eventual goal. The user allows a teammate to finish the rebound; continuous possession/rebound attribution is still required.
Tactical Genius is now live: a real formation change followed by conceding within 60 seconds of active gameplay. Pauses, menus, replays and halftime do not consume this window.

Mastery therefore appears in the catalog with its full requirement checklist, but Classic, Street, Survival, Air Balls, Penalty Shootout and Beat the Clock mastery may remain blocked on staged prerequisites. None of these gaps silently reduce the final requirement set.

## Validation

The original 21 integrity tests and 17 expansion tests cover catalog/ID integrity, renamed titles, duplicate merging, personal tackle/foul attribution, saves and reset behavior, decisive goals, Street roster completion, outdoor stadium collection, cumulative ice distance, doubled-goal counting, five-goal target restrictions, Survival clean sheets, airborne finish distinctions, early shootout termination, must-score sudden death, frozen mastery dependencies, cascading mastery, and excluded gameplay contexts.

Commands: `node --experimental-transform-types --test tbfc-arcade/tests/achievements.test.mjs tbfc-arcade/tests/challenge-expansion.test.mjs` and `npm run build`.

## Expansion catalog

| ID | Challenge | Review status | Rollout |
| --- | --- | --- | --- |
| EXP-002 | Runway Closed | Approved | Active |
| EXP-003 | Bee in Your Bonnet | Approved | Active |
| EXP-JAN-MOONEY | Jan F***ing Mooney | Approved | Active |
| EXP-ENERGIZER-BUNNY | Energizer Bunny | Approved | Deferred |
| EXP-004 | Left Wing Supremacy | Approved | Deferred |
| EXP-ROCKET-MAN | Rocket Man | Approved | Active |
| EXP-005 | Speed Demon | Approved | Deferred |
| EXP-007 | The Engine Room | Approved | Deferred |
| EXP-008 | Swiss Army Knife | Approved | Deferred |
| EXP-010 | The Complete Footballer | Approved | Deferred |
| EXP-011 | Not Today | Approved | Active |
| EXP-014 | Derby Destroyer | Approved | Deferred |
| EXP-015 | At the Death | Approved | Active |
| EXP-016 | The Maestro | Approved | Deferred |
| EXP-017 | Safe in Her Hands | Approved | Deferred |
| EXP-018 | Super Saver | Approved | Active |
| EXP-027 | Left Side Story | Approved | Deferred |
| EXP-028 | From the Back | Approved | Deferred |
| EXP-029 | Defensive Union | Approved | Active |
| EXP-030 | Captain's Orders | Approved | Deferred |
| EXP-032 | Everyone Gets a Turn | Approved | Deferred |
| EXP-033 | No Main Character | Approved | Active |
| EXP-035 | The Beautiful Game | Approved | Deferred |
| EXP-038 | Absolute Cinema | Approved | Active |
| EXP-039 | Clinical | Review | Inactive |
| EXP-040 | Football Purist | Cut | Inactive |
| EXP-041 | Street Cred | Review | Inactive |
| EXP-042 | Neighborhood Watch | Approved | Active |
| EXP-043 | Three's a Crowd | Approved | Active |
| EXP-044 | High Five | Approved | Active |
| EXP-045 | Bank Shot | Approved | Deferred |
| EXP-046 | No Room to Breathe | Approved | Deferred |
| EXP-048 | Ice Ice Baby | Approved | Active |
| EXP-049 | Frozen Assets | Approved | Active |
| EXP-050 | Dancing on Ice | Review | Inactive |
| EXP-052 | Winter Wonderland | Approved | Active |
| EXP-053 | Olympic Figure Skater | Approved | Active |
| EXP-054 | Feel the Heat | Approved | Active |
| EXP-055 | Climate Change | Approved | Active |
| EXP-057 | Long Distance Relationship | Approved | Active |
| EXP-058 | From Another Postcode | Review | Inactive |
| EXP-059 | Six Shooter | Approved | Active |
| EXP-060 | The Arsenal Problem | Review | Inactive |
| EXP-061 | Intercontinental | Approved | Active |
| EXP-067 | Sudden Death | Approved | Active |
| EXP-070 | Unfinished Business | Approved | Active |
| EXP-071 | One Man Army | Approved | Active |
| EXP-072 | Welcome to Hell | Approved | Active |
| EXP-075 | Fireproof | Approved | Active |
| EXP-077 | Everything Is Fine | Approved | Active |
| EXP-079 | Natural Selection | Approved | Active |
| EXP-083 | The Skeleton Crew | Approved | Active |
| EXP-086 | Extinction Event | Approved | Active |
| EXP-088 | First Class | Approved | Active |
| EXP-089 | Head Office | Approved | Merged into ACH-073 |
| EXP-090 | Volleywood | Approved | Active |
| EXP-091 | Flying Circus | Approved | Active |
| EXP-094 | Special Delivery | Approved | Active |
| EXP-096 | Flight Instructor | Approved | Active |
| EXP-097 | Spot On | Approved | Active |
| EXP-099 | Mind Games | Approved | Active |
| EXP-101 | Redemption Arc | Approved | Active |
| EXP-104 | Not Even Close | Approved | Active |
| EXP-105 | Pressure Makes Diamonds | Approved | Active |
| EXP-106 | The Specialist | Approved | Active |
| EXP-107 | Time Traveller | Approved | Deferred |
| EXP-111 | Efficiency Expert | Approved | Active |
| EXP-115 | The 90-Second Club | Approved | Deferred |
| EXP-116 | Football Traditionalist | Approved | Active |
| EXP-117 | King of the Streets | Approved | Active |
| EXP-118 | Ice King | Approved | Active |
| EXP-119 | Artillery Commander | Approved | Active |
| EXP-120 | High Five Hero | Approved | Active |
| EXP-121 | Inferno Incarnate | Approved | Active |
| EXP-122 | Survival Instinct | Approved | Active |
| EXP-123 | Master of the Skies | Approved | Active |
| EXP-124 | Ice in the Veins | Approved | Active |
| EXP-125 | Master of Time | Approved | Active |
| EXP-126 | Arcade Royalty | Approved | Active |
| EXP-136 | Task Failed Successfully | Approved | Active |
| EXP-141 | Tactical Genius | Approved | Active |
