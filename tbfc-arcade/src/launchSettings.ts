import { settingsControlsGuide } from "./settingsControlsGuide";
import {
  optionHint,
  selectedOptionHint,
  mountOptionHints,
} from "./settingsOptionDescriptions";
import { cameraPickerMarkup, mountCameraPreview } from "./cameraPreview";
import controllerIcon from "./art/side-controller.png?url";
import { playerColor } from "./sideSelect";
import { divisionLabel } from "./difficulty.ts";
import {
  settingsCategories,
  settingsDefinitions,
  type SettingId,
  type SettingsCategory,
} from "./settingsRegistry";
import { setting, setSetting, resetSettings } from "./settingsService";
import { readPlayerControlMode, setPlayerControlMode } from "./shootingMode";
import {
  preferredDivision,
  rememberDivision,
  selectableDivisions,
} from "./difficulty";
import {
  cameraOptions,
  readCamera,
  saveCamera,
  type CameraId,
} from "./matchCamera";
import {
  readRenderPreferences,
  saveRenderPreferences,
  defaultRenderPreferences,
} from "./renderModes";
import {
  mountRenderModeSettings,
  renderModeSettingsMarkup,
} from "./renderModeSettings";
import { padBadge } from "./screenUI";
import type { MenuMusic } from "./menuMusic";
import css from "./launchSettings.css?inline";

const cursorSpeedLabel = (value: number) =>
  ["SLOWER", "SLOW", "NORMAL", "FASTER", "FAST"][
    Math.max(0, Math.min(4, Math.floor((value - 800) / 320)))
  ];
const row = (id: string, label: string, value: string, description: string) =>
  `<button type="button" class="settings-row" data-setting="${id}" data-description="${description}"><span>${label}</span><b>${value}</b></button>`;
const optionRow = (
  id: string,
  label: string,
  values: readonly string[],
  selected: string,
  description: string,
) =>
  `<fieldset class="settings-options" data-description="${description}"><legend>${label}</legend><div role="radiogroup" aria-label="${label}">${values.map((value, i) => `<button role="radio" aria-checked="${value === selected}" data-setting="${id}" data-value-index="${i}" ${optionHint(id, i, value, description)}>${value}</button>`).join("")}</div>${selectedOptionHint(id, values.indexOf(selected), selected, description)}</fieldset>`;
const action = (id: string, label: string, description: string) =>
  row(id, label, "→", description);
export function launchSettingsMarkup() {
  return `<style>${css}</style><div class="settings-panel"><header class="settings-header"><h1 id="menu-title">Settings</h1></header><nav class="settings-tabbar" aria-label="Settings navigation"><button class="settings-bumper" data-tab-step="-1" aria-label="Previous Settings category">${padBadge("LB")}</button><div class="settings-tabs" role="tablist" aria-label="Settings categories"></div><button class="settings-bumper" data-tab-step="1" aria-label="Next Settings category">${padBadge("RB")}</button></nav><section class="settings-body" role="tabpanel" id="settings-category-panel"></section><div class="settings-reset"><span data-settings-notice role="status"></span></div><section class="settings-confirm tb-confirm" role="alertdialog" aria-modal="true" aria-label="Confirm settings change" hidden></section></div>`;
}
export function mountLaunchSettings(
  shell: HTMLElement,
  music: MenuMusic,
  developerButton: string,
) {
  const tabs = shell.querySelector<HTMLElement>(".settings-tabs")!;
  const body = shell.querySelector<HTMLElement>(".settings-body")!;
  const confirm = shell.querySelector<HTMLElement>(".settings-confirm")!;
  const resize = () => {
    const frame = document.querySelector("main");
    const width = frame?.clientWidth || innerWidth;
    const height = frame?.clientHeight || innerHeight;
    // Keep the established 4K density; shrink the whole layout on laptops.
    const scale = Math.min(1.5, width / 1600, height / 900);
    shell.style.setProperty("--settings-ui-scale", String(scale));
    shell.style.setProperty(
      "--settings-stack-height",
      `${(height * 0.9) / scale}px`,
    );
  };
  resize();
  window.addEventListener("resize", resize);
  let category: SettingsCategory = "gameplay";
  try {
    const stored = localStorage.getItem("tbfc-settings-tab");
    const saved = stored === "display" ? "graphics" : stored;
    if (settingsCategories.includes(saved as SettingsCategory))
      category = saved as SettingsCategory;
  } catch {}
  let retro: ReturnType<typeof mountRenderModeSettings> | undefined;
  let confirmAction: (() => void) | undefined;
  let revertDisplay: (() => void) | undefined;
  let countdown = 0,
    timer = 0;
  let disposeCameraPreview: (() => void) | undefined;
  let disposed = false;
  let volumeEdit:
    | { key: SettingId; initial: number; value: number }
    | undefined;
  let volumeTime = 0,
    scrollTime = 0;
  const notice = (text: string) => {
    shell.querySelector("[data-settings-notice]")!.textContent = text;
  };
  function genericRows() {
    return (Object.keys(settingsDefinitions) as SettingId[])
      .filter((key) => settingsDefinitions[key].category === category)
      .sort(
        (a, b) => Number(b === "muteUnfocused") - Number(a === "muteUnfocused"),
      )
      .map((key) => {
        const def = settingsDefinitions[key];
        const index = (def.values as readonly unknown[]).indexOf(setting(key));
        return key.endsWith("Volume") || key === "cursorSpeed"
          ? `<div class="settings-volume" role="button" tabindex="0" aria-label="Adjust ${def.label}" data-volume-box="${key}" data-cursor-action data-description="${def.description}"><span style="font-weight:bold;">${def.label}</span><output>${key === "cursorSpeed" ? cursorSpeedLabel(Number(setting(key))) : `${setting(key)}%`}</output><input aria-label="${def.label}" type="range" min="${key === "cursorSpeed" ? 800 : 0}" max="${key === "cursorSpeed" ? 2400 : 100}" step="1" value="${setting(key)}" data-volume="${key}" style="--volume-fill:${key === "cursorSpeed" ? (Number(setting(key)) - 800) / 16 : setting(key)}%"></div>`
          : `<fieldset class="settings-options" data-description="${def.description} Applies: ${def.policy.toLowerCase()}."><legend>${def.label}</legend><div role="radiogroup" aria-label="${def.label}">${def.values.map((value, i) => `<button role="radio" aria-checked="${value === setting(key)}" data-setting="${key}" data-value-index="${i}" ${optionHint(key, i, def.labels[i], def.description)}>${def.labels[i]}</button>`).join("")}</div>${selectedOptionHint(key, index, def.labels[index], def.description)}</fieldset>`;
      })
      .join("");
  }
  function paint(focus = false) {
    disposeCameraPreview?.();
    retro?.dispose();
    retro = undefined;
    tabs.innerHTML = settingsCategories
      .map(
        (id) =>
          `<button role="tab" id="settings-tab-${id}" aria-controls="settings-category-panel" aria-selected="${id === category}" data-category="${id}">${id.toUpperCase()}</button>`,
      )
      .join("");
    body.setAttribute("aria-labelledby", `settings-tab-${category}`);
    shell.dataset.settingsCategory = category;
    body.innerHTML = genericRows();
    if (category === "gameplay")
      body.insertAdjacentHTML("afterbegin", cameraPickerMarkup());
    if (category === "gameplay")
      disposeCameraPreview = mountCameraPreview(shell);
    if (category === "controls")
      body.innerHTML =
        `<fieldset class="settings-options settings-player-defaults"><legend>Default control style</legend><div class="settings-player-grid">${Array.from(
          { length: 4 },
          (_, i) => {
            const player = i + 1,
              mode =
                readPlayerControlMode(player) === "arcade"
                  ? "Arcade"
                  : "Classic";
            return `<div class="settings-player-card"><span class="settings-player-badge" style="--player-color:${playerColor(player)}">P${player}</span><img src="${controllerIcon}" alt=""><span class="settings-controller-light" data-controller-status="${player - 1}" role="img" aria-label="Controller disconnected" title="Controller disconnected"></span><button type="button" data-setting="style-${player}" aria-label="Player ${player} control style: ${mode}. Press to change." data-description="Player ${player}: Arcade uses automatic power; Classic preserves manual timing and power. Press A to switch. Applies when this player joins a new match.">${mode}</button></div>`;
          },
        ).join(
          "",
        )}</div><small>Arcade uses automatic power. Classic preserves manual timing and power. Press A to change a player’s default for new matches.</small></fieldset>` +
        genericRows() +
        settingsControlsGuide();
    if (category === "graphics") {
      body.insertAdjacentHTML(
        "beforeend",
        '<div class="settings-retro">' + renderModeSettingsMarkup() + "</div>",
      );
      const host = body.querySelector<HTMLElement>(".settings-retro")!;
      const preview = host.querySelector(".display-showcase")!;
      const left = document.createElement("div");
      left.className = "settings-render-column";
      preview.replaceWith(left);
      left.insertAdjacentHTML(
        "afterbegin",
        '<header class="retro-intro"><h3>RETRO EFFECTS</h3><p>Click the preview below to cycle through different vintage render styles.</p></header>',
      );
      left.append(preview);
      left.insertAdjacentHTML(
        "beforeend",
        document.fullscreenEnabled
          ? action(
              "fullscreen",
              document.fullscreenElement
                ? "Leave fullscreen"
                : "Enter fullscreen",
              "Browser fullscreen. A 15-second confirmation restores the previous display state unless you keep the change.",
            )
          : '<p class="settings-note">Fullscreen is unavailable in this browser. Window size follows your browser window.</p>',
      );
      const scale = body
        .querySelector<HTMLElement>('[data-setting="renderScale"]')!
        .closest("fieldset")!;
      const panel = host.querySelector(".display-panel")!;
      const column = document.createElement("div");
      column.className = "settings-render-column";
      panel.replaceWith(column);
      column.append(panel, scale);
      scale.insertAdjacentHTML(
        "afterend",
        '<p class="settings-note" data-scale-note hidden>This retro mode uses its own pixel resolution. Your world render scale is saved for other modes.</p>',
      );
      retro = mountRenderModeSettings(host);
      renderChanged();
    }
    if (category === "audio")
      body.insertAdjacentHTML(
        "afterbegin",
        optionRow(
          "music",
          "Music",
          ["OFF", "ON"],
          music.musicEnabled ? "ON" : "OFF",
          "Menu and interval music. Applies immediately; your choice is saved.",
        ) +
          optionRow(
            "sound",
            "Sound effects",
            ["OFF", "ON"],
            music.soundEnabled ? "ON" : "OFF",
            "Gameplay, stadium and menu sound effects through the existing sound channel. Applies immediately.",
          ),
      );
    if (category === "accessibility") {
      const p = readRenderPreferences();
      body.insertAdjacentHTML(
        "beforeend",
        optionRow(
          "motion",
          "Reduce display motion",
          ["OFF", "ON"],
          p.reducedMotion ? "ON" : "OFF",
          "Disables animated retro distortion and tracking lines. System reduced motion is always respected. This currently applies to display effects.",
        ) +
          optionRow(
            "noise",
            "Reduce display noise",
            ["OFF", "ON"],
            p.reducedFlashing ? "ON" : "OFF",
            "Disables retro grain and tracking sweeps. This currently applies to retro display effects.",
          ),
      );
    }
    if (category === "system")
      body.innerHTML =
        '<section class="settings-info"><h2>TBFC Arcade · Browser build</h2><p>Three.js WebGL renderer · Device-local preferences</p><p>Career progression and Challenges are separate from settings resets.</p></section>' +
        action(
          "diagnostics",
          "Copy diagnostics",
          "Copies browser, viewport and selected presentation settings. Does not include career saves or player data.",
        ) +
        action(
          "safe",
          "Restore safe graphics",
          "Returns to Clean at 100% world render scale and disables the FPS overlay.",
        ) +
        action(
          "reset-all",
          "Reset all supported settings",
          "Resets the settings available on this screen. Career saves, attributes, XP and Challenges are never deleted.",
        ) +
        developerButton +
        '<button class="settings-row" data-action="changeLog">Change log <b>→</b></button>';
    body.scrollTop = 0;
    tabs
      .querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (focus)
      (
        body.querySelector<HTMLButtonElement>("button:enabled") ??
        tabs.querySelector<HTMLButtonElement>('[aria-selected="true"]')
      )?.focus({ preventScroll: true });
    updateInput();
  }
  function dismiss() {
    if (volumeEdit) {
      setSetting(volumeEdit.key, volumeEdit.initial as never);
      volumeEdit = undefined;
      paint(true);
      notice("Adjustment cancelled.");
      return true;
    }
    if (confirm.hidden) return false;
    clearInterval(timer);
    const revert = revertDisplay;
    revertDisplay = undefined;
    revert?.();
    confirmAction = undefined;
    confirm.hidden = true;
    body.inert = false;
    tabs.parentElement!.inert = false;
    if (!disposed) paint(true);
    return true;
  }
  function ask(text: string, run: () => void) {
    confirmAction = run;
    confirm.hidden = false;
    body.inert = true;
    tabs.parentElement!.inert = true;
    confirm.innerHTML = `<h2>Confirm change</h2><p>${text}</p><div class="tb-confirm-actions"><button data-setting="cancel">Cancel</button><button data-confirm-primary data-setting="confirm">Confirm</button></div>`;
    confirm.querySelector<HTMLButtonElement>("button")!.focus();
  }
  function reset(categoryToReset?: SettingsCategory) {
    resetSettings(categoryToReset);
    if (!categoryToReset || categoryToReset === "gameplay") {
      rememberDivision("liga404");
      saveCamera("sideline");
    }
    if (!categoryToReset || categoryToReset === "controls")
      for (let i = 1; i <= 4; i++) setPlayerControlMode(i, "arcade");
    if (!categoryToReset) saveRenderPreferences(defaultRenderPreferences());
    else if (categoryToReset === "graphics") {
      const p = readRenderPreferences();
      saveRenderPreferences({
        ...p,
        mode: "clean",
        intensity: 0.7,
        overrides: {},
      });
    } else if (categoryToReset === "accessibility") {
      const p = readRenderPreferences();
      saveRenderPreferences({
        ...p,
        reducedMotion: false,
        reducedFlashing: false,
      });
    }
    if (!categoryToReset || categoryToReset === "audio") {
      if (!music.musicEnabled) music.toggleMusic();
      if (!music.soundEnabled) music.toggleSound();
    }
    notice("Preferences reset. Progression preserved.");
  }
  async function change(id: string, direction = 1, valueIndex?: number) {
    const cycle = <T>(options: readonly T[], current: T) =>
      options[
        (options.indexOf(current) + direction + options.length) % options.length
      ];
    if (id === "cancel") {
      dismiss();
      return;
    }
    if (id === "confirm") {
      const run = confirmAction;
      revertDisplay = undefined;
      dismiss();
      run?.();
      paint(true);
      return;
    }
    if (!confirm.hidden) return;
    if (id in settingsDefinitions) {
      const key = id as SettingId;
      const def = settingsDefinitions[key];
      const saved = setSetting(
        key,
        (valueIndex === undefined
          ? cycle(def.values as readonly SettingsValuesUnion[], setting(key))
          : def.values[valueIndex]) as never,
      );
      notice(
        saved ? "Saved" : "Storage unavailable · applied for this session",
      );
    } else if (id === "difficulty")
      rememberDivision(
        valueIndex === undefined
          ? cycle(selectableDivisions, preferredDivision())
          : selectableDivisions[valueIndex],
      );
    else if (id === "camera")
      saveCamera(
        (valueIndex === undefined
          ? cycle(
              cameraOptions
                .filter((c) => c.id !== "spectator")
                .map((c) => c.id),
              readCamera(false),
            )
          : cameraOptions.filter((c) => c.id !== "spectator")[valueIndex]
              .id) as CameraId,
      );
    else if (id.startsWith("style-")) {
      const i = Number(id.slice(6));
      setPlayerControlMode(
        i,
        valueIndex === undefined
          ? readPlayerControlMode(i) === "arcade"
            ? "simulation"
            : "arcade"
          : valueIndex === 0
            ? "arcade"
            : "simulation",
      );
    } else if (id === "music") {
      if (valueIndex === undefined || music.musicEnabled !== (valueIndex === 1))
        music.toggleMusic();
    } else if (id === "sound") {
      if (valueIndex === undefined || music.soundEnabled !== (valueIndex === 1))
        music.toggleSound();
    } else if (id === "motion" || id === "noise") {
      const p = readRenderPreferences();
      const key = id === "motion" ? "reducedMotion" : "reducedFlashing";
      saveRenderPreferences({
        ...p,
        [key]: valueIndex === undefined ? !p[key] : valueIndex === 1,
      });
    } else if (id === "reset-category" || id === "reset-all") {
      ask(
        `Restore ${id === "reset-all" ? "all supported preferences" : category + " preferences"} to defaults?`,
        () => reset(id === "reset-all" ? undefined : category),
      );
      return;
    } else if (id === "safe") {
      setSetting("renderScale", 1);
      saveRenderPreferences({ ...readRenderPreferences(), mode: "clean" });
      notice("Safe graphics restored.");
    } else if (id === "diagnostics") {
      try {
        await navigator.clipboard.writeText(
          JSON.stringify(
            {
              app: "TBFC Arcade",
              platform: "browser",
              userAgent: navigator.userAgent,
              viewport: [innerWidth, innerHeight],
              dpr: devicePixelRatio,
              renderMode: readRenderPreferences().mode,
              renderScale: setting("renderScale"),
            },
            null,
            2,
          ),
        );
        notice("Diagnostics copied.");
      } catch {
        notice("Clipboard unavailable in this browser.");
      }
      return;
    } else if (id === "fullscreen") {
      const previous = !!document.fullscreenElement;
      try {
        if (previous) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        notice("Fullscreen was not available.");
        return;
      }
      const revert = () => {
        if (previous && !document.fullscreenElement)
          void document.documentElement
            .requestFullscreen()
            .catch(() =>
              notice(
                "Use your browser fullscreen control to restore the previous state.",
              ),
            );
        else if (!previous && document.fullscreenElement)
          void document.exitFullscreen().catch(() => {});
      };
      if (disposed) {
        revert();
        return;
      }
      ask("Keep this display change? Reverting in 15 seconds.", () =>
        notice("Display change kept."),
      );
      revertDisplay = revert;
      countdown = 15;
      timer = window.setInterval(() => {
        countdown--;
        confirm.querySelector("p")!.textContent =
          `Keep this display change? Reverting in ${countdown} seconds.`;
        if (countdown <= 0) dismiss();
      }, 1000);
      return;
    } else return;
    paint();
    body
      .querySelector<HTMLButtonElement>(`[data-setting="${id}"]`)
      ?.focus({ preventScroll: true });
  }
  type SettingsValuesUnion = string | number | boolean;
  const click = (event: MouseEvent) => {
    const el = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-setting],[data-category],[data-tab-step],[data-volume-box]",
    );
    if (!el) return;
    event.stopPropagation();
    if (el.dataset.volumeBox) {
      if ((event.target as HTMLElement).matches("input")) return;
      beginVolume(el.dataset.volumeBox as SettingId);
      return;
    }
    if (el.dataset.tabStep) {
      step(Number(el.dataset.tabStep));
      return;
    }
    if (el.dataset.category) {
      if (!confirm.hidden) return;
      category = el.dataset.category as SettingsCategory;
      rememberTab();
      paint(true);
    } else
      void change(
        el.dataset.setting!,
        1,
        el.dataset.valueIndex === undefined
          ? undefined
          : Number(el.dataset.valueIndex),
      );
  };
  function rememberTab() {
    try {
      localStorage.setItem("tbfc-settings-tab", category);
    } catch {}
  }
  function step(direction: number) {
    if (!confirm.hidden) return;
    volumeEdit = undefined;
    category =
      settingsCategories[
        (settingsCategories.indexOf(category) +
          direction +
          settingsCategories.length) %
          settingsCategories.length
      ];
    rememberTab();
    paint(true);
  }
  const keys = (event: KeyboardEvent) => {
    if (event.key === "Backspace" && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat && confirm.hidden) void change("reset-category");
      return;
    }
    const box = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-volume-box]",
    );
    if (box && event.target === box && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      beginVolume(box.dataset.volumeBox as SettingId);
      return;
    }
    if (["[", "]", "PageUp", "PageDown"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      step(event.key === "[" || event.key === "PageUp" ? -1 : 1);
    }
  };
  const renderChanged = () => {
    if (category !== "graphics") return;
    const fixed = ["console-16bit", "pocket-retro"].includes(
      readRenderPreferences().mode,
    );
    const scale = body
      .querySelector('[data-setting="renderScale"]')
      ?.closest("fieldset");
    if (scale) {
      scale.disabled = fixed;
      body.querySelector<HTMLElement>("[data-scale-note]")!.hidden = !fixed;
      scale.title = fixed
        ? "Overridden by this mode’s fixed pixel resolution"
        : "";
    }
  };
  function updateInput() {
    const lights = body.querySelectorAll<HTMLElement>(
      "[data-controller-status]",
    );
    if (!lights.length) return;
    let pads: (Gamepad | null)[] = [];
    try {
      pads = Array.from(navigator.getGamepads?.() ?? []);
    } catch {}
    const guide = body.querySelector<HTMLElement>(".settings-controls-guide");
    const connectedInput = pads.some((pad) => pad?.connected);
    if (
      guide &&
      guide.dataset.input !== (connectedInput ? "controller" : "keyboard")
    ) {
      const scroll = body.scrollTop;
      guide.outerHTML = settingsControlsGuide(connectedInput);
      body.scrollTop = scroll;
    }
    lights.forEach((light) => {
      const pad = pads[Number(light.dataset.controllerStatus)];
      const connected = !!pad?.connected;
      light.classList.toggle("is-connected", connected);
      const active =
        connected &&
        !!pad &&
        (pad.buttons.some((button) => button.pressed || button.value > 0.15) ||
          pad.axes.some((axis) => Math.abs(axis) > 0.2));
      const badge = light
        .closest(".settings-player-card")
        ?.querySelector(".settings-player-badge");
      badge?.classList.toggle(
        "is-input-active",
        active && !readRenderPreferences().reducedMotion,
      );
      const label = connected
        ? "Controller connected"
        : "Controller disconnected";
      light.setAttribute("aria-label", label);
      light.title = label;
    });
  }
  function beginVolume(key: SettingId) {
    if (volumeEdit?.key === key) {
      finishVolume();
      return;
    }
    volumeEdit = {
      key,
      initial: Number(setting(key)),
      value: Number(setting(key)),
    };
    volumeTime = performance.now();
    body
      .querySelectorAll(".settings-volume")
      .forEach((el) =>
        el.classList.toggle(
          "is-adjusting",
          (el as HTMLElement).dataset.volumeBox === key,
        ),
      );
  }
  function finishVolume() {
    if (!volumeEdit) return false;
    volumeEdit = undefined;
    body.querySelector(".is-adjusting")?.classList.remove("is-adjusting");
    notice("Saved.");
    return true;
  }
  let resetHeld = false;
  function controller(pad: Gamepad | undefined, now: number) {
    const resetPressed = !!pad?.buttons[3]?.pressed;
    if (resetPressed && !resetHeld && confirm.hidden) {
      finishVolume();
      void change("reset-category");
    }
    resetHeld = resetPressed;
    const scrollDt = scrollTime
      ? Math.min(0.05, Math.max(0, (now - scrollTime) / 1000))
      : 1 / 60;
    scrollTime = now;
    if (confirm.hidden && pad) {
      const y = pad.axes[3] || 0;
      const amount = Math.max(0, (Math.abs(y) - 0.18) / 0.82);
      if (amount > 0)
        body.scrollTop +=
          Math.sign(y) * amount ** 1.5 * body.clientHeight * 3 * scrollDt;
    }
    if (!volumeEdit) return false;
    const dt = Math.min(0.05, Math.max(0, (now - volumeTime) / 1000));
    volumeTime = now;
    if (!pad) return true;
    const x = pad.buttons[14]?.pressed
      ? -1
      : pad.buttons[15]?.pressed
        ? 1
        : pad.axes[0] || 0;
    if (Math.abs(x) > 0.18) {
      const cursorSpeed = volumeEdit.key === "cursorSpeed";
      const min = cursorSpeed ? 800 : 0,
        max = cursorSpeed ? 2400 : 100,
        step = 1;
      volumeEdit.value = Math.max(
        min,
        Math.min(
          max,
          volumeEdit.value +
            ((Math.sign(x) * (Math.abs(x) - 0.18)) / 0.82) *
              (max - min) *
              0.45 *
              dt,
        ),
      );
      const value = min + Math.round((volumeEdit.value - min) / step) * step;
      if (value !== setting(volumeEdit.key)) {
        setSetting(volumeEdit.key, value as never);
        const el = body.querySelector(`[data-volume-box="${volumeEdit.key}"]`)!;
        const output = el.querySelector("output");
        if (output)
          output.textContent = cursorSpeed
            ? cursorSpeedLabel(value)
            : `${value}%`;
        el.querySelector("input")!.value = String(value);
        el.querySelector("input")!.style.setProperty(
          "--volume-fill",
          `${((value - min) / (max - min)) * 100}%`,
        );
      }
    }
    return true;
  }
  const volumeInput = (event: Event) => {
    const input = event.target as HTMLInputElement;
    if (!input.dataset.volume) return;
    input.style.setProperty(
      "--volume-fill",
      `${((Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100}%`,
    );
    const saved = setSetting(
      input.dataset.volume as SettingId,
      Number(input.value) as never,
    );
    const output = input.parentElement!.querySelector("output");
    if (output)
      output.textContent =
        input.dataset.volume === "cursorSpeed"
          ? cursorSpeedLabel(Number(input.value))
          : `${input.value}%`;
    notice(saved ? "Saved" : "Storage unavailable · applied for this session");
  };
  shell.addEventListener("input", volumeInput);
  const inputTimer = window.setInterval(updateInput, 100);
  shell.addEventListener("click", click);
  shell.addEventListener("keydown", keys);
  window.addEventListener("tbfc-render-change", renderChanged);
  const disposeOptionHints = mountOptionHints(shell);
  paint();
  return {
    step,
    dismiss,
    controller,
    finishVolume,
    surface: () => (confirm.hidden ? shell : confirm),
    compare: (active: boolean) => retro?.compare(active),
    adjust(direction: number) {
      if (!confirm.hidden) return;
      const range = document.activeElement as HTMLInputElement;
      if (range?.dataset.volume) {
        range.value = String(
          Math.max(
            Number(range.min),
            Math.min(
              Number(range.max),
              Number(range.value) + direction * Number(range.step),
            ),
          ),
        );
        range.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      const el = document.activeElement as HTMLElement;
      if (el?.dataset.setting) void change(el.dataset.setting, direction);
      else retro?.adjust(direction);
    },
    dispose() {
      disposed = true;
      disposeOptionHints();
      disposeCameraPreview?.();
      window.removeEventListener("resize", resize);
      shell.removeEventListener("input", volumeInput);
      dismiss();
      retro?.dispose();
      clearInterval(inputTimer);
      shell.removeEventListener("click", click);
      shell.removeEventListener("keydown", keys);
      window.removeEventListener("tbfc-render-change", renderChanged);
    },
  };
}
