# Vibe reaction asset intake

Add south-facing PNG sheets to `src/art/`, alongside the existing character sheets.
Register each independently in `src/vibeReactionCatalog.json`, keyed by the exact
Burner name and animation ID. No gameplay changes or sprite viewer edits are needed.

IDs: `vibe_taking_break`, `vibe_disengaging`, `vibe_frustrated`, `vibe_settled`,
`vibe_thriving`. Scores 1–3, 4–6, 7–9, 10–12, 13–15 respectively.

Example metadata (illustrative only; measure the delivered sheet):

```json
{
  "Jan": {
    "vibe_settled": {
      "file": "jan-vibe-settled.png",
      "cell": 64,
      "columns": 8,
      "rows": 1,
      "frames": 8,
      "fps": 10,
      "anchorX": 32,
      "groundY": 60,
      "standingHeight": 46
    }
  }
}
```

Frames run left-to-right, then top-to-bottom. Rows contain successive frames, not
directions. `frames` can be less than columns × rows. `anchorX` and `groundY` are
fixed coordinates in each cell; `standingHeight` is the neutral character's visible
height in source pixels, not the height of the largest hopping frame. Keep every
frame registered to this anchor: do not independently crop/recenter poses.

The sprite viewer offers all five IDs under Turf Burners FC, locks their direction
to south, honors fps/frame count, holds the final frame, and offers explicit Replay.
Missing assets display the primary standing sprite and a placeholder notice.

`createVibeReactionPlayer` is the shared presentation API. Create once per
character-focused presentation, call `play(authoritativePostRewardScore)` after the
Vibe fill, and call `dispose()` on close. Repeated play calls do not replay it.
Reduced motion displays the final pose without animation. Absent, invalid or failed
assets leave the standing fallback intact. The API never writes career data.

POTM uses this API; small squad cards do not. Other character-focused screens can
reuse it when their reaction presentations are added. Existing fanfare, sound,
meter and one-second tier-label timings are intentionally unchanged pending
playtesting with the supplied sprite animations.

## Jan's supplied batch

All five reactions are registered. The original 64×64 GIF frames are expanded to
17 horizontal frames at 5 fps, preserving their 3.4-second timing (including
longer held frames). The fixed anchor is (32, 54), with a 44-pixel standing height.
The supplied `jan-disengaged.gif` maps to `vibe_disengaging`. Original Desktop
files are left untouched; production uses the transparent PNG sheets in `src/art`.
