# Captain Inbox — first playable pass

Captain-only hub tab with private player threads, unread badges, a dashboard shortcut, and a sleep reminder. Uses the shared cursor, tab navigation, scrolling and controller legend.

## Delivered interactions

- Availability messages reuse revealed weekly events. Pending future responses are not exposed. The selected captain never sends themselves an AI message.
- Confirmed outfield teammates who missed the last two recorded matches may request playing time. At most two requests per fixture, with a three-fixture per-player cooldown. The text describes missed appearances without assuming absence, injury, or emotional distress.
- If their latest recorded development earned notches, the request references that factual progress.
- Accept creates a promise to get the player onto the field in that fixture if available. Decline makes no promise. Leaving the thread unanswered defers the decision until matchday ends.
- Open promises appear above Lineup Lab and in that player's development modal. They do not automatically change the lineup.
- Completed match reports resolve promises: played = fulfilled; unavailable at kickoff and did not play = excused; available but did not play = unfulfilled. Unanswered requests expire. Simulated reports use actual recorded starters/participation, not fabricated minutes.
- New match growth produces positive private updates with exact earned notches and any rating increases. Recognition is recorded as a captain-authored reply with a link to detailed attribute history.

## Persistence and rewards

Stable roster IDs identify senders. Fixture/event IDs deduplicate availability, requests, outcomes and growth messages. Old Captain saves initialize the optional inbox on next opening; past growth is not retroactively turned into unread messages. Replies, read state, promises and outcomes survive normal save/load. The selected captain's name is used in replies.

No growth, chemistry or Captain XP is awarded for reading, replying or promising. Match growth and XP retain their existing rules. Recognition and commitment records are groundwork for later enthusiasm tuning, not hidden stat boosts.

## Intentionally next

Training scheduling and promises, preferred-position requests, maximum-minute restrictions with live substitution support, and confidence/belonging consequences. This pass does not generate requests that those systems cannot honor. There is no automatic withdrawal or punishment for legitimate absences.

## Validation

Focused Inbox, Captain Career and squad-development tests; targeted TypeScript; Vite build; language audit. Browser checked in the existing disposable Pam test save: daily availability delivery, unread counts, selecting a thread, and persistent captain-authored acknowledgment. Physical gamepad input and a live match commitment have not been hardware-tested.
