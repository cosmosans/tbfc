import {createIdent} from './studioIdent/draw.js';
import soundtrack from './studioIdent/full-score-keys.mp3?url';
import {audioLevel, onMixerChange} from './audioMixer';
import {readRenderPreferences} from './renderModes';
import './studioIdent.css';

/** One playback per launch, with no persisted “already seen” preference. */
export async function showStudioIdent(): Promise<void> {
  const host = document.createElement('section');
  host.className = 'studio-ident';
  host.setAttribute('aria-label', 'Static Peach Studios');
  host.innerHTML = '<canvas aria-label="Animated Static Peach Studios logo"></canvas><button type="button" class="studio-ident-skip" aria-label="Skip studio ident"></button>';
  document.body.append(host);
  const player = new Audio(soundtrack);
  player.preload = 'auto';
  let renderer: ReturnType<typeof createIdent> | undefined;
  let frame = 0;
  let finished = false;
  let resolvePlayback: () => void = () => {};
  const complete = () => {
    if (finished) return;
    finished = true;
    player.pause();
    resolvePlayback();
  };
  const keydown = (event: KeyboardEvent) => {
    if (['Enter', 'Space', 'Escape', 'KeyA'].includes(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) complete();
    }
  };
  let muted = false;
  try {
    muted = localStorage.getItem('tbfc.arcade.muted') === 'yes' ||
      localStorage.getItem('tbfc.arcade.musicMuted') === 'yes';
  } catch {}
  const updateVolume = () => { player.volume = muted ? 0 : audioLevel('musicVolume'); };
  const unsubscribe = onMixerChange(updateVolume);
  updateVolume();
  window.addEventListener('keydown', keydown, true);
  window.addEventListener('pagehide', complete);
  host.querySelector('button')!.onclick = complete;
  try {
    renderer = createIdent(host.querySelector('canvas')!);
    const preferences = readRenderPreferences();
    const motion = preferences.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const epoch = performance.now();
    const playback = new Promise<void>(resolve => { resolvePlayback = resolve; });
    // Desktop permits startup audio. Browsers that block it still play the full visual.
    let audible = false;
    void player.play().then(() => {
      if (finished) player.pause();
      else audible = true;
    }).catch(() => {});
    const draw = () => {
      if (finished) return;
      let skip = false;
      try {
        skip = Array.from(navigator.getGamepads?.() ?? []).some(pad =>
          pad?.connected !== false && pad?.buttons[0]?.pressed);
      } catch { /* Browsers may disable controller access. Other skip inputs remain available. */ }
      const wallTime = performance.now() - epoch;
      const time = audible && !player.paused && player.readyState >= 2
        ? player.currentTime * 1000 : wallTime;
      if (skip || time >= renderer!.duration || wallTime >= renderer!.duration + 2000) {
        complete();
        return;
      }
      renderer!.draw(motion ? renderer!.duration : time, motion, preferences.reducedFlashing);
      frame = requestAnimationFrame(draw);
    };
    draw();
    await playback;
  } finally {
    finished = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', keydown, true);
    window.removeEventListener('pagehide', complete);
    unsubscribe();
    player.pause();
    player.removeAttribute('src');
    player.load();
    renderer?.destroy();
    host.remove();
  }
}
