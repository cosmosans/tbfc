import type { Career } from "./careerSeason.ts";
import {
  confirmRecognition,
  pendingRecognition,
  skipRecognition,
} from "./captainRecognition.ts";
import { vibeConfig, vibeLabel, vibeMarkup } from "./captainVibe.ts";
import { hint } from "./screenUI.ts";
import { audio } from "./matchAudio.ts";
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export function showRecognition(
  c: Career,
  shell: HTMLElement,
  portrait: (name: string) => string,
  save: () => void,
  onDone: () => void,
) {
  const entry = pendingRecognition(c);
  if (!entry || shell.querySelector("dialog[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "cc-recognition-dialog";
  dialog.setAttribute("aria-labelledby", "cc-recognition-title");
  function render() {
    const selected = entry!.nominees.find(
        (n) => n.playerId === entry!.selected,
      ),
      awarded = entry!.status === "awarded";
    dialog.innerHTML = `<article><header><h1 id="cc-recognition-title">Captain's Shout-Out</h1><p>Who deserves some love tonight?</p><p>Recognize a Burner who made a difference.</p><small>${esc(entry!.date)} · ${esc(entry!.opponent)}</small></header><div class="cc-recognition-cards">${
      entry!.nominees
        .map((n) => {
          const winner = awarded && n.playerId === entry!.award?.recipientId;
          return `<button data-recognition="select" data-player-id="${n.playerId}" aria-pressed="${n.playerId === entry!.selected}" ${awarded ? "disabled" : ""} class="cc-recognition-card ${awarded && !winner ? "is-dim" : ""} ${winner ? "is-winner" : ""}"><span class="cc-recognition-art">${portrait(n.name)}</span><strong>${esc(n.name)}</strong><b>${n.category}</b><span>${Object.entries(
            n.stats,
          )
            .map(
              ([k, v]) =>
                `${v} ${v === 1 ? (({ Goals: "Goal", Assists: "Assist", Appearances: "Appearance", Tackles: "Tackle", Interceptions: "Interception", Shots: "Shot" } as Record<string, string>)[k] ?? k) : k}`,
            )
            .join(
              " · ",
            )}</span>${vibeMarkup(c.captain?.vibes?.[n.playerId], { expanded: true, preview: awarded ? 0 : vibeConfig.adjustments.recognition, from: winner ? entry!.award!.before : undefined })}</button>`;
        })
        .join("") ||
      "<p>No eligible teammates were recorded for this match.</p>"
    }</div>${awarded ? `<section class="cc-recognition-result" aria-live="polite"><b>★ Player of the Match</b><h2>${esc(selected?.name ?? "")}</h2><p>${entry!.award!.adjustment ? `Vibe +${entry!.award!.adjustment}` : "Recognized · Vibe already at maximum"}${vibeLabel({ score: entry!.award!.before, events: [] }) !== entry!.award!.tier ? ` · ${vibeLabel({ score: entry!.award!.before, events: [] })} → ${entry!.award!.tier}` : ""}</p>${Array.from({ length: 12 }, (_, i) => `<i class="cc-recognition-particle" style="--i:${i}" aria-hidden="true"></i>`).join("")}</section>` : `<section class="cc-recognition-preview" aria-live="polite"><strong>${esc(c.player)} · Team chat preview</strong><p>${selected ? esc(selected.message) : "Select a teammate to preview your shout-out."}</p></section>`}</article><footer class="menu-legend controller-legend"><button data-recognition="back">${hint("Esc", "B")} ${awarded ? "Continue" : "Back"}</button>${awarded ? "" : `<span>${hint("Arrows", "LS")} Move</span><span>${hint("Enter", "A")} Select</span><span>${hint("PgUp/PgDn", "RS")} Scroll</span><button data-recognition="skip">Skip</button><button data-recognition="award" ${selected ? "" : "disabled"}>Award Player of the Match</button>`}</footer>`;
  }
  render();
  dialog.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "[data-recognition]",
    );
    if (!button || button.disabled) return;
    const action = button.dataset.recognition;
    if (action === "select") {
      entry.selected = button.dataset.playerId;
      save();
      audio.menu("nav");
      render();
      dialog
        .querySelector<HTMLButtonElement>(
          `[data-player-id="${entry.selected}"]`,
        )
        ?.focus();
    } else if (action === "award" && entry.selected) {
      if (confirmRecognition(c, entry.matchId, entry.selected)) {
        save();
        audio.menu("success");
        render();
        dialog
          .querySelector<HTMLButtonElement>('[data-recognition="back"]')
          ?.focus();
      }
    } else if (action === "skip") {
      skipRecognition(c, entry.matchId);
      save();
      dialog.close();
    } else if (action === "back") dialog.close();
  });
  dialog.onclose = () => {
    dialog.remove();
    if (entry.status !== "pending") onDone();
  };
  shell.append(dialog);
  dialog.showModal();
  dialog.querySelector<HTMLButtonElement>("button")?.focus();
}
