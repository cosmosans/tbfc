# Team Development and Captain XP

Implemented December 6, 2026. Initial balancing values, ready for playtesting.

## Shared Player Career rules

Captain Career calls the existing `startingAttributes`, `developmentContributions`,
`awardDevelopment`, and `careerRating` rules. It does not maintain a second set of
notch thresholds. Player Career's human-only qualification remains unchanged.
Captain Career maintains independent qualifying evidence for every on-field
Burner, including AI teammates and substitutes. The shared engine's legacy
`human*` field names mean qualifying player evidence in this adapter.

Each player's stock attributes are uniformly scaled by
`min(1, max(0.8, 70 / weakestStockAttribute))`, rounded, and capped at 99.
This preserves relative strengths and protects the weakest attribute from being
scaled below 70 when the stock profile permits it. There is no XP spending.

All six attributes use eight notches per rating point. A match awards zero, one,
or two notches per attribute; overflow carries into the next point. At rating
99, no further notches or growth XP are awarded for that attribute.

| Attribute | Contribution | Per-match contribution cap | Normal contribution |
| --- | --- | ---: | ---: |
| Passing | Meaningful passes ×1.2, perfect passes ×1, through balls ×1, chances created ×3 | 24 | 12 |
| Pace | Purposeful, normalized sprint seconds ×0.08 | 18 | 3.2 |
| Tackling | Successful tackles ×3 | 24 | 9 |
| Finishing | Goals ×4 plus shots on target ×2 | 24 | 4 |
| Dribbling | Resisted tackles ×3 | 18 | 3 |
| Stamina | Active football minutes ×0.3 | 15 | 9 |

Passing contribution is multiplied by completion rate; Finishing by on-target
rate. Passing, Tackling, Finishing, and Dribbling action totals are normalized
by `3.5 / max(2, halfMinutes)`. Sprint time is normalized during collection;
active minutes use the football clock. Division multipliers are 1.0, 1.1, and
1.2 for Beginner's League, Liga 404, and Terminus Premier. Caps apply after
bonuses, efficiency, and division weighting.

Quality = capped contribution / normal contribution / rating difficulty.
Rating difficulty = `1 + 0.25 × max(0, (rating - 85) / 14)`.
Quality below 0.65 earns zero notches; 0.65 through below 1.25 earns one;
1.25 or higher earns two. Above 85, increasing ratings gradually make growth
harder, reaching a 25% difficulty increase at 99.

## Qualification and anti-farming

- Passes must travel at least four field units to earn meaningful-pass credit.
  Each pair shares a five-completion limit, with weights 1, 1/2, 1/3, 1/4, 1/5.
  Short or repeated passes still affect pass completion rate.
- A chance requires an on-target shot from the recipient within 120 football
  seconds, with the delivery relationship still intact. The passer gets chance
  credit; the shooter gets their own shot and goal credit.
- Resisting a tackle has a separate 60-football-second cooldown per player.
- Movement must be purposeful: carrying/supporting toward goal, approaching a
  nearby loose ball, or qualifying defensive recovery. Teleport/restart placement
  distances are excluded. Sprint time is measured once per actor per frame.
- The existing recovery sprint → regain → pass combinations are reused per
  player: 1.5–8 qualifying sprint seconds, 60-second window, 120-second cooldown,
  and 50% extra qualifying contribution. Losing possession breaks secured-pass
  eligibility; stoppages clear the sequence.
- Bench players receive no on-field minutes or attribute growth. Substitutes
  begin collecting their own evidence when they enter. Keepers appear in the
  roster but there is no new save-based goalkeeper development rule in this pass.
- Every player/fixture is processed once. Captain rewards are separately
  deduplicated per season and round. Viewing or replaying animations never awards
  growth or XP again.

## Captain XP

| Source | XP |
| --- | ---: |
| Win | 20 |
| Draw | 8 |
| Loss | 0 result XP |
| Every TBFC goal | 2 |
| Every notch earned across the squad | 1 |
| Every completed attribute-point upgrade | 4 additional |
| Each distinct player earning at least one notch that match | 3 additional |

The captain is one member of the squad. Their goals contribute to team goals;
their notches/upgrades contribute to team growth, with no extra protagonist-only
appearance, completion, or personal-goal XP. A player earning notches in several
attributes receives the breadth bonus once that match. Different players each
receive it. A loss can still reward goals and development.

Example: a 2–1 win, Meghan earns two Finishing notches and crosses a rating-point
threshold: 20 win + 4 goals + 2 notches + 4 upgrade + 3 player improved = **33 XP**.
If Jan also earns one Tackling notch, add 1 notch + 3 another player = **37 XP**.

There is no Captain XP division multiplier in this pass; the shared attribute
engine's division weighting can indirectly affect growth rewards. Shootout
results determine win/draw rewards, but shootout kicks do not add team-goal XP.
Captain level/title advances every 100 XP and displayed titles cap at level 20.
XP never directly raises football attributes.

## Simulation and existing saves

This version credits actions from live matches, whether teammates are AI-driven
or human-controlled. Fully simulated matches award result and goal XP, but no
attribute notches or development-based XP. Simulating a remainder retains and
credits only evidence from the played portion; simulated goals still count for
the team-goal XP line. Simulation-generated development remains a design question
for review, not an implemented action generator.

Existing Captain saves initialize squad starting attributes on load. Past results
and XP remain intact, but old matches are not assigned invented action evidence
or retroactive growth. History begins with the next recorded match. Growth and
notch progress survive season changes; season statistics and result graphs show
the current season, while player growth histories span seasons.

## Inspection

Team Development provides roster cards with all six ratings and notch bars,
animated selectable attribute-average graphs, goals/results graphs, and player
history modals. Attribute graphs include fractional notch progress (`rating +
notches / 8`) so progress is visible before an upgrade; the actual gameplay
rating stays an integer. Player modals reuse the existing notch impact animation
and show each fixture's before/after rating, notches, remaining progress, and
quality grade. Captain XP component totals appear in the match recap and tab.
