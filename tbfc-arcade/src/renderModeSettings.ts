import { optionHint, selectedOptionHint } from "./settingsOptionDescriptions";
import {
  readRenderPreferences,
  renderModes,
  saveRenderPreferences,
  type RenderEffects,
} from "./renderModes";
import { mountRenderModePreview } from "./renderModePreview";
import { padBadge } from "./screenUI";
import css from "./renderModeSettings.css?inline";

const labels: Record<keyof RenderEffects, string> = {
  trackingLine: "Tracking line strength",
  resolution: "Pixel resolution",
  precision: "Color depth",
  dithering: "Ordered dithering",
  scanlines: "Scanline strength",
  glow: "Phosphor glow",
  curvature: "Curved glass",
  vignette: "Edge shading",
  mask: "RGB phosphor mask",
  grain: "Tape grain",
  bleed: "Color bleed",
  softness: "Image softness",
  distortion: "Signal drift",
  grid: "LCD pixel grid",
  palette: "Pocket palette",
};
const ranges: Partial<Record<keyof RenderEffects, number[]>> = {
  trackingLine: [0, 0.5, 1],
  resolution: [180, 240, 360, 480],
  precision: [4, 5],
  palette: [0, 1, 2],
  scanlines: [0, 0.1, 0.22, 0.35, 0.5],
  glow: [0, 0.1, 0.2, 0.4, 0.6],
  curvature: [0, 0.025, 0.055, 0.085, 0.12],
  vignette: [0, 0.1, 0.16, 0.3, 0.5],
  grain: [0, 0.015, 0.035, 0.06, 0.1],
  bleed: [0, 0.25, 0.5, 0.75, 1],
  softness: [0, 0.15, 0.3, 0.6, 1],
  distortion: [0, 0.15, 0.3, 0.6, 1],
  grid: [0, 0.06, 0.12, 0.24, 0.4],
};
export function renderModeSettingsMarkup() {
  return `<style>${css}</style><header class="display-header"><div><small>MAKE IT YOUR ARCADE</small><h1 id="menu-title">Settings</h1></div><span class="display-save">SAVED AUTOMATICALLY</span></header><div class="display-layout"><section class="display-showcase" aria-label="Live render mode preview"><div class="display-signal"><span class="signal-dot"></span><span data-preview-status>MATCH LIVE FEED</span><span>WORLD ONLY · CRISP HUD</span></div><div class="display-glass" aria-label="Live match render preview"><video class="display-match-preview" muted autoplay playsinline aria-label="Live match with selected render effects"></video><span class="display-preview-placeholder">CONNECTING TO MATCH…</span><i></i><i></i><i></i><i></i></div><div class="display-caption"><small data-render-era></small><h2 data-render-title></h2><p data-render-description></p><div class="display-dots" aria-hidden="true"></div><p class="pocket-legend" hidden>▲ HOME &nbsp; □ AWAY &nbsp; K KEEPER &nbsp; R REFEREE</p></div></section><section class="display-panel" aria-label="Display settings"><div class="display-section-label">01 / RENDER MODE</div><div data-render-controls></div><div class="display-section-label">02 / COMFORT</div><div data-render-comfort></div><div class="display-section-label">03 / SOUND & MORE</div><nav class="display-existing" aria-label="Other settings"></nav></section></div>`;
}
export function mountRenderModeSettings(shell: HTMLElement) {
  let preferences = readRenderPreferences(),
    advanced = false,
    compare = false;
  const captureResult = document.createElement("div");
  let devExpanded = false;
  const controls = shell.querySelector<HTMLElement>("[data-render-controls]")!;
  const comfort = shell.querySelector<HTMLElement>("[data-render-comfort]")!;
  function button(action: string, label: string, value = "", extra = "") {
    return `<button type="button" data-render-action="${action}" ${extra}><span>${label}</span><b>${value}</b></button>`;
  }
  function choices(
    action: string,
    label: string,
    values: readonly (number | boolean)[],
    selected: number | boolean,
    names?: string[],
  ) {
    const optionLabels = values.map((value, i) => names?.[i] ?? (typeof value === "boolean" ? (value ? "ON" : "OFF") : `${Math.round(value * 100)}%`));
    const selectedIndex = values.indexOf(selected);
    return `<fieldset class="settings-options render-options"><legend>${label}</legend><div role="radiogroup" aria-label="${label}">${values.map((value, i) => `<button type="button" role="radio" aria-checked="${value === selected}" data-render-action="${action}" data-render-choice="${i}" ${optionHint(action, i, optionLabels[i], label)}>${optionLabels[i]}</button>`).join("")}</div>${selectedIndex < 0 ? '' : selectedOptionHint(action, selectedIndex, optionLabels[selectedIndex], label)}</fieldset>`;
  }
  function paint() {
    devExpanded =
      shell.querySelector<HTMLDetailsElement>(".display-dev")?.open ??
      devExpanded;
    const mode = renderModes.find((m) => m.id === preferences.mode)!;
    const effects = { ...mode.defaults, ...preferences.overrides[mode.id] };
    shell.querySelector("[data-render-era]")!.textContent = mode.era;
    shell.querySelector("[data-render-title]")!.textContent = mode.name;
    shell.querySelector("[data-render-description]")!.textContent =
      mode.description;
    shell.querySelector(".display-dots")!.innerHTML = renderModes
      .map((m) => `<i class="${m.id === mode.id ? "active" : ""}"></i>`)
      .join("");
    (shell.querySelector(".pocket-legend") as HTMLElement).hidden =
      mode.id !== "pocket-retro";
    shell.dataset.renderMode = mode.id;
    controls.innerHTML =
      button(
        "mode",
        "‹ &nbsp; Render mode",
        mode.name + " &nbsp; ›",
        'aria-label="Render mode: ' +
          mode.name +
          '. Use left and right to change"',
      ) +
      (mode.id !== "clean"
        ? (mode.id === "console-16bit"
            ? ""
            : choices(
                "intensity",
                "Effect intensity",
                [0.35, 0.7, 1],
                preferences.intensity,
                ["SUBTLE", "STANDARD", "AUTHENTIC"],
              )) +
          button(
            "advanced",
            "Fine tune",
            advanced ? "−" : "+",
            `aria-expanded="${advanced}"`,
          )
        : '<p class="display-note">Original rendering. No retro effects.</p>') +
      (advanced && mode.id !== "clean"
        ? '<div class="display-advanced">' +
          mode.controls
            .map((key) => {
              const v = effects[key];
              const value =
                typeof v === "boolean"
                  ? v
                    ? "ON"
                    : "OFF"
                  : key === "resolution"
                    ? `${v}p`
                    : key === "precision"
                      ? `${v} BITS / RGB`
                      : key === "palette"
                        ? ["GREEN", "AMBER", "SILVER"][v]
                        : `${Math.round(v * 100)}%`;
              const options =
                typeof v === "boolean" ? [true, false] : ranges[key]!;
              if (options.length <= 4)
                return choices(
                  key,
                  labels[key],
                  options,
                  v,
                  key === "resolution"
                    ? options.map((n) => `${n}p`)
                    : key === "precision"
                      ? options.map((n) => `${n} BITS`)
                      : key === "palette"
                        ? ["GREEN", "AMBER", "SILVER"]
                        : undefined,
                );
              return button(key, labels[key], value);
            })
            .join("") +
          "</div>"
        : "") +
      '<div class="display-actions">' +
      button(
        "compare",
        `${padBadge("X")} Hold: Clean`,
        "",
        'aria-label="Hold to compare with Clean"',
      ) +
      button("reset", "Reset mode") +
      button("clean", "Use Clean") +
      "</div>" +
      (import.meta.env.DEV
        ? '<details class="display-dev"><summary>Developer comparison</summary>' +
          button("capture", "Capture six modes & profile") +
          '<p class="display-note">Same scene and camera. Includes synchronized render timings, not gameplay FPS.</p><div data-render-capture></div></details>'
        : "");
    const dev = shell.querySelector<HTMLDetailsElement>(".display-dev");
    if (dev) {
      dev.open = devExpanded;
      dev.querySelector("[data-render-capture]")!.replaceWith(captureResult);
      captureResult.dataset.renderCapture = "";
    }
    comfort.innerHTML =
      button(
        "motion",
        "Reduce display motion",
        preferences.reducedMotion ? "ON" : "SYSTEM",
        `aria-pressed="${preferences.reducedMotion}"`,
      ) +
      button(
        "flashing",
        "Reduce display noise",
        preferences.reducedFlashing ? "ON" : "OFF",
        `aria-pressed="${preferences.reducedFlashing}"`,
      ) +
      '<p class="display-note">System reduced motion is always respected. No CRT flicker or flashing effects.</p>';
  }
  function setCompare(active: boolean) {
    if (compare === active) return;
    compare = active;
    shell.classList.toggle("display-comparing", active);
    document
      .querySelectorAll<HTMLIFrameElement>(".menu-broadcast")
      .forEach((f) =>
        f.contentWindow?.postMessage(
          { type: "tbfc-render-compare", active },
          location.origin,
        ),
      );
    const status = shell.querySelector("[data-preview-status]")!;
    status.textContent = active
      ? "COMPARING · CLEAN"
      : document.querySelector(".menu-broadcast.feed-live")
        ? "MATCH LIVE FEED"
        : "LIVE PREVIEW UNAVAILABLE";
  }
  function change(action: string, direction = 1, choice?: number) {
    const focused = (document.activeElement as HTMLElement)?.dataset
      .renderAction;
    const mode = renderModes.find((m) => m.id === preferences.mode)!;
    const cycle = <T>(values: T[], current: T) =>
      values[
        (values.indexOf(current) + direction + values.length) % values.length
      ];
    if (action === "capture" && import.meta.env.DEV) {
      const status = shell.querySelector("[data-render-capture]")!;
      status.textContent = "Capturing…";
      const feed = document.querySelector<HTMLIFrameElement>(
        ".menu-broadcast.feed-live",
      );
      if (!feed) {
        status.textContent = "A live match preview is required.";
        return;
      }
      feed.contentWindow?.postMessage(
        { type: "tbfc-render-capture" },
        location.origin,
      );
      return;
    }
    if (action === "mode") {
      preferences.mode = cycle(
        renderModes.map((m) => m.id),
        preferences.mode,
      );
    } else if (action === "intensity")
      preferences.intensity =
        choice === undefined
          ? cycle([0.35, 0.7, 1], preferences.intensity)
          : [0.35, 0.7, 1][choice];
    else if (action === "advanced") advanced = !advanced;
    else if (action === "motion")
      preferences.reducedMotion = !preferences.reducedMotion;
    else if (action === "flashing")
      preferences.reducedFlashing = !preferences.reducedFlashing;
    else if (action === "clean") preferences.mode = "clean";
    else if (action === "reset") {
      delete preferences.overrides[mode.id];
      preferences.intensity = 0.7;
    } else if (mode.controls.includes(action as keyof RenderEffects)) {
      const key = action as keyof RenderEffects;
      const value = { ...mode.defaults, ...preferences.overrides[mode.id] }[
        key
      ];
      const next =
        choice === undefined
          ? typeof value === "boolean"
            ? !value
            : cycle(ranges[key]!, value)
          : typeof value === "boolean"
            ? [true, false][choice]
            : ranges[key]![choice];
      preferences.overrides[mode.id] = {
        ...preferences.overrides[mode.id],
        [key]: next,
      };
    } else return;
    saveRenderPreferences(preferences);
    paint();
    shell
      .querySelector<HTMLButtonElement>(
        `[data-render-action="${focused || action}"]`,
      )
      ?.focus({ preventScroll: true });
  }
  const click = (event: MouseEvent) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-render-action]",
    );
    if (!button) return;
    event.stopPropagation();
    if (button.dataset.renderAction !== "compare")
      change(
        button.dataset.renderAction!,
        1,
        button.dataset.renderChoice === undefined
          ? undefined
          : Number(button.dataset.renderChoice),
      );
  };
  const down = (event: PointerEvent) => {
    if (
      (event.target as HTMLElement).closest('[data-render-action="compare"]')
    ) {
      setCompare(true);
      (event.target as HTMLElement).setPointerCapture(event.pointerId);
    }
  };
  const up = () => setCompare(false);
  const keydown = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === "x") {
      event.preventDefault();
      setCompare(true);
    }
    if (
      (event.key === " " || event.key === "Enter") &&
      (event.target as HTMLElement).closest('[data-render-action="compare"]')
    ) {
      event.preventDefault();
      event.stopPropagation();
      setCompare(true);
    }
  };
  const keyup = (event: KeyboardEvent) => {
    if (["x", " ", "enter"].includes(event.key.toLowerCase()))
      setCompare(false);
  };
  const fallback = (event: MessageEvent) => {
    const feed = document.querySelector<HTMLIFrameElement>(".menu-broadcast");
    if (
      event.origin !== location.origin ||
      event.source !== feed?.contentWindow ||
      !["tbfc-render-fallback", "tbfc-render-capture-result"].includes(
        event.data?.type,
      )
    )
      return;
    if (
      import.meta.env.DEV &&
      event.data.type === "tbfc-render-capture-result"
    ) {
      const host = shell.querySelector("[data-render-capture]");
      if (
        !host ||
        typeof event.data.image !== "string" ||
        !event.data.image.startsWith("data:image/png;base64,")
      )
        return;
      host.textContent = "";
      const link = document.createElement("a");
      link.href = event.data.image;
      link.download = "tbfc-render-mode-comparison.png";
      link.textContent = "Download six-mode comparison";
      host.append(link);
      const table = document.createElement("p");
      table.className = "display-note";
      table.textContent = event.data.timings
        .map(
          (t: { mode: string; renderMs: number }) =>
            `${t.mode}: ${t.renderMs.toFixed(1)} ms`,
        )
        .join(" · ");
      host.append(table);
      return;
    }
    preferences.mode = "clean";
    saveRenderPreferences(preferences);
    paint();
    shell.querySelector("[data-preview-status]")!.textContent =
      "DISPLAY RESET TO CLEAN";
  };
  shell.addEventListener("click", click);
  shell.addEventListener("pointerdown", down);
  shell.addEventListener("keydown", keydown);
  shell.addEventListener("keyup", keyup);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("blur", up);
  window.addEventListener("message", fallback);
  paint();
  const disposePreview = mountRenderModePreview(shell);
  const status = shell.querySelector("[data-preview-status]")!;
  if (!document.querySelector(".menu-broadcast.feed-live"))
    status.textContent = "LIVE PREVIEW UNAVAILABLE";
  return {
    adjust(direction: number) {
      const action = (document.activeElement as HTMLElement)?.dataset
        .renderAction;
      if (action) change(action, direction);
    },
    compare: setCompare,
    dispose() {
      disposePreview();
      setCompare(false);
      shell.removeEventListener("click", click);
      shell.removeEventListener("pointerdown", down);
      shell.removeEventListener("keydown", keydown);
      shell.removeEventListener("keyup", keyup);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
      window.removeEventListener("message", fallback);
    },
  };
}
