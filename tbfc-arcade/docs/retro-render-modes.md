# Retro render modes — Phase 1

Implemented December 4, 2026. Phase 1 is ready for visual playtesting; this is not Steam hardware certification.

## Architecture

Before: Three.js 0.187.0 WebGLRenderer directly draws the match, introductions and replay cameras to the canvas. Menus and the core HUD are HTML. The main menu embeds a live broadcast match in a same-origin iframe. Existing screenshot/dissolve code copies the displayed canvas. Player textures already use nearest filtering.

After: `installRenderModes` wraps only default-framebuffer renders. Clean calls the original renderer directly, without creating post-processing resources on clean startup. Retro modes reuse one half-float scene target and one Three.js FullScreenQuad/ShaderMaterial pass. Offscreen reflection rendering bypasses the wrapper. No new rendering framework or dependencies.

The custom shader samples the linear scene, applies the renderer's tone mapping and output transfer once, then performs display-space effects. No additional OutputPass is applied. This is a fused alternative to a multi-buffer EffectComposer chain. Three.js's standard FullScreenQuad is reused. The installed renderer defaults to no tone mapping and sRGB output.

Buffers derive from getDrawingBufferSize, so DPR is not applied twice. Console/Pocket use aspect-derived, reduced scene targets and nearest upscaling; other modes retain normal scene resolution and up to four MSAA samples. Integer scaling/letterboxing is not implemented. Clean bypasses retro processing, while allocated targets are retained for later reuse. Renderer disposal/pagehide releases targets, material, quad, overlays and listeners. Shader errors and incomplete framebuffers restore Clean; context restoration rebuilds resources.

## Presets and defaults

Intensity is Subtle (0.35), Standard (0.7), Authentic (1.0). Effect amplitudes are relative to Standard. Discrete resolution, palette and colour precision are independent of intensity; Console therefore has no misleading intensity control.

| Mode | Standard defaults | Fine tuning |
| --- | --- | --- |
| Clean | Original renderer | None |
| Arcade CRT | Scanlines .22, local highlight glow .20, curvature .055, vignette .16, RGB mask enabled | All five effects |
| Scanlines | Scanlines .22; original colours | Scanline strength |
| 16-Bit Console | 360p, 5 bits/RGB channel, ordered dithering | 180/240/360/480p, 4/5 bits, dithering |
| VHS | Grain .035, bleed .50, softness .30, drift .15, vignette .10 | All five effects |
| Pocket Retro | 240p, four green tones, LCD grid .12, ordered dithering | Green/amber/silver palettes, pixel resolution, grid, dithering |

The CRT glow is a small highlight-neighbourhood treatment, not a broad multi-resolution bloom. CRT inward curvature retains pitch content. Scanlines use screen-pixel-aligned spacing. VHS separates colour bleed from luminance to retain readable silhouettes. Pocket adds native-resolution home circles, away diamonds, keeper labels, referee labels and a ball ring. Original source assets are unchanged.

## Settings and accessibility

Settings has a live-match showcase, descriptive preset selector, intensity controls, collapsible fine tuning, reset-current-mode and Use Clean actions. Existing music, sound, controls, developer mode and change-log actions remain. Arrow keys/controller left-right adjust values; up-down moves focus; A selects; hold X or the comparison button to temporarily preview Clean. Hidden controls are excluded from controller focus traversal.

System reduced motion always suppresses animated tape instability. The display-motion override also freezes noise; reduced-noise mode suppresses grain and freezes temporal effects. There is no refresh flicker or strobe. These controls affect the retro presentation only, not existing gameplay flashes or screen shake. When the existing backdrop is unavailable (including system reduced-motion startup), Settings reports that no live preview is available.

Preferences use validated device-local `tbfc-render-modes-v1` storage, independent of careers/challenges. Unknown schemas/modes recover to Clean; invalid values are removed or bounded. Same-origin messages and storage events synchronize the menu broadcast. All gameplay paths sharing this renderer inherit the selected presentation, including replay cameras. Canvas captures receive the final processed world; HTML HUD and Pocket markers remain separate overlays.

## Developer comparison

Development builds expose Settings → Developer comparison → Capture six modes & profile. It synchronously renders all six modes from one scene/camera/simulation state, creates a labelled PNG contact sheet and shows five-render averages after a warm-up render and GPU finish. These are short synchronized render measurements, not gameplay FPS, GPU timer queries, frame-pacing statistics or Steam Deck results. Capture uses the current preferences/overrides, then restores the selected mode. The developer controls are removed from production builds.

A live comparison was generated and visually inspected in the in-app browser. A downloaded file could not be confirmed through browser automation; the comparison can be regenerated/downloaded from this control.

## Validation

- Vite production build passed (existing large-chunk/import-attribute warnings remain).
- Targeted TypeScript check of the new modules passed with the project's Vite declarations.
- All eight new tests passed: migrations, malformed preferences/storage, preset round trips, accessibility precedence, discrete settings, scanline isolation and target dimensions at 1280×800, 1080p, 1440p, 4K and ultrawide.
- Live menu/settings rendering and the six-mode same-scene contact sheet inspected; no reported shader warnings/errors in the inspected browser logs.
- Full arcade run: 316/319 initially passed. The replay suite failed under strip-only TypeScript; rerunning with `--experimental-transform-types` passed all four replay tests. Remaining failures are in unchanged challenge-card capitalization and street court-material identity tests.
- Root `tsc -b` is blocked by the existing duplicate `p` prop in `src/features/schedule/SchedulePage.tsx:337`. Root tsconfig does not include the arcade sources.
- Existing career-highlight edits were preserved. No changelog bullet was added.

## Release checks remaining

Playtest ball/team readability in wide camera views, night/rain/snow/BURN scenes, each stadium and game mode; verify actual controller hardware, resize/fullscreen/DPR transitions, replay and Photo Finish exports, forced context loss and shader-failure recovery. Test packaged Electron and modest-PC/Steam Deck hardware. Profile frame-time consistency over real matches; the short development comparison is not a performance sign-off. Review Pocket contrast and dithering on night pitches, and tune CRT highlights under floodlights.

## References

Original shaders were written for TBFC; no reference shader code was copied.

- https://threejs.org/docs/pages/EffectComposer.html
- https://threejs.org/docs/pages/OutputPass.html
- https://threejs.org/examples/?q=postprocessing
- https://github.com/sinedied/perfect-retroshaders
- https://github.com/therealericsun/crt-effect

## Files

- `src/renderModes.ts`: typed presets, validation, persistence, effect resolution and sizing.
- `src/retroShader.ts`: fused display shader.
- `src/renderModeManager.ts`: framebuffer integration, fallback, lifecycle, markers and development comparison.
- `src/renderModeSettings.ts`, `src/renderModeSettings.css`: settings UI.
- `src/mainMenu.ts`: mounting and controller navigation.
- `src/main.ts`: renderer installation and actor/ball identification.
- `tests/render-modes.test.mjs`: preference and sizing regression tests.

### CRT tracking line

Arcade CRT includes a soft bright tracking band inspired by the career simulation sprite. It travels upward over four seconds at the end of each 30-second page-time cycle. Fine tune → Tracking line strength offers 0%, 50% (default), and 100%, independently of overall effect intensity. Reduced display motion, system reduced motion, or reduced display noise disables the band. It affects the rendered world only, keeping HUD text clear.

### Miniature live match preview

The MATCH LIVE FEED panel mirrors the existing background WebGL canvas through a muted 30fps video stream, including the active render mode and Clean comparison. It does not create another simulation or WebGL renderer. Capture stops when Settings closes or the page is hidden; system reduced motion pauses the miniature, and unavailable feeds show a placeholder. Verified visually with Arcade CRT in the local preview.
