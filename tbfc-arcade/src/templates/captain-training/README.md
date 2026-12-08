# Live player training cards

Start with **card.html** to move the main sections around and **cards.css** to style them. These are the templates used by the running game, including cards in Messages. Save and reload the preview.

| File | What you can edit |
| --- | --- |
| `card.html` | Overall card structure: identity, source, drill, request, participants, status, results, booking, promises |
| `name.html` | Each player's portrait and name in the heading |
| `participant.html` | Each player's attribute, rating, notch progress, and Vibe |
| `current-notch.html` | Each of the eight current-progress segments, including fractional fill |
| `booking.html` | Estimated benefit, Lead/Delegate/Cancel controls, and scheduling |
| `actions.html` | Shared action-group wrapper, including promises |
| `button.html` | Shared button markup; each action has its own modifier class |
| `status-detail.html` | Date and commitment details |
| `result.html` | Completed-session tier, mode, date, XP, metrics, and player results |
| `metric.html` | Individual attempt/service/shot/goal/success values and labels |
| `result-player.html` | Each participant's result heading and attribute results |
| `result-attribute.html` | Before/after rating, earned notches, progress, and animated bar |
| `rating-change.html` | Rating increase arrow and new value |
| `empty-result.html` | No-qualifying-actions message |
| `cards.css` | Card styling, plus a list of the available CSS hooks |

## Rearranging content

Move whole elements and their `{{placeholders}}` together. For example, move `cc-training-vibe` above `cc-training-focus` in `participant.html`, or move `{{booking}}` above the status paragraph in `card.html`. Add wrappers or change classes as needed for your design; retain classes you still want styled by existing CSS.

Placeholders contain live data or rendered partials. `captainTrainingView.ts` prepares those values and determines which actions/results appear. It keeps the scheduling and availability rules out of these templates. Text is escaped before insertion; portrait, Vibe, buttons, and notch-bar placeholders contain trusted markup. Don't rename placeholders without updating their bindings.

Keep `data-action="{{action}}"` and `{{attributes}}` on the shared button: they provide click/controller behavior, disabled states, and selection. Keep `data-training-id` on the card. Keep `{{notches}}` intact to retain the existing notch animation hooks.

The card exposes `data-status` (`available`, `scheduled`, `inProgress`, `completed`, `missed`, or `canceled`) for state-specific styling. Individual and group opportunities share these templates; participant and result rows repeat for each player. Results replace booking controls only after valid completion.

The weekly five-card grid and allocation display remain in `captainCareer.css`. Shared Vibe sprite styling remains there too. `cards.css` is imported automatically by that stylesheet.
