# Static Peach Studios ident playground

Open `../static-peach-ident.html` directly in a modern browser, or visit `/static-peach-ident.html` through the existing project development server. No build, framework, game imports, or network resources are required. The HTML embeds all CSS and JavaScript and can be moved or downloaded by itself. The companion directory contains editable source files; after changing them, run `python3 static-peach-ident/bundle.py` to refresh the HTML.

## Preview

Play starts after a user gesture. Replay stops all previous audio sources before restarting. Scrubbing pauses playback and renders a deterministic frame without sounding cues. Space toggles playback when focus is outside a control. Fullscreen targets only the 16:9 ident, letterboxed if needed. Switching tabs pauses playback. The last frame stays visible at the end.

Timing inputs use seconds; JSON stores milliseconds (except dimensionless playback speed, volume and path progress). Increasing a reveal or minimum hold extends total duration when needed. Decreasing total duration below the last reveal plus the minimum hold is rejected. Extra duration is also final hold. Restore timings resets cue timing/volume and waveform markers while retaining loaded media, colors and artwork.

Waveform markers use normalized offsets from 0 to 1000, mapped over the configured waveform duration; `progress` is cumulative path distance from 0 to 1. The marker UI displays actual seconds relative to waveform start. Edit the JSON to add more markers. All waveform segments must be horizontal or vertical.

## Audio

Assign files to the five cue slots, or upload one mixed recording to Mastered soundtrack. A successful mastered-track upload automatically selects that playback mode and resets the playhead. No music or sound effects ship with this playground. Audio is decoded locally into Web Audio buffers. Both the visuals and soundtrack use the same AudioContext clock and epoch; playback speed is applied to the source and visuals together. Changing speed also changes audio pitch. A short soundtrack naturally ends while the visual clock continues through the hold; a long one is stopped at the configured ident end.

Cue starts are scheduled against the shared epoch rather than animation-frame callbacks. Resuming partway through a cue starts at the corresponding buffer offset. Pausing, seeking, replaying, or changing timing cancels all previous sources. Muting disables audio without changing visual time. Browser/device output latency can still affect perceived synchronization; final musical tuning should happen on the intended playback device.

JSON exports media filenames, not audio/image bytes. Reloading the page requires reattaching files. Applying configuration retains matching loaded media and clears mismatched assets. Soundtrack begins at zero; create leading silence in the mixed recording if needed.

## Artwork

The initial artwork is temporary and is not an exact reconstruction of the unavailable reference image. The peach and leaf are stepped Path2D silhouettes. The wordmark uses a system Helvetica-family heavy face. With Crisp text enabled (the default), it is drawn at display resolution, independently of the pixel artwork. Final typography should be supplied as a transparent raster image for exact, platform-independent kerning.

Upload replacement peach, leaf, wordmark and STUDIOS layers as transparent PNG/WebP/SVG images laid out on the same full 320 × 180 composition. The peach alpha clips the waveform. Replace waveform coordinates via `artwork.wave` in the configuration. Keeping animation geometry separate from layer rendering avoids rewriting the timeline for final artwork.

The Render effects switch bypasses the entire display treatment. Compare clean temporarily bypasses effects without changing saved preferences. Reduced motion removes display expansion and progressive reveals, preserving stage start times. Reduced display noise removes scanlines, RGB mask, LCD grid, grain, tracking and startup static while retaining the palette, warmth and edge shading. OS reduced-motion preference initializes both options.

## Validation

`node --test static-peach-ident/*.test.mjs`

Tests cover stage boundaries, repeatable scrubbing, waveform marker retiming, hold constraints, reduced motion and zero-duration reveals. Visual browser review and listening with the supplied music remain necessary.

## Render desk

Six presets adapt the TBFC display settings: Clean, Arcade CRT, Scanlines, 16-bit Console, VHS, and Pocket Retro. Default: Scanlines with Crisp text enabled, zero softness and zero color bleed. A separate display-resolution text pass keeps typography sharp before scanlines are applied. Uploaded raster typography is still limited by the source asset resolution.

Every effect preset exposes continuous sliders for resolution, scanline strength/spacing/thickness, phosphor glow, curved glass, edge shading, RGB mask, warmth, image softness, color bleed, tape grain, signal drift, tracking strength/cycle and LCD grid. Console/Pocket expose dithering; Console adds color depth and Pocket adds Green/Amber/Silver palettes. Overall intensity scales the analog effects. Clean bypasses all display effects. Crisp text controls sampling resolution, not immunity to deliberately selected softness or color bleed.

Per-mode adjustments live in `render.overrides` in the JSON. Switching modes retains each mode's adjustments. Reset mode clears only the current mode's overrides and resets overall intensity. Old configurations without a render section migrate to crisp Scanlines. Effect edits and clean comparison do not pause or restart audio.

The renderer uses a standalone WebGL pass adapted from TBFC's shader; there are no runtime game dependencies. Effects use the ident timestamp, so noise, drift and tracking reproduce when scrubbing. Tracking has an adjustable cycle suited to short idents instead of TBFC's 30-second interval. Reduced motion freezes temporal grain and removes signal drift/tracking. If WebGL is unavailable, a visible notice reports a simplified Canvas fallback with crisp artwork and scanlines.

Tests cover render defaults, old-config migration, bounded overrides, comfort settings, clean comparison, per-mode retention and audio continuity during display changes. GPU output still needs visual review in Chrome.

## Timed channel disturbances

Picture → Timed VHS / channel interference provides Big hit and Little hit tracks. Enter comma-separated times in seconds (for example `1.20, 2.75`), or use Add at playhead. Each track has duration and strength controls, Preview first hit and Clear. Default durations are 400 ms and 160 ms; no hits are scheduled by default. Editing a cue pauses playback; previews run the existing soundtrack from just before the first hit. The ident extends when necessary so a disturbance finishes before the final frame.

The timestamp-driven Canvas pass adds picture roll, horizontal tearing, ghosting, tape dropouts and seeded static before the display shader. It also works without WebGL. Overlapping cues use the strongest active envelope; replay and scrubbing are deterministic. Render effects off, Compare clean, reduced motion or reduced display noise suppress all scheduled hits. No additional audio is generated. JSON stores these cues in `disturbances`, in milliseconds; older configurations migrate to empty tracks.
