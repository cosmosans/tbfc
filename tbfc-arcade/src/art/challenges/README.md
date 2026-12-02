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

The location badges use compact isometric stadium slices with unique silhouettes, transparent exteriors, and orange accents. Little League is the approved reference for this family. See `batch-04-prompts.md` for final prompts; earlier shield and wide compositions were not adopted.

The badge artwork contains no caption text. Challenge titles and descriptions remain live UI text. Dark shield interiors remain opaque. The cards and alert renderer share the mapping in `achievements/badges.ts`; Debug → Challenge Unlock Preview shows the available badge cards with individual preview buttons, newest batch first. Preview progress is illustrative zero-state and is never saved.

## Edit prompt

Used separately for each named badge:

> Edit this approved [badge name] pixel-art badge for use as an in-game UI icon. Preserve the exact badge design, colors, shape, dark opaque inner face, orange frame, central artwork, pixel detailing, and all decorative elements including any crown and wreath. Remove ALL caption text beneath the badge. Remove only the exterior charcoal background and any exterior shadow or glow, replacing the exterior with genuine alpha transparency. Keep the dark interior of the shield solid and fully opaque. Keep the number 3 inside Mexican Hat Trick as artwork, if present. No new text or design changes. Center the complete isolated badge on a square transparent canvas with about 5% clear padding, scaling uniformly so it occupies most of the canvas, with no cropped tips or ornaments. Crisp clean pixel edges, no checkerboard baked into pixels.

Taste the Turf received this final cleanup prompt:

> Fix only the small irregular dark/transparent smudge in the upper-left dark face of this badge, to the left of the cream star, filling it with the same smooth solid opaque charcoal as the surrounding shield interior. Keep the entire shield interior fully opaque. Preserve exactly all other artwork, shapes, colors, layout, pixel edges, and current framing. Keep exterior true transparent alpha. No text, no other changes.

## Default frame direction

Use the consistent orange shield frame for future badges unless the user explicitly requests an exception: flat top, clipped upper corners with cream highlights, straight sides, pointed base, thick orange rim, dark opaque interior, and transparent exterior. Who's Available Tonight is the approved reference. Do not add metal brackets or themed frame silhouettes by default. Existing approved special frames remain unchanged.
