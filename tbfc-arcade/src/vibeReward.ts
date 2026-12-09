import { animateProgressionBadge } from './progressionBadge';
import { mountVibeFanfare } from './vibeFanfare';
import { vibeLabel, vibeMarkup } from './captainVibe.ts';

const state = (score: number) => ({ score, events: [] });
/** Presentation only. Values come from the persisted event; no rewards are applied here. */
export function vibeRewardMarkup(before: number, after: number, showStatus = true) {
  const gain = Math.max(0, after - before);
  const zone = Math.floor((Math.max(1, Math.min(15, after)) - 1) / 3);
  const position = (Math.max(1, Math.min(15, after)) - 0.5) / 15 * 100;
  return `<div class="vibe-reward">${vibeMarkup(state(before), { expanded: true })}<b class="vibe-reward-gain cc-vibe-${zone}" style="left:${position}%" hidden><span>${gain ? `+${gain}` : ''}</span></b>${gain || !showStatus ? '' : after === 15 ? '<p>MAX VIBE</p>' : '<p>Vibe unchanged</p>'}</div>`;
}

/** Play the shared progression sound once as each earned Vibe notch starts filling. */
export function animateVibeReward(root: HTMLElement, before: number, after: number, options: { delay?: number; reduced?: boolean; reducedFlashing?: boolean; fanfareHost?: HTMLElement; onTierChange?: (score: number) => void; onComplete?: (score: number) => void; sound?: () => void } = {}) {
  const animations: Animation[] = [];
  const fanfare = options.fanfareHost ? mountVibeFanfare(options.fanfareHost, options) : undefined;
  // The field follows the same authoritative state shown by the meter.
  fanfare?.update(before);
  let timer = 0, disposed = false, shown = before;
  const tierTimers: number[] = [];
  const finish = () => {
    if (disposed) return;
    fanfare?.update(after);
    if (vibeLabel(state(shown)) !== vibeLabel(state(after))) options.onTierChange?.(after);
    const oldLabel = root.querySelector<HTMLElement>('.cc-vibe')?.cloneNode(true) as HTMLElement | undefined;
    root.querySelector('.cc-vibe-meter')!.outerHTML = vibeMarkup(state(after), { expanded: true });
    options.onComplete?.(after);
    if (!options.reduced && oldLabel && vibeLabel(state(before)) !== vibeLabel(state(after))) {
      const newLabel = root.querySelector<HTMLElement>('.cc-vibe')!;
      const window = document.createElement('span');
      window.className = 'vibe-tier-transition';
      newLabel.replaceWith(window);
      oldLabel.setAttribute('aria-hidden', 'true');
      window.append(oldLabel, newLabel);
      // Higher tiers roll down; lower tiers roll up. Both labels share the
      // same centered slot so differences in text width cannot shift them.
      const direction = after > before ? 1 : -1;
      const timing: KeyframeAnimationOptions = { duration: 1000, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' };
      const outgoing = oldLabel.animate([
        { transform: 'translateY(0)', opacity: 1 },
        { transform: `translateY(${direction * 110}%)`, opacity: 0 },
      ], timing);
      const incoming = newLabel.animate([
        { transform: `translateY(${-direction * 110}%)`, opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ], timing);
      animations.push(outgoing, incoming);
      void incoming.finished.then(() => {
        if (!disposed) window.replaceWith(newLabel);
      }).catch(() => {});
    }
  };
  if (options.reduced || after <= before) finish();
  else timer = window.setTimeout(() => {
    if (disposed) return;
    const notches = root.querySelectorAll<HTMLElement>('.cc-vibe-notches i');
    for (let i = before; i < after; i++) {
      const fill = document.createElement('span');
      fill.className = 'vibe-reward-fill';
      notches[i]?.append(fill);
      tierTimers.push(window.setTimeout(() => {
        if (!disposed) options.sound?.();
      }, (i - before) * 80));
      if (i + 1 < after) tierTimers.push(window.setTimeout(() => {
        if (disposed) return;
        const score = i + 1;
        notches[i]?.classList.add('is-filled');
        if (vibeLabel(state(shown)) !== vibeLabel(state(score))) {
          const label = document.createElement('span');
          label.innerHTML = vibeMarkup(state(score));
          root.querySelector('.cc-vibe')?.replaceWith(label.querySelector('.cc-vibe')!);
          fanfare?.update(score); options.onTierChange?.(score);
        }
        shown = score;
      }, 700 + (i - before) * 80));
      animations.push(fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
        duration: 700, delay: (i - before) * 80, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both',
      }));
    }
    const badge = root.querySelector<HTMLElement>('.vibe-reward-gain')!;
    badge.hidden = false;
    animations.push(animateProgressionBadge(badge, options.reducedFlashing));
    timer = window.setTimeout(finish, 700 + Math.max(0, after - before - 1) * 80);
  }, options.delay ?? 0);
  return () => { disposed = true; fanfare?.dispose(); clearTimeout(timer); tierTimers.forEach(clearTimeout); animations.forEach(a => a.cancel()); };
}
