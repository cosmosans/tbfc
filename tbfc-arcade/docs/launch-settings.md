# Browser Settings implementation — December 4, 2026

## Scope

This is the browser-first implementation pass for the Steam Launch Settings brief. Chris explicitly deferred Electron integration. It is not a claim that every launch requirement is complete. The user refined the UI to the existing rule-builder tab/cursor style: LB/RB icons on both sides, cursor navigation, large option cards, whole-row volume activation, and RS scrolling.

## Structure and consumers

Previously Settings mounted the retro display panel plus music/SFX toggles, Controls and Change log. `launchSettings.ts` now hosts seven categories with persistent contextual help, remembered category, category reset, and explicit confirmation for all-settings reset. Existing legacy preferences continue through their original APIs rather than competing keys.

`settingsRegistry.ts` describes and validates new preferences. `settingsService.ts` retains current session values when persistence fails, reports failed writes, and synchronizes the live background iframe. New values use the versioned `tbfc-settings-v1` key; metadata distinguishes device and player scope. This is logical scope separation within one local browser record, not Steam Cloud synchronization. Progression keys are never enumerated or erased.

## Available controls

| Category | Implemented settings | Default / options | Application |
| --- | --- | --- | --- |
| Gameplay | Existing difficulty preference | BEGINNER’S LEAGUE, LIGA 404, TERMINUS PREMIER; original default LIGA 404 | New applicable match |
| Gameplay | Existing preferred camera | Sideline, End to End, Broadcast, Tactical, Pro | New applicable match; existing restrictions retained |
| Gameplay | Half duration | 2 / 3.5 / 5 minutes; 3.5 default | New setup |
| Gameplay | Automatic goal replays | On by default | Next automatic replay decision |
| Gameplay | Celebrations | Full / Short (4 seconds) / Skip; Full default | Existing goal-state transition |
| Controls | Player 1–4 control style | Arcade / Classic (Simulation); Arcade default | Player assignment for next match |
| Controls | Existing controls guide and input diagnostics | Connected device ID, raw axes and buttons | Live |
| Display | Browser fullscreen | Browser capability gated; 15-second keep/revert | Immediate, confirmation |
| Display | Measured FPS counter | Off by default | Immediate |
| Graphics | World render scale | 50 / 75 / 100 / 125%; 100 default | Immediate |
| Graphics | Six existing render modes and fine tuning | Existing defaults; Clean on new install | Immediate, live miniature preview |
| Audio | Master, music, gameplay, ambience, menu, Challenge and celebration volume | Independent 0–100% sliders, 100 default relative to original mix levels | Immediate |
| Audio | Existing music and SFX enables | Existing saved values retained | Immediate |
| Audio | Mute when unfocused | On by default | Immediate |
| Accessibility | Ball ring | Off by default | Immediate, no physics changes |
| Accessibility | Team symbols | Standard / Symbols | Immediate; Pocket Retro always has markers |
| Accessibility | Reduce display motion / noise | Existing values retained; system motion respected | Retro effects only |
| System | Diagnostics copy, safe graphics, reset all supported settings | No career/player data in diagnostics | Actions |
| System | Existing Developer Mode and Change log | Original behavior | Existing behavior |

## Cursor and layout

- Reuses `menuCursor`, not a separate controller pointer.
- LS/D-pad moves cursor; A clicks. Controller input no longer advances focus through rows.
- LB/RB changes category, with clickable glyphs at either end of the tab strip.
- RS scrolls the single category-content panel regardless of cursor location. Header, tabs, description and footer stay fixed.
- Short lists use the large selected option cards from the supplied rule-builder reference.
- The entire volume row is selectable. A enters adjustment; horizontal stick moves the value; A finishes; B restores the value from before adjustment. Cursor motion pauses while editing a volume.
- Mouse range controls and keyboard navigation remain available.
- Screen uses 94% viewport width and height. UI scaling grows up to 2×, constrained by both width and height.

## Render integration

Uses the existing fused display pass. Clean at 100% still renders directly. Clean at other scales uses the same target/output path, with all retro effects disabled. Pixel-resolution modes override world percentage scale. Output UI remains native-resolution HTML. Existing player and ball marker registrations provide optional visibility treatments in other modes.

The miniature mirrors the existing WebGL canvas at up to 30 FPS; it does not run a second simulation. Captures are stopped when the category is disposed or the page is hidden. Existing CRT tracking line remains four seconds per 30-second cycle.

## Audio integration

Web Audio routes match action, crowd/intro, goal sounds, menus and Challenge sounds through separate gain stages. Master gain multiplies channel values without changing them. HTML music cues apply the same mixer factors while preserving their fade envelopes. Original music/SFX mute flags are retained. Audio focus changes reapply the saved mix. No mono/dynamic-range controls are advertised.

## Validation and limits

- Targeted TypeScript compilation includes Settings, Main Menu and Render Mode Manager with DOM iterable and TS extension support.
- 13 focused tests cover preference normalization, all allowed values, render settings, denied storage, independent audio values and progression-safe resets.
- Vite production build passed during implementation; final UI changes receive a further build check.
- Live browser verification confirmed category rendering and the miniature post-processed feed. Physical controller, all audio channels, full-match transitions and the complete display/device matrix still need playtesting.
- Browser fullscreen recovery can always exit to windowed mode. A browser may deny returning to fullscreen without a new user gesture; the UI explains that failure instead of claiming it succeeded.

## Remaining launch work

The following requirements from the large brief are not implemented in this pass and are not shown as functioning controls: controller/keyboard remapping, glyph families, gameplay deadzones and response curves, toggle sprint, vibration, graphics quality presets/shadow/weather/environment controls, frame limiter, HUD/menu-wide text scaling, global reduced motion/flashing, kit contrast warnings, dialogue speed, additional gameplay notification/tip preferences, backup import/export and detailed profiling. Existing focus-loss and disconnect behaviors have not been rewritten or certified by this pass. Controller diagnostics show hardware indices rather than claiming a verified in-match player assignment.

Electron window/monitor APIs, native folder actions, packaged save migrations, Steam Input/Cloud and Deck verification remain explicitly deferred. No desktop compatibility or hardware-performance claims are made.
