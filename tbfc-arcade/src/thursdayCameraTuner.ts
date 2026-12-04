import { defaultThursdayTuning, type ThursdayTuning } from './thursdayNightCamera';
export function mountThursdayCameraTuner(parent: HTMLElement, tuning: ThursdayTuning, coordinates: () => object, changed: () => void) {
  const panel = document.createElement('div');
  panel.className = 'thursday-camera-tuner';
  const fields = [
    ['distance', 'Distance behind player', 2, 20, .1],
    ['height', 'Camera height', .6, 12, .1],
    ['lookAhead', 'Look ahead of player', 0, 12, .1],
    ['targetHeight', 'Look-at height', 0, 5, .1],
    ['yawOffset', 'Camera angle offset (°)', -90, 90, 1],
    ['fov', 'Field of view (°)', 30, 100, 1],
  ] as const;
  const inputs: { key: keyof ThursdayTuning; range: HTMLInputElement; number: HTMLInputElement }[] = [];
  for (const [key, name, min, max, step] of fields) {
    const row = document.createElement('label');
    const title = document.createElement('span'); title.textContent = name;
    const range = document.createElement('input'), number = document.createElement('input');
    range.type = 'range'; number.type = 'number';
    for (const input of [range, number]) {
      input.min = String(min); input.max = String(max); input.step = String(step);
      input.value = String(tuning[key]); input.setAttribute('aria-label', name);
      input.addEventListener('input', () => {
        if (!Number.isFinite(input.valueAsNumber)) return;
        tuning[key] = Math.min(max, Math.max(min, input.valueAsNumber));
        range.value = number.value = String(tuning[key]); changed();
      });
    }
    row.append(title, range, number); panel.append(row); inputs.push({key, range, number});
  }
  const note = document.createElement('p'); note.className = 'arcade-note';
  note.textContent = 'Adjustments enable the preview. Distances use pitch units; offsets follow your player. World XYZ coordinates update below. Orientation stays fixed throughout the match. Copy settings to share the view; nothing is saved to regular matches.';
  const actions = document.createElement('div'); actions.className = 'arcade-actions';
  const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = 'Copy camera settings';
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Reset camera tuning';
  const readout = document.createElement('textarea'); readout.readOnly = true; readout.rows = 11;
  readout.setAttribute('aria-label', 'Thursday Night settings and world coordinates');
  const status = document.createElement('span'); status.setAttribute('role', 'status');
  const serialize = () => JSON.stringify({ camera: 'Thursday Night', tuning: {...tuning}, coordinates: coordinates() }, (_, value) => typeof value === 'number' ? Math.round(value * 1000) / 1000 : value, 2);
  let last = 0;
  function refresh(force = false) {
    const now = performance.now();
    if (!force && (now - last < 150 || document.activeElement === readout)) return;
    last = now; readout.value = serialize();
  }
  copy.onclick = async () => {
    refresh(true);
    try { await navigator.clipboard.writeText(readout.value); status.textContent = 'Camera settings copied.'; }
    catch { readout.focus(); readout.select(); status.textContent = 'Select and copy the highlighted settings.'; }
  };
  reset.onclick = () => {
    Object.assign(tuning, defaultThursdayTuning);
    for (const {key, range, number} of inputs) range.value = number.value = String(tuning[key]);
    changed(); refresh(true); status.textContent = 'Camera tuning reset.';
  };
  actions.append(copy, reset); panel.append(note, actions, readout, status); parent.append(panel); refresh(true);
  return refresh;
}
