import { divisionLabel } from "./difficulty.ts";
import { setting } from './settingsService';
import {padBadge} from "./screenUI";
import matchConfirmMarkup from "./matchConfirm.html?raw";
import type { Fixture } from "./opponentSquads";
import {firstToFiveTargets} from "./matchRules";
import {
  selectableDivisions,
  preferredDivision,
  profiles,
  type Division,
} from "./difficulty";
export const settingsOptions = {
  difficulty: selectableDivisions,
  speed: [20, 10, 5],
  time: ["Day", "Evening", "Night"],
  weather: ["Sun", "Clouds", "Rain", "Snow"],
} as const;
export type MatchSettings = {
  difficulty: Division;
  speed: 5 | 10 | 20;
  time: "Day" | "Evening" | "Night";
  weather: "Sun" | "Clouds" | "Rain" | "Snow";
};
export const defaultSettings = (): MatchSettings => ({
  difficulty: preferredDivision(),
  speed: setting('halfSpeed'),
  time: "Day",
  weather: "Sun",
});
export const halfMinutesForSpeed: Record<MatchSettings["speed"], number> = {
  5: 5,
  10: 3.5,
  20: 2,
};
export const halfDurationLabel = (speed: MatchSettings["speed"]) =>
  `${halfMinutesForSpeed[speed]} min`;

export function matchConfirmDialog(
  fixture: Fixture,
  settings: MatchSettings,
  weatherLocked = false,
  targetScore?: number,
) {
  const template = document.createElement("template");
  template.innerHTML = matchConfirmMarkup;
  const dialog = template.content.querySelector("dialog")!;
  for (const badge of dialog.querySelectorAll<HTMLElement>("[data-legend-pad]")) {
    badge.innerHTML = padBadge(badge.dataset.legendPad!);
  }
  const option = template.content
    .querySelector<HTMLTemplateElement>("#match-setting-option")!
    .content.querySelector("button")!;

  for (const side of ["home", "away"] as const) {
    const club = dialog.querySelector(`[data-club="${side}"]`)!;
    club.querySelector("img")!.src = fixture[side].crest;
    club.querySelector("strong")!.textContent = fixture[side].name;
  }
  for (const group of dialog.querySelectorAll<HTMLElement>("[data-options]")) {
    const key = group.dataset.options as keyof MatchSettings;
    if (key === "speed" && targetScore) {
      const legend = group.closest("fieldset")?.querySelector("legend");
      if (legend) legend.textContent = "Win Condition";
      group.classList.add("goal-target-options");
      for (const target of firstToFiveTargets) {
        const button = option.cloneNode(true) as HTMLButtonElement;
        button.dataset.setting = "targetScore";
        button.value = String(target);
        button.textContent = `${target} GOALS`;
        button.setAttribute("aria-pressed", String(target === targetScore));
        group.append(button);
      }
      continue;
    }
    if (key === "weather" && weatherLocked) {
      group.textContent = "SNOWPOCALYPSE · Snow · 100% cover (locked)";
      continue;
    }
    for (const value of settingsOptions[key]) {
      const button = option.cloneNode(true) as HTMLButtonElement;
      button.dataset.setting = key;
      button.value = String(value);
      button.setAttribute("aria-pressed", String(settings[key] === value));
      if (typeof value === "number")
        button.textContent = halfDurationLabel(value);
      else if (key === "difficulty")
        button.textContent =
          divisionLabel(value);
      else button.textContent = value;
      group.append(button);
    }
  }
  dialog.querySelector(".lu-division-detail")!.textContent =
    profiles[settings.difficulty].label;
  return dialog;
}
