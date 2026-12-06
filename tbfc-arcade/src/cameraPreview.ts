import { cameraOptions, readCamera, type CameraId } from "./matchCamera";
import sideline from "./art/camera-previews/sideline.png?url";
import end from "./art/camera-previews/end.png?url";
import broadcast from "./art/camera-previews/broadcast.png?url";
import tactical from "./art/camera-previews/tactical.png?url";
import pro from "./art/camera-previews/pro.png?url";
const images: Partial<Record<CameraId, string>> = { sideline, end, broadcast, tactical, pro };
export function cameraPickerMarkup() {
  const selected = readCamera(false);
  const choices = cameraOptions.filter((c) => c.id !== "spectator");
  const current = choices.find((c) => c.id === selected)!;
  return `<fieldset class="settings-options settings-camera"><legend>Preferred camera</legend><div class="settings-camera-layout"><div class="settings-camera-list" role="radiogroup" aria-label="Preferred camera">${cameraOptions
    .filter((c) => c.id !== "spectator")
    .map(
      (c, i) =>
        `<button type="button" role="radio" aria-checked="${c.id === selected}" data-setting="camera" data-value-index="${i}" data-description="${c.description}">${c.label}</button>`,
    )
    .join(
      "",
    )}</div><figure class="settings-camera-preview"><div class="camera-preview-glass"><img alt="${current.label} camera: match action" hidden><span class="camera-loading-text" data-camera-placeholder>Loading camera preview…</span></div><figcaption class="camera-preview-caption"><h2>${current.label}</h2><p>${current.description}</p></figcaption></figure></div></fieldset>`;
}
export function mountCameraPreview(shell: HTMLElement) {
  const figure = shell.querySelector<HTMLElement>(".settings-camera-preview");
  if (!figure) return () => {};
  let previewCamera = readCamera(false);
  const choices = cameraOptions.filter((c) => c.id !== "spectator");
  const img = figure.querySelector("img")!;
  const signal = figure.querySelector<HTMLElement>(".camera-preview-signal")!;
  const placeholder = figure.querySelector<HTMLElement>(
    "[data-camera-placeholder]",
  )!;
  const loaded = () => {
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) return;
    img.hidden = false;
    placeholder.hidden = true;
    if (signal) signal.hidden = false;
  };
  const failed = () => {
    if (signal) signal.hidden = true;
    img.hidden = true;
    placeholder.hidden = false;
    placeholder.textContent = "Camera preview unavailable";
  };
  img.addEventListener("load", loaded);
  img.addEventListener("error", failed);
  function showPreview() {
    const current = choices.find((c) => c.id === previewCamera)!;
    figure!.querySelector("h2")!.textContent = current.label;
    figure!.querySelector(".camera-preview-caption p")!.textContent =
      current.description;

    img.alt = `${current.label} camera: match action`;
    const url = images?.[previewCamera];
    if (url) {
      if (signal) signal.hidden = true;
      img.hidden = true;
      placeholder.hidden = false;
      placeholder.textContent = "Loading camera preview…";
      img.src = url;
      loaded();
    } else if (images) failed();
  }
  const preview = (event: Event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      '[data-setting="camera"][data-value-index]',
    );
    if (!button || !shell.contains(button)) return;
    const option = choices[Number(button.dataset.valueIndex)];
    if (!option || option.id === previewCamera) return;
    previewCamera = option.id;
    showPreview();
  };
  const previewEvents = ["pointerover", "menu-cursor-hover", "focusin"];
  previewEvents.forEach((type) => shell.addEventListener(type, preview));
  // Static assets work in menus and paused matches without a live scene.
  for (const url of Object.values(images)) { const preload = new Image(); preload.src = url; }
  showPreview();
  return () => {
    img.removeEventListener("load", loaded);
    img.removeEventListener("error", failed);
    previewEvents.forEach((type) => shell.removeEventListener(type, preview));
  };
}
