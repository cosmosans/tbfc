import { audio } from "./matchAudio";

/** Presentation only: never changes saved development progress. */
const runs = new WeakMap<HTMLElement, object>();

/** Resolves after the final notch impact; award badges continue independently. */
export function animateNotches(scope: ParentNode, replay = false) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return Promise.all(Array.from(scope.querySelectorAll<HTMLElement>('[data-notch-count]')).map((wrapper, barIndex) => new Promise<void>(resolve => {
    if (wrapper.dataset.notchAnimated && !replay) { resolve(); return; }
    const run = {};
    runs.set(wrapper, run);
    if (replay) {
      wrapper.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      wrapper.querySelectorAll('.cr-notch-chip').forEach(chip => chip.remove());
    }
    wrapper.dataset.notchAnimated = 'true';
    const count = Number(wrapper.dataset.notchCount);
    const before = Number(wrapper.dataset.notchBefore);
    const earned = Number(wrapper.dataset.notchEarned);
    const match = wrapper.dataset.notchMode === 'match';
    const total = Number(wrapper.dataset.notchSegments);
    const capped = wrapper.dataset.notchMax === 'true';
    const steps = match ? earned : count;
    const bricks = Array.from(wrapper.querySelectorAll<HTMLElement>('.cr-notch-brick'));
    const badge = wrapper.querySelector<HTMLElement>('.cr-notch-award');
    const showCount = (n: number) => bricks.forEach((brick, i) => { brick.style.opacity = i < n ? '1' : '0'; });
    showCount(count);
    if (capped || steps <= 0) { resolve(); return; }
    if (reduced) {
      badge?.animate([{ opacity: 1 }, { opacity: 1, offset: .9 }, { opacity: 0 }], { duration: 3500 });
      resolve();
      return;
    }
    showCount(match ? before : 0);
    const start = performance.now() + (barIndex + 1) * 100;
    // A steady beat: short bars finish quickly instead of stretching to a shared deadline.
    const interval = 300;
    const badgeAt = (steps - 1) * interval + 500;
    let launched = 0;
    let sounded = 0;
    const particles = (index: number, delay: number) => {
      for (let p = 0; p < 6; p++) {
        const chip = document.createElement('span');
        chip.className = 'cr-notch-chip';
        chip.style.left = `${(index + .5) / total * 100}%`;
        wrapper.append(chip);
        const dx = (p - 2.5) * 11;
        const dy = -(12 + (p % 3) * 10);
        const animation = chip.animate([
          { opacity: 0, transform: 'translate(0,0) scale(1)' },
          { opacity: .9, transform: `translate(${dx * .35}px,${dy}px) scale(1)`, offset: .25 },
          { opacity: 0, transform: `translate(${dx}px,14px) scale(.25)` },
        ], { duration: 450, delay, easing: 'cubic-bezier(.2,.7,.4,1)' });
        animation.onfinish = () => chip.remove();
      }
    };
    let finished = false;
    const tick = (now: number) => {
      if (!wrapper.isConnected || runs.get(wrapper) !== run) { resolve(); return; }
      const elapsed = now - start;
      while (launched < steps && elapsed >= launched * interval) {
        const index = ((match ? before : 0) + launched) % total;
        if (index === 0) showCount(0);
        const brick = bricks[index];
        brick.style.opacity = '1';
        brick.animate([
          { opacity: 0, transform: 'translateY(-20px) scale(1.65)', filter: 'blur(3px)' },
          { opacity: 1, transform: 'translateY(2px) scale(1.08,.72)', filter: 'blur(0)', offset: .52 },
          { transform: 'translateY(-3px) scale(.97,1.15)', offset: .72 },
          { transform: 'translateY(0) scale(1)', offset: 1 },
        ], { duration: 420, easing: 'cubic-bezier(.2,.75,.3,1)' });
        wrapper.querySelector('.cr-next-progress')!.animate([
          { transform: 'translate(0,0)' }, { transform: 'translate(1px,2px)' },
          { transform: 'translate(-1px,-1px)' }, { transform: 'translate(0,0)' },
        ], { duration: 170, delay: 215 });
        particles(index, 215);
        launched++;
      }
      while (sounded < launched && elapsed >= sounded * interval + 215) {
        audio.notchImpact();
        sounded++;
      }
      if (sounded === steps) resolve();
      if (elapsed >= badgeAt && !finished) {
        finished = true;
        showCount(count);
        if (badge) {
          const entrance = 340, hold = 3000, dissolve = 665;
          const duration = entrance + hold + dissolve;
          // Small square cells disappear across the whole badge, including its border.
          const width = badge.offsetWidth, height = badge.offsetHeight;
          const cell = Math.max(2, Math.round(height / 8));
          const cells: { path: string; order: number }[] = [];
          for (let y = 0; y < height; y += cell) {
            for (let x = 0; x < width; x += cell) {
              const right = Math.min(width, x + cell), bottom = Math.min(height, y + cell);
              cells.push({ path: `M${x} ${y}H${right}V${bottom}H${x}Z`,
                order: Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1 });
            }
          }
          cells.sort((a, b) => a.order - b.order);
          const clip = (removed: number) => `path("${cells.slice(removed).map(cell => cell.path).join(' ') || 'M0 0H0V0Z'}")`;
          const frames: Keyframe[] = [
            { opacity: 0, transform: 'translateY(0) scale(1.15)', clipPath: clip(0), offset: 0 },
            { opacity: 1, transform: 'translateY(-.4px) scale(.98)', offset: 210 / duration },
            { opacity: 1, transform: 'translateY(-.8px) scale(1)', offset: entrance / duration },
            { opacity: 1, transform: 'translateY(-8px) scale(1)', clipPath: clip(0), offset: (entrance + hold) / duration, easing: 'steps(1, end)' },
          ];
          for (let step = 1; step <= 12; step++) {
            frames.push({ opacity: 1, transform: 'translateY(-8px) scale(1)', clipPath: clip(Math.ceil(cells.length * step / 12)),
              offset: (entrance + hold + dissolve * step / 12) / duration, easing: 'steps(1, end)' });
          }
          badge.animate(frames, { duration, easing: 'linear' });
        }
      }
      if (!finished) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }))).then(() => {});
}
