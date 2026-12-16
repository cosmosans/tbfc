/** Shared attribute and Vibe badge: slow rise, then square-cell dissolution. */
export function animateProgressionBadge(badge: HTMLElement, quiet = false) {
  if (quiet) return badge.animate([{ opacity: 1 }, { opacity: 1, offset: .83 }, { opacity: 0 }], { duration: 4005, fill: 'forwards' });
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
          return badge.animate(frames, { duration, easing: 'linear', fill: 'forwards' });
}
