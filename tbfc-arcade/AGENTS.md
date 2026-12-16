# Arcade release notes

Keep Debug sandboxes and their tuning out of the public change log. When a feature graduates into regular play, describe its player-facing effects. After completing a public-facing change, ask the user whether it deserves a bullet in the change log. Add a bullet to `src/changeLog.html` only when the user approves or explicitly requests one. Use the current date in America/New_York and the existing uppercase weekday, abbreviated month, day, and year heading format. Put new date sections first. For an existing date, insert the newest approved bullet at the top of its list.

Tag each release note bullet with one or two small uppercase labels inside a `.change-tags` span. Use the existing `.change-tag--*` styles in `src/mainMenu.css`: BUG FIX, VISUALS, ENVIRONMENTS, FEATURE, MECHANIC TWEAK, or UI. Choose the labels that best describe the player-facing change, and never put more than two on one bullet.

## Changelog headlines and timestamps

Every release-note bullet must begin with a short, descriptive `<strong class="change-headline">Headline</strong>` announcing the change. Write an editorial headline (usually 4–9 words), not a truncated first sentence or a generic label like “Update.” Keep the explanatory copy separate and retain the existing one or two tags. The same headline appears in the main-menu carousel and full changelog. Include `data-updated-at` on new bullets using the actual publication time as an ISO timestamp with the America/New_York offset. Preserve timestamps on historical entries; if a past bullet has no timestamp, show its section date only rather than inventing a time. The tile order is headline, muted date/time, body copy, then a separate tag row beneath the persistent Around the Turf title.

## Visual direction

Prioritize the intended aesthetic, consistent material color, texture detail, and surface sheen. Use environment reflections selectively when they improve the look. For metals, favor a readable brushed or polished finish with controlled highlights; reduce reflection strength or metallic response when sky or pitch reflections overpower the intended color. Judge materials in-engine under day and night lighting.

## Narrative voice and language

Use American English in player-facing copy and procedural dialogue. The Burners are diverse adult friends playing recreational soccer in Atlanta: warm, informal, competitive, occasionally dry or self-deprecating. Use occasional natural Southern expressions, without caricatures or making every speaker sound alike. Prefer soccer, field, cleats, jersey, sideline, standings, and carded. Rewrite British-specific idioms as natural sentences rather than blindly replacing words. Preserve proper names and established features (Matchday, Kick Off, Match Report, Player of the Match, challenge names), placeholders, and technical identifiers. Never invent injuries, commitments, attendance, results, or tactical knowledge for a joke. Run `node scripts/check-arcade-language.mjs` when editing authored narrative banks; review flags in context. Captain's Match Brief currently applies only to Player Career; Steven is the configured captain.
