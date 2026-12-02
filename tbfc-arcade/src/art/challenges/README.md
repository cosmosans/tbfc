# Challenge badge concepts

Transparent PNG badges, generated and edited with the built-in image generator from the approved badge mockups:

- `fortress.png`: ACH-089
- `road-warriors.png`: ACH-090
- `whos-available-tonight.png`: ACH-091
- `club-historian.png`: ACH-092
- `weather-enjoyer.png`: ACH-107
- `night-shift.png`: ACH-108
- `the-long-haul.png`: ACH-082
- `moving-on-up.png`: ACH-083
- `started-from-the-bottom.png`: ACH-084
- `champions.png`: ACH-085
- `small-sided-big-heart.png`: ACH-079
- `matchday-one.png`: ACH-081
- `wrong-way-mate.png`: ACH-095
- `woodwork-enthusiast.png`: ACH-096
- `that-was-fun.png`: ACH-103
- `participation-trophy.png`: ACH-104
- `last-man-standing.png`: ACH-074
- `less-is-more.png`: ACH-075
- `from-downtown.png`: ACH-076
- `no-trespassing.png`: ACH-077
- `five-alive.png`: ACH-078
- `thats-a-liability.png`: ACH-030 — football cracking a parked car windshield
- `i-didnt-hear-no-bell.png`: ACH-062
- `smash-and-grab.png`: ACH-064
- `house-party.png`: ACH-069
- `air-traffic-control.png`: ACH-073
- `physics-is-phun.png`: ACH-050
- `its-not-over.png`: ACH-057
- `istanbul.png`: ACH-058
- `never-say-die.png`: ACH-059
- `giant-killer.png`: ACH-061
- `feeling-hot.png`: ACH-045 — Burn activation meter
- `turf-burner.png`: ACH-046 — first flaming goal
- `fight-fire-with-fire.png`: ACH-048 — opposing fireballs
- `fire-extinguisher.png`: ACH-049 — gloves stopping a Burn shot
- `absolute-inferno.png`: ACH-047 — three flaming footballs
- `atlanta-summer.png`: ACH-040 — rainstorm over a wet pitch
- `high-riser.png`: ACH-041-topdeck — Midtown rooftop garage
- `parkside-player.png`: ACH-041-eastside — Candler Park neighborhood pitch
- `gulch-greatness.png`: ACH-041-gulch — industrial street court
- `marathon-man.png`: ACH-025 — Jeremy running with a full-match endurance stopwatch
- `total-football.png`: ACH-015 — formation with bidirectional arrows
- `the-craftsman.png`: ACH-023 — Daniel curling a goal, based on his game sprites
- `taste-the-turf.png`: ACH-001
- `mexican-hat-trick.png`: ACH-024
- `ice-king.png`: EXP-118
- `off-the-mark.png`: ACH-002
- `goal-machine.png`: ACH-004
- `certified-baller.png`: ACH-005
- `from-the-spot.png`: ACH-006
- `threes-company.png`: ACH-008
- `brick-wall.png`: ACH-012
- `we-are-turf-burners.png`: ACH-013 — unique fiery emblem without a shield frame
- `friday-night-lights.png`: ACH-041-school — Grant Park stadium slice
- `king-of-the-mill.png`: ACH-041-mill — Cabbagetown mill slice
- `station-soccer.png`: ACH-041-westend — West End transit pitch slice
- `little-league.png`: ACH-041-southside — Old 4th Ward park slice

The seven location badges use isometric stadium scenes contained inside matching orange diamond frames with transparent exteriors. Parkside Player sets the diamond frame reference. See `location-diamond-prompts.md` for this revision, which supersedes the earlier unframed slices.

The badge artwork contains no caption text. Challenge titles and descriptions remain live UI text. Dark shield interiors remain opaque. The cards and alert renderer share the mapping in `achievements/badges.ts`; Debug → Challenge Unlock Preview shows the available badge cards with individual preview buttons, newest batch first. Preview progress is illustrative zero-state and is never saved.

## Edit prompt

Used separately for each named badge:

> Edit this approved [badge name] pixel-art badge for use as an in-game UI icon. Preserve the exact badge design, colors, shape, dark opaque inner face, orange frame, central artwork, pixel detailing, and all decorative elements including any crown and wreath. Remove ALL caption text beneath the badge. Remove only the exterior charcoal background and any exterior shadow or glow, replacing the exterior with genuine alpha transparency. Keep the dark interior of the shield solid and fully opaque. Keep the number 3 inside Mexican Hat Trick as artwork, if present. No new text or design changes. Center the complete isolated badge on a square transparent canvas with about 5% clear padding, scaling uniformly so it occupies most of the canvas, with no cropped tips or ornaments. Crisp clean pixel edges, no checkerboard baked into pixels.

Taste the Turf received this final cleanup prompt:

> Fix only the small irregular dark/transparent smudge in the upper-left dark face of this badge, to the left of the cream star, filling it with the same smooth solid opaque charcoal as the surrounding shield interior. Keep the entire shield interior fully opaque. Preserve exactly all other artwork, shapes, colors, layout, pixel edges, and current framing. Keep exterior true transparent alpha. No text, no other changes.

## Default frame direction

Use the consistent orange shield frame for future badges unless the user explicitly requests an exception: flat top, clipped upper corners with cream highlights, straight sides, pointed base, thick orange rim, dark opaque interior, and transparent exterior. Who's Available Tonight is the approved reference. Do not add metal brackets or themed frame silhouettes by default. Existing approved special frames remain unchanged.

## Page one additions

- `finding-your-feet.png`: ACH-003
- `bend-it.png`: ACH-007
- `take-a-bow.png`: ACH-009
- `use-your-head.png`: ACH-010
- `safe-hands.png`: ACH-011

## Teamwork badges

- `friendship-goals.png`: ACH-018
- `super-sub.png`: ACH-019
- `the-usual-suspects.png`: ACH-020
- `squad-rotation.png`: ACH-021
- `club-legend.png`: ACH-022

## Uprights badges

- `extra-point.png`: ACH-027 — referee signaling a successful kick through the uprights. Renamed from Wrong Football; the separate own-half challenge was removed.

## Mastery frame

`artillery-commander.png` (EXP-119) establishes the shared Mastery frame: single thick orange shield rim with sky extending to its inner edge, three gold stars directly over the sky (no inner frame or separate header), symmetrical gold laurels overlapping the lower diagonal borders, contained within the shield width, and the orange flame at the bottom point. Reuse this image as the exact frame reference for subsequent Mastery badges; change only the interior scene. This is an explicitly requested exception to the standard frame.

## Cinema, rooftop and arcade badges

- `absolute-cinema.png`: EXP-038
- `air-mail.png`: ACH-031
- `arcade-royalty.png`: EXP-126

## Batch 19

- `back-to-school.png`: ACH-111
- `arcade-addict.png`: ACH-115
- `at-the-death.png`: EXP-015
- `ball-ball-ball.png`: ACH-101
- `agent-of-chaos.png`: ACH-094

## Scene continuity at the flame — required for future badges

Continue the scene (grass, sky, floor, etc.) through the bottom tip behind the orange flame. Do not copy a broad black/charcoal triangular wedge from older references. Give only the flame itself a tight dark pixel outline for readability. Check this on every generated scene badge before applying it. Use `derby-destroyer.png` as the corrected standard frame reference.

## Sprite-based batch 20

- `derby-destroyer.png`: EXP-014, Pam header sprite reference.
- `defensive-union.png`: EXP-029, Chris, Jeremy and Jan current idle sprite references.

## Batch 21

- `bank-shot.png`: EXP-045
- `climate-change.png`: EXP-055
- `cool-under-pressure.png`: ACH-080
- `dont-mind-me.png`: ACH-051

## Everything Is Fine

- `everything-is-fine.png`: EXP-077, calm dog in burning room meme reference, TBFC kit. Never include speech bubbles in references to this meme. Floor continues behind outlined bottom flame.

## Batch 22

- `express-service.png`: ACH-037
- `extinction-event.png`: EXP-086

## Batch 23

- `dynasty.png`: ACH-086
- `efficiency-expert.png`: EXP-111
- `equal-opportunity.png`: ACH-113

## Batch 24

- `feel-the-heat.png`: EXP-054
- `fireproof.png`: EXP-075
- `flight-instructor.png`: EXP-096
- `flying-circus.png`: EXP-091

## Batch 25 — matching mastery frames

- `traditionalist.png`: EXP-116
- `king-of-the-streets.png`: EXP-117
- `ice-king.png`: EXP-118
- `high-five-hero.png`: EXP-120

## Batch 26 — mastery

- `inferno-incarnate.png`: EXP-121
- `survival-instinct.png`: EXP-122
- `master-of-the-skies.png`: EXP-123
- `ice-in-the-veins.png`: EXP-124
- `master-of-time.png`: EXP-125

Reserve the phoenix motif for Atlanta-themed Resurgens. Inferno Incarnate uses an erupting volcano.

## Batch 27

- `task-failed-successfully.png`: EXP-136
- `tactical-genius.png`: EXP-141

## Batch 28

- `frame-perfect.png`: ACH-056
- `frequent-flyer.png`: ACH-110

## Batch 29

- `not-today.png`: EXP-011
- `rocket-man.png`: EXP-ROCKET-MAN
- `runway-closed.png`: EXP-002
- `jan-mooney.png`: EXP-JAN-MOONEY

Player signature art uses actual animation and headshot references. Avoid extra counters, checks, or shield symbols. Jan wears full-length peach-pink leggings.

## Batch 30

- `heavy-metal.png`: ACH-042
- `liquid-football.png`: ACH-054
- `know-your-enemy.png`: ACH-114
- `well-done.png`: ACH-116
- `the-floor-is-lava.png`: ACH-072

## Batch 31

- `invincible.png`: ACH-068
- `park-the-bus.png`: ACH-063
- `the-great-escape-tunnel.png`: ACH-066
- `the-great-escape-gates.png`: unused alternate

## Batch 32

- `right-on-schedule.png`: ACH-034
- `touch-grass.png`: ACH-039
- `return-ticket.png`: ACH-038

## Batch 33

- `laundry-day.png`: ACH-067, Spencer in green keeper kit with clean sheets.
- `use-your-head.png`: ACH-010, dark charcoal background replacing blue sky and clouds.

## Batch 34

- `super-saver.png`: EXP-018
- `swiss-army-knife.png`: EXP-008
- `the-engine-room.png`: EXP-007
- `the-maestro.png`: EXP-016

## Batch 35

- `safe-in-her-hands.png`: EXP-017
- `speed-demon.png`: EXP-005
- `minnesota-menace.png`: EXP-003
- `box-to-box.png`: EXP-010

## Batch 36

- `from-the-back.png`: EXP-028
- `left-side-story.png`: EXP-027
- `the-other-daniel.png`: EXP-030
- `no-main-character.png`: EXP-033
- `you-get-a-goal.png`: EXP-032

## Batch 37

- `the-jerk.png`: ACH-097
- `thursday-tough-guy.png`: ACH-098
- `tourist.png`: ACH-109
- `personal-space.png`: ACH-102
- `who-brought-the-whiteboard.png`: ACH-099

## Batch 38

- `is-this-thing-on.png`: ACH-105

## Batch 39

- `frozen-assets.png`: EXP-049
- `head-office.png`: EXP-089
- `high-five.png`: EXP-044
- `ice-ice-baby.png`: EXP-048
- `long-distance-relationship.png`: EXP-057
- `mind-games.png`: EXP-099

## Batch 40

- no-room-to-breathe.png: EXP-046
- not-even-close.png: EXP-104
- one-man-army.png: EXP-071
- pressure-makes-diamonds.png: EXP-105

## Batch 41

- intercontinental.png: EXP-061
- neighborhood-watch.png: EXP-042
- olympic-figure-skater.png: EXP-053
- natural-selection.png: EXP-079

## Batch 42 — Penalty Shootout frame B

Square white goalposts with recessed net depth.

- redemption-arc.png: EXP-101
- spot-on.png: EXP-097
- the-specialist.png: EXP-106
