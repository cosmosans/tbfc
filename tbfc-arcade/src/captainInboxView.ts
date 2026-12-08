import { bios } from "./lineupRoles.ts";
import { vibeMarkup } from "./captainVibe.ts";
import { currentTraining } from "./captainTraining.ts";
import { trainingCard } from "./captainTrainingView.ts";
import type { Career } from "./careerSeason.ts";
import { inboxCommitments, inboxName, inboxUnread } from "./captainInbox.ts";
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export function commitmentSummary(c: Career, playerId?: string) {
  const commitments = inboxCommitments(c, playerId);
  return commitments.length
    ? `<aside class="cc-commitments"><strong>Playing-time commitments</strong><p>${commitments.map((i) => `${esc(inboxName(i.playerId))} · Season ${i.season}, match ${i.round + 1}: get on the field if available`).join("<br>")}</p></aside>`
    : "";
}
export function captainInboxView(
  c: Career,
  selected: string,
  face: (name: string) => string,
) {
  const items = c.captain?.inbox?.items ?? [];
  const players = Object.values(bios)
    .map(([number]) => number)
    .sort((a, b) => a - b)
    .map(number => `tbfc:${number}`)
    .filter(id => id !== c.captain?.playerId);
  const thread = items.filter((i) => i.playerId === selected);
  return `<div class="cc-inbox"><section class="cr-panel cc-inbox-people"><h2>Messages</h2>${players.map((id) => `<button data-action="inbox-player-${id.split(":")[1]}" aria-pressed="${selected === id}">${face(inboxName(id))}<span>#${id.split(":")[1]} · ${esc(inboxName(id))}</span>${items.some((i) => i.playerId === id && !i.read) ? `<small aria-label="Unread messages">${items.filter((i) => i.playerId === id && !i.read).length}</small>` : ""}</button>`).join("") || "<p>No private messages yet. Check back as the week unfolds.</p>"}</section><section class="cr-panel cc-inbox-thread" aria-label="Private conversation"><h2>${selected ? esc(inboxName(selected)) : "Your conversations"}</h2>${selected ? vibeMarkup(c.captain?.vibes?.[selected]) + commitmentSummary(c, selected) : '<p style="font-size:.55vw; text-align:center;">Hover over a Burner to preview their messages. Select them to read and respond. Promises are checked against the match report; replies do not award growth or XP.</p>'}${thread
    .map((item) => {
      if (item.kind === "training") {
        const opportunity = currentTraining(c)?.opportunities.find(
          (o) => o.id === item.trainingOpportunityId,
        );
        return `<article class="cc-private-message"><small>Practice request</small>${opportunity ? "" : `<p>${esc(item.text)}</p>`}${item.reply ? `<p><strong>${esc(c.player)}</strong> · ${esc(item.reply)}</p>` : ""}${opportunity ? trainingCard(c, opportunity, face, true) : "<p>This request belongs to a previous training week.</p>"}</article>`;
      }
      const index = items.indexOf(item);
      const available = ["Yes", "Late"].includes(
        c.week.events
          .filter((e) => e.name === inboxName(item.playerId) && e.day <= c.day)
          .at(-1)?.answer ?? "",
      );
      const actionable =
        !item.response &&
        !item.outcome &&
        (item.kind !== "opportunity" ||
          (item.season === c.season &&
            item.round === c.round &&
            c.reports.length === c.round));
      const reply = (response: string, label: string, disabled = false) =>
        `<button data-action="inbox-reply-${response}-${index}" ${disabled ? "disabled" : ""}>${label}</button>`;
      return `<article class="cc-private-message"><small>Season ${item.season} · Match ${item.round + 1} · ${item.kind === "growth" ? "Development update" : item.kind === "opportunity" ? "Playing time" : "Availability"}</small><p>${esc(item.text)}</p>${item.reply ? `<div class="cc-private-reply"><strong>${esc(c.player)}</strong><p>${esc(item.reply)}</p></div>` : ""}${item.outcome ? `<strong class="cc-commitment-status">${item.outcome.toUpperCase()}</strong>` : item.response === "accept" ? "<strong>COMMITMENT OPEN</strong>" : ""}${item.followup ? `<p>${esc(item.followup)}</p>` : ""}${actionable ? `<div class="cr-actions">${item.kind === "opportunity" ? reply("accept", "Promise playing time", !available) + reply("decline", "Can't promise this week") : item.kind === "growth" ? reply("encourage", "Recognize their progress") : reply("acknowledge", "Acknowledge")}</div>${item.kind === "opportunity" && !available ? "<p>This player is no longer confirmed. A playing-time promise is unavailable.</p>" : ""}` : ""}${item.kind === "growth" ? `<button data-action="growth-player-${item.playerId.split(":")[1]}">View attribute history</button>` : ""}</article>`;
    })
    .join("")}${selected && !thread.length ? "<p>No messages yet. Your private conversation will appear here.</p>" : ""}</section></div>`;
}

/** One navigation target; previewing never marks a private message as read. */
export function captainInboxPreview(c: Career, face: (name: string) => string) {
  const latest = [...(c.captain?.inbox?.items ?? [])]
    .sort((a, b) => a.season - b.season || a.round - b.round || a.day - b.day)
    .slice(-4);
  const unread = inboxUnread(c);
  return `<button class="cr-panel cr-chat-preview cc-inbox-preview" data-action="tab2" aria-label="Open Messages${unread ? `, ${unread} unread messages` : ""}"><span class="cr-chat-preview-title">Messages${unread ? ` · ${unread} new` : ""}</span><span class="cr-chat-preview-messages">${latest.map((item) => `<span class="msg" data-inbox-arrival="${esc(item.id + ":" + (item.outcome ?? "new"))}">${face(inboxName(item.playerId))}<span><small>${esc(inboxName(item.playerId))} · Match ${item.round + 1}${!item.read ? " · NEW" : ""}</small><span class="cr-chat-preview-text">${esc(item.followup ?? item.text)}</span></span></span>`).join("") || "No messages yet. Updates will arrive as the week unfolds."}</span></button>`;
}
