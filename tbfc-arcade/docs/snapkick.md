# snapkick social match reports

Career fixture results now appear as Chris's snapkick posts in Team Chat, between the availability messages and the existing post-match conversations. Standard matchup cards elsewhere are unchanged. Player and Manager Careers share the same finalization path, including Burner control, Team control, full simulation and simulated remainders.

## Presentation

Lowercase snapkick wordmark, original camera icon, muted teal accent (#366d65), warm paper background, Chris's existing portrait and @TurfBurnersFC handle. The informational engagement row has heart, repost, comment and view icons; these are fictional snapkick counts, independent of Team Chat replies. No social actions or rewards are added.

Posts are capped at 470px and use a 640 × 640 SVG composition. Graphics show actual home-away club ordering, existing crests, full-time score, shootout score when applicable, division, season and matchday. Upheaval typography and club orange keep the attachment connected to the arcade aesthetic. Defeat, victory, draw, thriller, clean-sheet, comeback and championship treatments are active. A promotion treatment and caption profile are defined for future confirmed promotion announcements: winning the final does not imply accepting the optional promotion offer, so the immutable result post celebrates the championship instead.

## Copy and evidence

20 centralized profiles contain 116 phrases. The common win, loss and draw profiles each have ten variants; specialized contexts have four. Profiles specify outcome eligibility, priority, evidence requirements, interpolation fields and exclusions. The previous six caption identifiers are avoided when alternatives exist.

Selection prioritizes championship, comeback, late winner, hat trick, first recorded career goal, short squad, penalties, high-scoring result, clean sheet and ordinary result. Comebacks and late winners require complete goal logs consistent with the final score. First goals inspect this career's prior seasons and current season. Own goals do not count toward individual milestones. Three-goal performances receive outcome-specific copy; four-goal performances are not incorrectly described as three. Shootout and playoff copy never awards league points. Incomplete legacy logs receive conservative result-based copy.

The graphic footer carries the club’s signature #TasteTheTurf hashtag, also available in the caption hashtag bank. Up to two eligible caption hashtags are included; some posts omit hashtags. Base engagement is 8–35 likes (8–22 after a loss), 0–6 reposts, 0–12 comments and 40–300 views. Championship, comeback and hat-trick boosts are 2.8×, 1.6× and 1.35×, with small division and longevity adjustments. Views are at least three times likes.

## Persistence and integration

Each post uses career ID + season + round and a separate deterministic random stream that does not consume gameplay randomness. Finalization saves the caption, headline, template, score, engagement, hashtags, career date and SVG composition. Duplicate finalization is rejected by the existing career guard; post generation is also idempotent. Unfinalized fixtures cannot publish.

Artwork is prepared from bundled existing assets before entering Career Mode. Crest PNG snapshots are limited to 120px and portraits to 48px, then deduplicated in the save by content hash. Historical posts therefore retain their original images and generated SVG after caption banks, club names, asset paths or layouts change. Rendering does not require a network service.

Opening a legacy save backfills completed result posts from retained fixture reports and saves the upgrade once. Older conversations already discarded by the previous 80-row limit cannot be recovered; their result posts can. New chat history is no longer trimmed at 80 rows. Existing Friday transitions, post-match dialogue and career progression remain in place.

Mouse scrolling and the existing RS scroll handler remain available. Team Chat is keyboard-focusable and supports arrows when focused plus Page Up/Down and Home/End. The footer advertises RS scrolling. No animation was added to the social attachment.

## Validation

- 24 focused Node tests pass: snapkick, career flow, save migration and match events. Includes a five-season/40-fixture archive, repeat generation, both career types, all participation modes, away score orientation, penalties, partial logs, own goals, first goals, hat tricks, title eligibility and save/reload asset stability.
- Arcade-specific TypeScript check passes.
- Vite production bundle builds successfully.
- Full `npm run build` remains blocked by an unrelated existing duplicate `p` prop at `src/features/schedule/SchedulePage.tsx:337`.
- Browser visual fixtures reviewed for victory, defeat, draw, comeback and championship. The post fits a real 390px-wide viewport. These use the production post component, career finalization and Team Chat styles with synthetic match data, not a recorded live career playthrough.
- Physical controller testing and a complete played-match UI playthrough remain manual checks. Screenshots were inspected during review; standalone screenshot files are not included.

## Visual review

With Vite running, open `/tbfc-arcade/art/snapkick-preview.html`. The page provides victory, defeat, draw, comeback and championship links plus a narrow-layout preview. It does not read or write career slots. This development-only fixture page is not included in the production entry points.

Remaining design decisions: approve or adjust the teal wordmark, paper treatment and graphic variety. Future extensions could add confirmed promotion announcements and export of saved SVGs, followed by individual milestone posts. No separate social screen is needed.

## Files

- `src/snapkick.ts`: post model, context, deterministic generation and persistence.
- `src/snapkickCaptions.ts`: caption registry and template eligibility.
- `src/snapkickGraphic.ts`: versioned square SVG compositions and escaping.
- `src/snapkickAssets.ts`: compact bundled-asset snapshots.
- `src/snapkickPost.ts`: reusable embedded post markup and icons.
- `src/snapkick.css`: responsive social attachment styles.
- `src/careerSeason.ts`: finalization hook, legacy restoration, squad size evidence and history retention.
- `src/careerHub.ts`: artwork preparation, save upgrade, Team Chat rendering and keyboard scrolling.
- `tests/snapkick.test.mjs`: behavioral coverage.
- `art/snapkick-preview.html`: repeatable visual fixtures.
