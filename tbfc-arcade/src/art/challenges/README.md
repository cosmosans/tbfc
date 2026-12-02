# Challenge badge concepts

Transparent PNG badges, generated and edited with the built-in image generator from the approved badge mockups:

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

The badge artwork contains no caption text. Challenge titles and descriptions remain live UI text. Dark shield interiors remain opaque. The cards and alert renderer share the mapping in `achievements/badges.ts`; Debug → Challenge Unlock Preview shows the available badge cards with individual preview buttons, newest batch first. Preview progress is illustrative zero-state and is never saved.

## Edit prompt

Used separately for each named badge:

> Edit this approved [badge name] pixel-art badge for use as an in-game UI icon. Preserve the exact badge design, colors, shape, dark opaque inner face, orange frame, central artwork, pixel detailing, and all decorative elements including any crown and wreath. Remove ALL caption text beneath the badge. Remove only the exterior charcoal background and any exterior shadow or glow, replacing the exterior with genuine alpha transparency. Keep the dark interior of the shield solid and fully opaque. Keep the number 3 inside Mexican Hat Trick as artwork, if present. No new text or design changes. Center the complete isolated badge on a square transparent canvas with about 5% clear padding, scaling uniformly so it occupies most of the canvas, with no cropped tips or ornaments. Crisp clean pixel edges, no checkerboard baked into pixels.

Taste the Turf received this final cleanup prompt:

> Fix only the small irregular dark/transparent smudge in the upper-left dark face of this badge, to the left of the cream star, filling it with the same smooth solid opaque charcoal as the surrounding shield interior. Keep the entire shield interior fully opaque. Preserve exactly all other artwork, shapes, colors, layout, pixel edges, and current framing. Keep exterior true transparent alpha. No text, no other changes.
