# Sprite Workshop

Run the usual local development server (`npm run dev`) and open `/tbfc-arcade/sprite-workshop.html` on its localhost address. The editor and write endpoints are development-only; they are not included in the public game build.

Choose a team, player, kit, animation, direction, and frame. Zoom uses integer pixel scales. Pencil and eraser each have independent sizes. Use the color chooser, hex field, frame palette, or eyedropper (Alt temporarily samples). Background colors and checkerboard are preview-only and never enter the saved PNG.

Rectangle select: drag a box, then drag inside it to move the selected pixels. Arrow keys nudge the selection. Copy/Paste works between frames, directions, animations, and players within the current tab. Paste places pixels at the upper-left; move them into place. Pencil and eraser respect the selection. Delete clears selected pixels. Escape deselects. Undo/redo covers up to 50 edits across the loaded sheet.

Save to game writes the entire original sprite sheet, preserving its dimensions and frame layout. Reload the game to refresh already-loaded textures. Shared sheets are labeled prominently: editing one affects all players/kit variants referencing that file. Secondary assets are edited when present; otherwise the primary fallback is explicitly labeled. This tool follows Sprite Viewer's catalog; it does not generate missing animations or repair game-to-player asset mappings.

Launch ready applies to a player + kit + animation, including every frame and direction. Checks are stored in `launch-ready.json`, tied to the saved sheet hash. Changing the source sheet invalidates all checks tied to its previous contents. Save edits before marking ready. Use the unfinished-only filter or Next unfinished animation to work through the catalog.

Every source save keeps the prior PNG in `backups/<relative-source-path>.<sha256>.png`. Backups are local and Git-ignored. To recover one, copy it back to the corresponding path under `tbfc-arcade/src/art/`, then reload the sheet. Saves reject stale revisions rather than overwriting external changes. Unsaved edits prompt before switching sheets or leaving the page.

Keyboard: P pencil, E erase, R rectangle select, O eyedropper (B/I/M remain aliases); Ctrl/Command S save, Z undo, Shift Z redo, C copy, V paste. Use [ and ] to decrease/increase the active pencil or eraser size (1–32 px). Left/right arrows step backward/forward through animation frames; with an active rectangle selection, arrows nudge pixels instead. Escape clears that selection. Shortcuts do not intercept typing in fields.

Validation: `node --test tbfc-arcade/tests/sprite-workshop.test.mjs` checks source writes, backups, conflicts, readiness persistence/invalidation, PNG constraints, and every available asset's frame dimensions.

Right-click or right-drag on the canvas temporarily erases from any tool, without changing tools. It uses the active pencil/eraser size (or the most recently selected brush size when using select/eyedropper), ignores the selection boundary, and supports undo.

Save & Mark Ready saves the sheet and marks the current player/kit/animation ready in the same request. Save to game keeps it unfinished. Editor saves suppress development reloads for the written asset; the most recent animation, direction, and frame are also remembered in this browser for manual reloads.

## Import a GIF into one direction

Select the player, kit, animation, and direction, then choose **Import GIF…**. The dialog previews the replacement frames before you apply them. Applying the import replaces only that direction in the current sheet and creates one undo step; use Save to game or Save & Mark Ready to write it to disk. Shared-source notices still apply.

GIF transparency and partial-frame disposal are composited into complete frames. Smaller images are placed at native resolution, centered horizontally and bottom-aligned within each game frame. Oversized GIFs require explicit shrink-to-fit permission and use nearest-neighbor scaling. A different frame count requires explicit frame-count conversion, which repeats/drops source frames according to the GIF delays. Existing game frame count, sheet layout, and playback timing are preserved. Opaque GIF backgrounds are retained; use a transparent GIF for transparent sprites. Imports are limited to 16 MB, 256 frames, and 1024px canvas dimensions, with a total decoded-pixel limit.

## Export

Export Frame downloads the current frame as a native-resolution transparent PNG. Export GIF downloads all frames of the current animation **in the selected direction**, loops continuously, and uses the editor's FPS setting. For rotation sheets (such as Idle), Export GIF includes all eight directional poses in sequence. Both exports include unsaved edits and exclude the canvas background, grid, selection outline, and zoom. Filenames identify team/player/kit/animation/direction (and the PNG frame number). Exporting does not save game assets or mark them ready. GIF preserves exact colors for up to 255 opaque colors per frame; larger palettes are reduced, and GIF's one-bit transparency treats alpha below 128 as transparent. PNG retains full color and alpha precision.
