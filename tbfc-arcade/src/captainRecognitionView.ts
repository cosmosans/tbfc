import { createVibeReactionPlayer, prepareVibeReaction } from './vibeReactions';
import { readRenderPreferences } from "./renderModes.ts";
import { lineupPreviewSprite } from "./lineupPreviewSprite.ts";
import { animateVibeReward, vibeRewardMarkup } from "./vibeReward.ts";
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
  sprite?: (name: string) => string,
) {
  const entry = pendingRecognition(c);
  if (!entry || shell.querySelector("dialog[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "cc-recognition-dialog";
  dialog.setAttribute("aria-labelledby", "cc-recognition-title");
  let celebrating = false;
  let disposeVibe = () => {};
  let disposeReaction = () => {};
  const preferences = readRenderPreferences();
  const reduced =
    preferences.reducedMotion ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  dialog.classList.toggle("is-reduced-motion", reduced);
  dialog.classList.toggle("is-reduced-flashing", preferences.reducedFlashing);
  function render() {
    const selected = entry!.nominees.find(
        (n) => n.playerId === entry!.selected,
      ),
      awarded = entry!.status === "awarded";
    if (awarded && entry!.award) {
      const award = entry!.award;
      const winner = entry!.nominees.find(
        (n) => n.playerId === award.recipientId,
      )!;
      dialog.classList.add("is-celebrating");
      const stats = Object.entries(award.stats)
        .filter(([, value]) => value !== 0)
        .slice(0, 2)
        .map(([key, value]) => {
          const label = key.replace(/\b\w/g, (c) => c.toUpperCase());
          return `${value} ${value === 1 ? (({ Goals: "Goal", Assists: "Assist", Appearances: "Appearance", Tackles: "Tackle", Interceptions: "Interception", Shots: "Shot" } as Record<string, string>)[label] ?? label) : label}`;
        })
        .join(" · ");
      dialog.innerHTML = `<article><header><h1 id="cc-recognition-title">Player of the Match</h1></header><section class="cc-award-stage" aria-label="${esc(winner.name)} awarded Player of the Match"><div class="cc-award-character"><span class="cc-award-sprite" aria-label="${esc(winner.name)}" role="img"></span></div><div class="cc-award-info"><h2>${esc(winner.name)}</h2><b>${esc(award.category)}</b><p>${esc(stats)}</p></div>${vibeRewardMarkup(award.before, award.after)}</section></article><footer class="menu-legend controller-legend"><button data-recognition="back">${hint("Esc", "B")} Continue</button></footer>`;
      const target = dialog.querySelector<HTMLElement>(".cc-award-sprite")!;
      const url = sprite?.(winner.name);
      if (url) {
        target.style.backgroundImage = `url("${url}")`;
        void lineupPreviewSprite(url)
          .then((cropped) => {
            if (!target.isConnected) return;
            target.style.backgroundImage = `url("${cropped}")`;
            target.classList.add("is-cropped");
          })
          .catch(() => {});
      }
      disposeVibe();
      disposeReaction();
      const reaction = createVibeReactionPlayer(target, winner.name, { reduced });
      disposeReaction = reaction.dispose;
      const immediateReaction = award.after < 10 &&
        Math.floor((award.before - 1) / 3) === Math.floor((award.after - 1) / 3);
      if (immediateReaction) reaction.play(award.after);
      disposeVibe = animateVibeReward(
        dialog.querySelector(".vibe-reward")!,
        award.before,
        award.after,
        {
          delay: 850,
          sound: () => audio.xpFlame("rollover"),
          onComplete: score => { if (!immediateReaction) reaction.play(score); },
          fanfareHost: dialog.querySelector<HTMLElement>(
            ".cc-award-character",
          )!,
          reduced,
          reducedFlashing: preferences.reducedFlashing,
        },
      );
      return;
    }
    dialog.innerHTML = `<article><header><h1 id="cc-recognition-title">Player of the Match</h1><p style="color:white;"><strong>Who deserves some love tonight?</strong> Recognize a standout performer from the match.</p></header><div class="cc-recognition-cards">${
      entry!.nominees
        .map((n) => {
          const winner = awarded && n.playerId === entry!.award?.recipientId;
          return `<button data-recognition="select" data-player-id="${n.playerId}" aria-pressed="${n.playerId === entry!.selected}" ${awarded ? "disabled" : ""} class="cc-recognition-card ${awarded && !winner ? "is-dim" : ""} ${winner ? "is-winner" : ""}"><span class="cc-recognition-art">${portrait(n.name)}</span><strong>${esc(n.name)}</strong><b>${n.category}</b><span>${Object.entries(
            n.stats,
          )
            .filter(([, value]) => value !== 0)
            .slice(0, 2)
            // Normalize labels from older saved match breakdowns as well.
            .map(
              ([key, value]) =>
                [
                  (
                    {
                      "chances created": "Chances Created",
                      "completed passes": "Completed Passes",
                      "tackles won": "Tackles Won",
                    } as Record<string, string>
                  )[key.toLowerCase()] ?? key,
                  value,
                ] as const,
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
    }</div>${awarded ? `<section class="cc-recognition-result" aria-live="polite"><b>★ Player of the Match</b><h2>${esc(selected?.name ?? "")}</h2><p>${entry!.award!.adjustment ? `Vibe +${entry!.award!.adjustment}` : "Recognized · Vibe already at maximum"}${vibeLabel({ score: entry!.award!.before, events: [] }) !== entry!.award!.tier ? ` · ${vibeLabel({ score: entry!.award!.before, events: [] })} → ${entry!.award!.tier}` : ""}</p>${Array.from({ length: 12 }, (_, i) => `<i class="cc-recognition-particle" style="--i:${i}" aria-hidden="true"></i>`).join("")}</section>` : `<section class="cc-recognition-preview" aria-live="polite"><strong class="cc-recognition-author">${portrait(c.player)}<span>${esc(c.player)} · Team chat preview</span></strong><p>${selected ? esc(selected.message) : "Select a teammate to preview your shout-out."}</p></section>`}</article><footer class="menu-legend controller-legend"><button data-recognition="back">${hint("Esc", "B")} ${awarded ? "Continue" : "Back"}</button>${awarded ? "" : `<span>${hint("Arrows", "LS")} Move</span><span>${hint("Enter", "A")} Select</span><span>${hint("PgUp/PgDn", "RS")} Scroll</span><button data-recognition="skip">${hint("Y", "Y")} Skip</button><button data-recognition="award" ${selected ? "" : "disabled"}>${hint("Space", "Menu")} Confirm</button>`}</footer>`;
  }
  render();
  dialog.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "[data-recognition]",
    );
    if (!button || button.disabled) return;
    const action = button.dataset.recognition;
    if (celebrating && action !== "back") return;
    if (action === "select") {
      entry.selected = button.dataset.playerId;
      save();
      audio.menu("nav");
      render();
      dialog
        .querySelector<HTMLButtonElement>(
          `[data-player-id="${entry.selected}"]`,
        )
        ?.focus({ preventScroll: true });
    } else if (action === "award" && entry.selected) {
      if (confirmRecognition(c, entry.matchId, entry.selected)) {
        save();
        celebrating = true;
        // Decode the cue and crop the sprite before starting the reveal timeline.
        const winner = entry.nominees.find(
          (n) => n.playerId === entry.selected,
        );
        const spriteUrl = winner && sprite?.(winner.name);
        await Promise.all([
          audio.prepareVibePositive(),
          audio.prepareXpRollover(),
          winner && entry.award && entry.award.after < 10
            ? prepareVibeReaction(winner.name, entry.award.after)
            : Promise.resolve(),
          spriteUrl
            ? lineupPreviewSprite(spriteUrl).catch(() => {})
            : Promise.resolve(),
        ]);
        if (!dialog.open) return;
        if (!reduced) {
          const cards = dialog.querySelector(".cc-recognition-cards");
          await cards
            ?.animate(
              [{ opacity: 1 }, { opacity: 0, transform: "translateY(8px)" }],
              { duration: 160, fill: "forwards" },
            )
            .finished.catch(() => {});
        }
        if (!dialog.open) return;
        audio.vibePositive();
        render();
        dialog
          .querySelector<HTMLButtonElement>('[data-recognition="back"]')
          ?.focus({ preventScroll: true });
      }
    } else if (action === "skip") {
      skipRecognition(c, entry.matchId);
      save();
      dialog.close();
    } else if (action === "back") dialog.close();
  });
  dialog.addEventListener("keydown", (event) => {
    const action =
      event.key.toLowerCase() === "y"
        ? "skip"
        : event.code === "Space"
          ? "award"
          : null;
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat)
      dialog
        .querySelector<HTMLButtonElement>(`[data-recognition="${action}"]`)
        ?.click();
  });
  dialog.onclose = () => {
    disposeVibe();
    disposeReaction();
    dialog.remove();
    if (entry.status !== "pending") onDone();
  };
  shell.append(dialog);
  dialog.showModal();
  dialog
    .querySelector<HTMLButtonElement>("button")
    ?.focus({ preventScroll: true });
}
