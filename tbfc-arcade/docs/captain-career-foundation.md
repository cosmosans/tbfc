# Captain Career foundation

Source: revised consolidated CaptainCareer.txt. Phase 1 plus the first playable Lineup Lab pass, built on the existing match lineup editor.

## Decisions confirmed during implementation

- Any playable **outfield** Burner can captain. Goalkeeper protagonists are excluded in v1; Sean remains a teammate and can play in goal.
- Captain identity belongs to the save, using the stable `tbfc:<shirt number>` identity already used by Player Career. It does not change real-world captaincy or Player Career's Steven match brief.
- Reuse existing celebration sprites, menu sounds, pixel effects, XP flame and level-up animations.
- Squad development must reuse Player Career's attribute notches, thresholds, pacing, slowdown and 99 cap. Each teammate has an independent development record. Do not introduce faster captain-specific attribute progression.
- Captain levels measure collective leadership: team wins/goals, cumulative squad attribute growth and the breadth of players improved. The captain's own performance is only one contributor. No leadership XP for opening messages, sleeping, or other routine administration.

## Architecture audit and save strategy

`careerSeason.ts` already owns seeded fixtures, dated availability events, results, weekly sheets, league movement and match simulation. `careerStore.ts` owns three versioned local slots with revision checks. `careerHub.ts` owns screen navigation and match launch; `careerDevelopment.ts` and `careerPerformance.ts` currently evaluate one Player Career protagonist. `main.ts` already supports player-locked control and bench spectating through the shared career ticket.

Captain Career uses an explicit `careerType: 'captain'` plus a versioned `captain` record. `captain.playerId` is authoritative; the existing `player` name is resolved as a compatibility adapter for shared match code. A captain is never an AI attendance respondent and remains available, but lineup generation does not force the captain into the starting VII.

Existing `team` saves remain loadable as **Legacy Manager Career**, without conversion, deletion or overwrite. New careers expose Player/Captain paths. Existing Player saves retain their progression and captain brief behavior.

## Implemented

- CAREER entry, save type labels, two large path tiles using existing Burner art.
- Combined character choice, biography and career settings, with keepers excluded from both protagonist rosters. Choose Your Path uses the shared controller cursor.
- Persisted election introduction and welcoming team messages without self-messages.
- Captain-specific overview, identity portrait, dated weekly calendar, availability list, daily notices, squad season stats, shared chat and league tables.
- Go to Sleep confirmation with unread messages; exactly one day advances and autosaves. Calendar jumps and Advance Week are disabled for captains. Matchday must be resolved first.
- Shared match lineup and simulate / play as captain / play as team handoff. Return to Friday and next-season progression preserve captain state.
- Independent Captain XP for team results/goals, persisted once per fixture. Initial tuning: win 20, draw 8, team goal 2. Equal rewards across live and simulated modes; no personal scoring bonus. Twenty proposed captain titles use 100 XP steps for this foundation.
- Existing XP flame and level-up presentation reused for leadership XP.

## Deliberately not implemented in this milestone

Inbox and commitments, squad attribute development/history, interactive or delegated training, enthusiasm/recognition, and the full management difficulty configuration remain subsequent phases from the brief. The current Squad tab reports recorded season statistics; it does not claim to simulate whole-squad attribute progression.

The later development integration must provide verified per-player evidence to the same notch engine, including AI teammates and simulated matches. Player Career's current evidence is human-control-specific, so copying the captain's evidence to every teammate would be incorrect. Attribute growth must feed both actual gameplay ratings and the simulation. Leadership growth awards must be derived from persisted, deduplicated attribute changes, counting both total growth and distinct players improved. Do not infer or award those benefits from training selections or dialogue alone.

## Validation

- New tests cover every outfield captain, keeper rejection, stable identities, protected attendance, no self-welcome messages, exact daily increments, preservation of weekly sheets/events, independent saves, legacy save retention, concurrency rejection, once-only leadership rewards, and two simulated seasons.
- Browser check: new Pam career in slot 3; election; daily availability; all three match choices; existing lineup handoff; simulated 3–2 win; +26 Captain XP; return to Friday.
- Viewport checked at 1280×720 and the narrow native browser viewport. Controller legends remain within the viewport. Physical controller input was not hardware-tested.
- Targeted TypeScript check and Vite production bundle pass.
- Broad career test run: 40 pass, one pre-existing failure in `career-highlights.test.mjs` (expects a numeric shooting-accuracy phrase; the bank returns generic advice). Reproduced against HEAD in a temporary baseline copy.
- Language audit passes. No changelog entry added.


## Lineup Lab first playable pass

- Lineup Lab is a dedicated Captain Career hub tab, filling the content area beneath the persistent header and navigation. Only confirmed Yes respondents appear; pending, maybe, late, and unavailable players are absent from this screen (remain visible in the hub/chat).
- Start with an empty pitch, choose a formation, assign confirmed players to starting or bench slots, swap/move players, and leave starting positions empty.
- Automatically save each formation or assignment change as an incomplete provisional plan independently of the weekly match sheet. Plans belong to one season/round, survive reloads, filter withdrawn players, and never reveal future responses or silently fill newly confirmed players.
- Saved plans carry into final match lineup review. Kickoff/simulation requires all seven starting positions and the existing women-on-field rule. Matchday retains its existing eligible squad, including late arrivals.
- Reuse formation movement, placement sounds, and chemistry visuals. Empty slots produce no chemistry links. The pitch fills the available hub height above the bench and enlarged centered legend. LB/RB changes hub tabs, LT/RT changes formations (Q/E on keyboard); empty and occupied position markers animate. The shared hub cursor remains active.
- Verified with a one-confirmed-player Friday: selected Pam, saved 1/7, reopened with Pam retained. Pure tests cover persistence, duplicate filtering, hidden responses, withdrawals, fixture rollover, and empty chemistry.


## Burner-first placement

- Confirmed, unassigned Burners appear as square headshot cards in the right-hand grid.
- Select a card or an occupied field/bench position to pick up its Burner. A headshot card follows the mouse/shared stick cursor; select a destination to drop with a pixel burst and impact animation.
- Field/bench-to-occupied drops swap both players. Pool-to-occupied drops return the displaced player to the available grid. Return to available players removes a placed Burner; Back cancels a pickup without altering the saved plan.
- Only completed placements/removals and formation changes autosave. Tab switches discard an uncommitted pickup and clean up its cursor overlay/listeners.
- Browser-verified pool pickup, placement, tab-switch persistence, and cancellation. Unit tests cover field/bench swaps, pool displacement, empty-slot moves, and returns. Physical gamepad testing remains outstanding.

- Forgiving pointer targeting: over the pitch/bench, nearest occupied slot highlights for pickup; while carrying, nearest slot highlights for placement. A accepts that highlighted target even between buttons. Sidebar and navigation remain independent.
- Field/bench buckets stay square; placed and carried players use transparent full-body sprites. Available-player grid retains square headshots.
