# Player Career development handoff — December 3, 2026

## Implemented

The shop is replaced by automatic performance-based development. XP buys nothing: it only advances levels and honorary Career Titles. One finalized fixture has one persistent reward package, which can improve several attributes together. Reopening a report does not award it again.

### Final progression rules

- Six attributes: Passing, Pace, Tackling, Finishing, Dribbling, Stamina; maximum 99.
- Each attribute independently earns 0 Notches for a poor/insufficient contribution, 1 for good, or 2 for great. Great is grade 3/3, not three Notches.
- Eight Notches increase an attribute by one; excess Notches carry forward. Eight great fixtures yield +2, unless the attribute reaches 99.
- Quality thresholds are provisional: contribution divided by the attribute's normal contribution target; good begins at 0.65, great at 1.25. Above 85 the quality requirement gradually increases, up to a 1.25 difficulty factor at 99. The eight-Notch denominator never changes.
- Division multipliers of 1, 1.1, and 1.2 affect contribution quality before grading; they do not create fractional Notches. XP multipliers are independently configured.
- New player careers start in BEGINNER’S LEAGUE. Existing division progression retains TERMINUS PREMIER as the ceiling. Manager careers retain their setup choices.
- Starting attributes use one proportional multiplier, targeting 80% of stock while protecting the weakest rating at 70 where possible. Existing weaker ratings are not artificially raised. Stock, starting, and current values are separate.
- Development applies only to the chosen career footballer in that save. AI-controlled and fully simulated actions do not earn attribute development. Team mode credits actions performed while the human controls that footballer.

### Gameplay and roster

The former Shooting label becomes Finishing; separate Keeping is replaced by Tackling for saves. Dribbling is introduced for tackle resistance. Shared curves cover ability scaling, sprinting, perfect-pass timing and tackle contests:

- Ability factor: `0.75 + rating / 320` (bounded rating 0–99); callers apply temporary modifiers afterwards.
- Sprint bonus: `1 + rating / 80`; ordinary running remains unchanged.
- Perfect-pass timing window: `1100 + rating * 5` milliseconds.
- Tackle probability: `clamp(0.78 + (Tackling - Dribbling) * 0.006, 0.25, 0.96)` after existing geometric checks.
- Passing controls pass ability; Finishing controls shooting ability; Tackling controls saves; Stamina remains connected to the stamina system. Primary human, secondary couch control, and AI sprint paths use the shared curve.

There are profiles for 187 opponents across 17 clubs and 15 actual Turf Burners, 202 actual footballers total across 18 clubs. The historical Turf Burners rating table also contains two unused shirt entries; these are included in the conversion report rather than counted as active players. Twelve opponent clubs previously lacked detailed attribute profiles and received deterministic role/team-strength-based starting profiles. Five authored opponent club tables were converted. Dribbling conversions use 45% old Passing, 35% Pace, and 20% Shooting. Goalkeeper Tackling preserves keeper capability rather than blindly adopting weak outfield tackling; Sean has Tackling 92.

Existing team-star difficulty values were retained. These are usable starting numbers, not a completed balance review.

### Side Select in Play as Burner

Side Select remains viewable for Arcade/Classic control changes. Team assignment and switching to AI/spectator control are locked until the career player has actually been substituted off. Starting on the bench does not unlock assignments; returning to the field locks them again. Locked selection preserves existing seats even if a controller disconnects in the menu.

### Reports and recognition

The Player Development tab contains the full-body South idle player, honorary title/level/XP, six current attributes, lifetime numeric gains, and eight-segment progress bars. The redundant upper attribute bar and the textual “0/8 Notches toward …” label were removed at your request. Earned Notches remain stated after a match. The recap includes next-point progress even when no whole point is gained. Current growth animations are functional, with further polish deferred by agreement.

XP uses 100 per level: completion 10 only when reaching full time without simulating any remainder (watching after a substitution counts), appearance 10, each goal 5, win 5, with the separate division multiplier. Titles: Rookie (1), Rising Talent (5), First Team Regular (10), Established Player (15), Fan Favourite (20), First Team Hero (25), Veteran (30), Club Icon (40), Burner Legend (50), Hall of Famer (75), Immortal (100).

The individual report stores fixture context, available player statistics, position-aware rating, selected feedback, filtered individual events, development calculation details, and before/after changes. The individual timeline is separate from the full match timeline. It includes the player's goals, assists, yellow cards and own goals, with related scorer/assister names where available; it excludes teammates' unrelated events and substitutions.

Ratings use half-star increments, a neutral 2.5 baseline, confidence scaling for short appearances and role weights. Category order is attack, passing, defending, work rate, discipline: defenders 10/15/40/15/20%; midfielders 15/35/20/15/15%; attackers 40/25/10/10/15%. A rating of 4½ stars or above confers the Player of the Match label. No appearance is N/A. Simulated remainder goals do not inflate the played-portion rating. A lone goal is explicitly acknowledged in feedback.

### Instrumentation and safeguards

Collected evidence includes passes attempted/completed, meaningful passes, perfect passes, through balls, on-target chances, shots/on target, goals, tackles, resistance, fouls, minutes by role, human-controlled minutes, distance, purposeful activity and sprinting. Distance includes active movement and sliding; restart/cutscene movement and implausible teleport jumps are excluded. The Olympic Figure Skater challenge's neutral-stick ice criteria were not changed.

Chances require a pass followed by a receiver's saved shot or goal; misses and blocks do not count. Pass development requires useful distance (minimum 4 m), limits repeated player pairs with diminishing credit, and limits credit per fixture. Resistance has a cooldown. Action-volume contributions normalize match length. Simulation does not fabricate unavailable detailed statistics; those display N/A.

Feedback selection is deterministic per fixture, avoids recently used exact phrases, and saves the chosen text. The supplied phrase bank contains 43 profiles after omitting red cards; two extra goal/assist acknowledgement profiles were added. Not all profiles are enabled: see below.

### Developer export

With Developer Mode enabled in Settings, open Player Development and select **Export Career Audit**. The JSON contains current and archived season reports, per-fixture evidence, rating calculations, development breakdowns, tuning snapshots, XP and attribute changes. It excludes team chat and unrelated browser data.

Developer event tracing must be on during play to capture detailed action decisions. It records at most 1,000 trace events per fixture and records a dropped-event count; aggregate counters continue accumulating. This is not an every-frame position recording. Existing fixtures cannot acquire missing trace events retroactively.

## Validation completed

- 105 focused automated checks passed: development, career completion/events, player controls, keeper distribution, shooting, passing, challenge behavior and achievements.
- Arcade TypeScript checks passed, including the main game and career hub.
- Production build passed (existing bundle-size warnings remain).
- Browser checks covered fresh career selection, biography presentation, a simulated report, unavailable statistics, corrected opponent club naming, the development tab, and a real audit JSON download. A test career was created in slot 2; the existing slot 1 career was left alone.
- A deterministic synthetic 24-fixture exercise was regenerated for José, Meghan, Jeremy, Chris and Jan in all three divisions. It uses the actual progression engine; it is not live gameplay, a subjective grind evaluation or XP validation.
- Later layout/Notch changes were checked through compilation and progression tests, not a full live replay of all animations.

## What to test next

1. Start a fresh José career. Play eight matches and export after each few fixtures, noting whether progress feels earned, too slow or too generous. Repeat with a defender or lower-rated player.
2. Compare good and great games in one skill: a passing game should produce 1 or 2 Passing Notches, not force all six attributes to grow. Confirm eight good games produce +1 and eight great games +2, barring the cap.
3. Test a poor or idle game, repeated short safe passes, aimless sprinting and repeated resisted tackles. These should not be easy routes to growth.
4. Play as Burner from the bench, request a substitution, play, request off, then watch or simulate. Check minutes, goals, filtered events, earned Notches and the once-only reward after reopening the save.
5. Play as Team and switch frequently. The career player should earn development only for their human-controlled contributions, while available match statistics can include their AI-played portion.
6. Pass to a receiver who scores, has a shot saved, misses and has a shot blocked. Only the first two should create a chance. Repeat with a delayed shot and a turnover.
7. Test ice sliding distance, two-minute and five-minute halves, halftime, restarts, goalkeeper distribution, different control schemes and secondary couch control.
8. Check a defender's strong no-goal game, a quiet substitute appearance, a solitary goal and full/partial simulation. Feedback should fit the evidence; N/A should not become misleading zeroes.
9. Earn a point across the eight-Notch boundary, reopen the report, reload, and move to another season. Check carryover, lifetime totals, archived audit records, and no duplicate XP/growth.
10. Compare Kick Off, Manager Career, practice/tutorials and representative Challenges against familiar behavior, especially goalkeepers, pass timing, tackling and sprint/stamina balance.

Please send the audit JSON together with your subjective notes: how many matches felt unproductive, whether the feedback felt fair, and which actions seemed under- or over-rewarded.

## Brief items not implemented, partial, or deliberately replaced

| Brief area | Status and reason / next requirement |
|---|---|
| Legacy purchase/save migration (§56–59) | Deliberately omitted. You instructed that there are no existing saves to protect and everything related to purchases should go. No conversion of bought Keeping into Tackling. Use fresh saves for this pass. |
| Continuous/exponential growth curve (§45–46) | Replaced by the agreed 0/1/2 Notches and fixed eight-Notch threshold. Earlier 8–12-fixture fractional pacing is removed. |
| Original upper baseline/growth bar (§52) | Removed per your latest visual direction. Numeric lifetime gains remain; the segmented next-point bar is the sole progress bar beneath each attribute. |
| Additional animation polish (§53–54) | Deferred by your explicit request. Current once-only growth and XP animations and reduced-motion behavior are retained. No claim of final animation polish. |
| Separate Player of the Match award gate (§35) | Replaced by your clarification: 4½ stars or above means Player of the Match. No separate award prerequisite. |
| Red-card reporting and feedback | Omitted per your instruction. Existing unrelated match engine behavior was not rewritten. |
| Broad chance-created definition | Narrowed per your clarification to saved shots/goals, not misses/blocked shots. |
| Fully hand-balanced roster (§13–15,20,81) | Not complete. Existing profiles were converted and previously unrated clubs received role/strength-based profiles. Human review of player identity, secondary goalkeeper compromises, team difficulty and multi-season balance still needs playtest data. Review JSONs are supplied. |
| Final biography copy (§22) | Six supplied biographies adapted; eight remaining eligible players use provisional role-based copy requiring your review. |
| Individual overall rating and growth (§55) | Not added. The game uses existing team stars rather than an established individual-overall model. Requires an agreed weighting/display policy; six attributes and lifetime deltas are available. |
| Full generic feedback metadata architecture (§39) | Partial. Central priority rules, stable profile names, deterministic choices, phrase banks and persistence exist; there is no general declarative required-stat/severity/eligibility schema for arbitrary future profiles. |
| Inconsistent pass timing feedback | Dormant: need reliable distributions of attempted timing errors, not just successful perfect-pass counts. |
| Limited creativity feedback | Dormant: need trustworthy opportunity/context measures to distinguish uncreative play from lack of opportunities. |
| Possession losses feedback | Dormant: need complete attributed loss events across tackles, loose balls and interceptions. |
| Vulnerability to tackles feedback | Dormant: need a complete tackle exposure/loss denominator and possession context. |
| Limited defensive contribution feedback | Dormant: need defensive opportunity counts/role context to avoid criticizing players who had no defensive work available. |
| Limited involvement feedback | Dormant: need reliable involvement/opportunity measures beyond raw minutes. |
| Low work rate feedback | Dormant: distance alone is insufficient to judge positioning and tactical necessity. |
| Stamina management feedback | Dormant: need exhaustion/availability and sprint-decision context. |
| Ineffective long-range shooting feedback | Dormant: need verified shot range and opportunity quality data. |
| Sophisticated anti-farming (§47) | Partial. Distance, repeat-pair limits, cooldowns, contribution caps and human ownership checks exist. Purposeful movement uses directional/proximity heuristics, not tactical intent analysis. There is no full pressure/take-on classifier or possession-unique resistance accounting. |
| Exhaustive pass/shot instrumentation (§31–32,69) | Normal targeted pass and shot flows are instrumented. Untargeted/loose-ball edge cases and every ownership handoff still need live coverage; no claim that all possible control/possession paths are proven. |
| All game events converted to stable roster IDs | Partial. Career fixture packages and roster profiles have stable identities, but existing match event structures still use display names. A complete event-schema migration was not performed. |
| Explicit watched-portion report label | Not added separately. Burner/Team/simulation and partial simulation are displayed; a dedicated watched interval requires integration with the ongoing spectator work. |
| Full simulated individual statistics | Not invented. Known events/results are retained; unavailable passing, tackling, distance and other detail remain N/A. Human development is zero for fully simulated play. |
| Historical report browser (§61) | Reports and tuning snapshots persist and export across seasons, but the UI shows the latest report rather than a browseable historical match library. |
| Comprehensive career aggregate statistics UI | Not added beyond the existing season statistics and latest individual report. Historical raw reports and export are available for later aggregation. |
| Unlimited raw audit logs | Intentionally bounded at 1,000 events per fixture to avoid excessive save growth; export includes dropped count and complete aggregate counters. No frame-by-frame movement file. |
| Exhaustive universal attribute acceptance (§12,74–81) | Shared consumers and selected regressions were updated/tested, but not every combination of BURN, chemistry, temporary/custom modifiers, practice/tutorials, Challenges and controller configurations has been live-playtested. Existing team stars and unrelated simulation/Challenge policies were preserved. |
| Complete live 24-match balance study (§81) | Not performed. Synthetic probes are supplied; your extended playtests and audit exports are the next step. |
| Public change log | Added to December 3, 2026 after your approval, covering performance development, Notches, cosmetic XP/titles and individual reports. |

## Supporting files

- `career-starting-preview.md`: eligible roster starting snapshots, safeguard cases, provisional biography copy. All 14 eligible players currently hit the 70 safeguard.
- `attribute-reseed-review.json`: 72 legacy table entries, old/new values including unused shirts.
- `opponent-attribute-review.json`: 187 opponent profiles, roles, stable identities and review rationale.
- `career-development-preview.json`: regenerated synthetic season results using Notches.
- `../../scripts/career-development-preview.mjs`: repeatable synthetic exercise.

Core implementation: `careerDevelopment.ts`, `careerPerformance.ts`, `careerFeedback.ts`, `careerFeedbackBank.ts`, `careerAudit.ts`, `careerBiographies.ts`, `attributeRules.ts`, `opponentAttributes.ts`, plus changes in the career hub/season, roster tables, lineup, squad creation and main match telemetry/ability consumers. Concurrent camera/spectator changes belong to the separate camera task and are not claimed as part of this delivery.
