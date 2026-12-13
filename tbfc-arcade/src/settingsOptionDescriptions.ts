const copy: Record<string, readonly string[]> = {
  celebrations: [
    "Advance through the normal goal transition.",
    "Shorten goal celebrations to four seconds.",
    "Allow goal celebrations to finish in full.",
  ],
  autoReplay: [
    "Skip automatic goal replays. Manual highlights remain available.",
    "Play a replay automatically after each goal.",
  ],
  muteUnfocused: [
    "Keep audio playing when the game window loses focus.",
    "Mute audio when the game window loses focus, then restore your levels when you return.",
  ],
  rightStickSwitching: [
    "Choose teammates in the direction you push the right stick from your current player.",
    "Choose teammates in the direction you push the right stick from the ball.",
  ],
  enhancedBall: [
    "Use the normal ball appearance.",
    "Add a contrasting ring around the ball without changing its size or physics.",
  ],
  teamSymbols: [
    "Use the normal team appearance. Pocket Retro retains its identification symbols.",
    "Add distinct team markers to help tell opponents and teammates apart.",
  ],
  passShotAimIndicator: [
    "Hide the pass and shot aiming indicator.",
    "Show a triangle at your player’s feet along your aim, or facing direction when the stick is centered. Assisted targeting still applies.",
  ],
  renderScale: [
    "Render the world at half resolution for less rendering work. Menus stay sharp.",
    "Render the world at 75% resolution to reduce rendering work. Menus stay sharp.",
    "Render the world at the normal resolution.",
    "Render the world at 125% resolution for a sharper image with more rendering work.",
  ],
  difficulty: [
    "A forgiving starting point, with slower reactions and more room to learn.",
    "Recreational competition with balanced reactions and pressure. Recommended for most players.",
    "A tougher challenge with quicker reactions and stronger defensive pressure.",
  ],
  music: [
    "Mute menu and interval music without changing your saved volume.",
    "Play menu and interval music at your selected volume.",
  ],
  sound: [
    "Mute gameplay, stadium, and menu sound effects.",
    "Play gameplay, stadium, and menu sound effects at their selected levels.",
  ],
  motion: [
    "Use normal display motion unless your system requests reduced motion.",
    "Disable animated retro distortion and tracking lines.",
  ],
  noise: [
    "Allow the selected render mode’s grain and tracking effects. System motion preferences still apply.",
    "Disable retro grain and tracking sweeps.",
  ],
  intensity: [
    "Apply a light touch of the selected retro effect.",
    "Apply a balanced amount of the selected retro effect.",
    "Apply the full intensity of the selected retro effect.",
  ],
  trackingLine: [
    "Hide the CRT tracking line.",
    "Show a softer tracking sweep for four seconds every 30 seconds, when motion effects are allowed.",
    "Show a full-strength tracking sweep for four seconds every 30 seconds, when motion effects are allowed.",
  ],
  palette: [
    "Use the classic green handheld palette.",
    "Use a warm amber handheld palette.",
    "Use a neutral silver handheld palette.",
  ],
};
const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function optionDescription(
  id: string,
  index: number,
  label: string,
  fallback: string,
) {
  if (copy[id]?.[index]) return copy[id][index];
  if (id === "resolution")
    return `Render the retro image at ${label} vertical resolution.`;
  if (id === "precision")
    return `Use ${label.toLowerCase()} per RGB channel for the retro color palette.`;
  if (id === "dithering")
    return label === "ON"
      ? "Blend limited colors with an ordered pixel pattern."
      : "Show color steps without an ordered pixel pattern.";
  if (id === "mask")
    return label === "ON"
      ? "Add an RGB phosphor pattern to the CRT image."
      : "Hide the RGB phosphor pattern.";
  return fallback;
}
export function optionHint(
  id: string,
  index: number,
  label: string,
  fallback: string,
) {
  return `data-option-description="${escape(optionDescription(id, index, label, fallback))}"`;
}
export function selectedOptionHint(
  id: string,
  index: number,
  label: string,
  fallback: string,
) {
  return `<small data-option-hint><strong>${escape(label)}</strong>: ${escape(optionDescription(id, index, label, fallback))}</small>`;
}
/** Hover previews copy only; aria-checked remains the saved selection. */
export function mountOptionHints(shell: HTMLElement) {
  let hovered: HTMLElement | undefined;
  function show(button: HTMLElement) {
    const hint = button
      .closest("fieldset")
      ?.querySelector("[data-option-hint]");
    if (!hint) return;
    const strong = document.createElement("strong");
    strong.textContent = button.textContent;
    hint.replaceChildren(
      strong,
      document.createTextNode(`: ${button.dataset.optionDescription}`),
    );
  }
  function restore() {
    const selected = hovered
      ?.closest("fieldset")
      ?.querySelector<HTMLElement>(
        '[aria-checked="true"][data-option-description]',
      );
    if (selected) show(selected);
    hovered = undefined;
  }
  const enter = (event: Event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      "[data-option-description]",
    );
    if (button === hovered) return;
    restore();
    if (button) {
      hovered = button;
      show(button);
    }
  };
  const leave = (event: Event) => {
    if (
      event.type !== "menu-cursor-leave" &&
      hovered?.contains((event as MouseEvent).relatedTarget as Node)
    )
      return;
    if (hovered?.contains(event.target as Node)) restore();
  };
  const enterEvents = ["pointerover", "focusin", "menu-cursor-hover"];
  const leaveEvents = ["pointerout", "focusout", "menu-cursor-leave"];
  enterEvents.forEach((e) => shell.addEventListener(e, enter));
  leaveEvents.forEach((e) => shell.addEventListener(e, leave));
  return () => {
    enterEvents.forEach((e) => shell.removeEventListener(e, enter));
    leaveEvents.forEach((e) => shell.removeEventListener(e, leave));
  };
}
