import { audio } from "./matchAudio";

// An original flame assembled from square cells. Its colored cells reveal
// from the bottom row upward, left to right within each row.
const rows = [
  ".....R.......",
  "......R......",
  ".....ROR.....",
  "....ROOR.....",
  "...ROOOR.....",
  "..ROOOR......",
  ".ROOOR....R..",
  "ROOOOORRRORRR",
  "ROOYYOOOOOYOR",
  "ROYYLYOOYYLOR",
  "ROYYLLYYYLLOR",
  ".ROYY..YYOOR.",
  "..RO...OOR...",
  "...RRRRRRR...",
];

// One progress cell now represents one pixel in the finished flame art.
const scale = 1;
const flameColors: Record<string, string> = {
  R: "#f11f24",
  O: "#ff841f",
  Y: "#ffd426",
  L: "#fff018",
};
const pixels = rows.flatMap((row, y) => [...row].flatMap((color, x) =>
  color === "." ? [] : Array.from({length: scale * scale}, (_, index) => ({
    x: x * scale + index % scale,
    y: y * scale + Math.floor(index / scale),
    color,
  })),
)).sort((a, b) => b.y - a.y || a.x - b.x);

const occupiedCells = new Set(pixels.map(({x, y}) => `${x},${y}`));

export function xpFlameTemplate(levelXp: number, player: string, nextLevel: number) {
  const count = Math.round(Math.max(0, Math.min(100, levelXp)) / 100 * pixels.length);
  return `<span class="cr-xp-flame" data-flame-count="${count}" data-level="${nextLevel - 1}" role="progressbar" aria-label="${player}: ${levelXp} of 100 XP toward level ${nextLevel}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${levelXp}"><span class="cr-xp-flame-grid" aria-hidden="true">${pixels.map(({x, y, color}, index) => `<i class="cr-xp-flame-pixel${index < count ? " is-filled" : ""}" style="grid-column:${x + 1};grid-row:${y + 1};--flame-color:${flameColors[color]};--edge-right:${occupiedCells.has(`${x + 1},${y}`) ? 0 : 1}px;--edge-bottom:${occupiedCells.has(`${x},${y + 1}`) ? 0 : 1}px"><span class="cr-xp-flame-fill"></span></i>`).join("")}</span></span>`;
}

const runs = new WeakMap<HTMLElement, object>();

/** Celebrate a completed level, then restore the real carried-over XP. */
export function animateXpLevelUp(scope: ParentNode, preview = false, beforeXp?: number, filledToTop = false) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    animateXpFlames(scope, true);
    return;
  }
  if (!filledToTop) {
    scope.querySelectorAll<HTMLElement>(".cr-xp-flame").forEach(flame => {
      const badge = flame.closest(".cr-attribute-player")?.querySelector<HTMLElement>(".player-card-level-number");
      if (!badge) return;
      badge.getAnimations({subtree: true}).forEach(animation => animation.cancel());
      badge.classList.remove("is-rolling");
      const previousLevel = beforeXp === undefined
        ? Number(flame.dataset.level ?? 1) + Number(preview) - 1
        : 1 + Math.floor(beforeXp / 100);
      const digit = document.createElement("span");
      digit.textContent = String(previousLevel);
      badge.replaceChildren(digit);
    });
    animateXpFlames(scope, true, 2000, false, {
      fillToTop: true,
      onComplete: () => animateXpLevelUp(scope, preview, beforeXp, true),
    });
    return;
  }
  scope.querySelectorAll<HTMLElement>(".cr-xp-flame").forEach(flame => {
    const run = {};
    runs.set(flame, run);
    flame.getAnimations({subtree: true}).forEach(animation => animation.cancel());
    flame.querySelectorAll(".cr-xp-flame-particle, .cr-xp-level-up").forEach(particle => particle.remove());
    const cells = Array.from(flame.querySelectorAll<HTMLElement>(".cr-xp-flame-pixel"));
    const grid = flame.querySelector<HTMLElement>(".cr-xp-flame-grid")!;
    cells.forEach(cell => cell.classList.add("is-filled"));
    const badge = flame.closest(".cr-attribute-player")?.querySelector<HTMLElement>(".player-card-level-number");
    const newLevel = Number(flame.dataset.level ?? 1) + Number(preview);
    if (badge) {
      const oldDigit = badge.querySelector("span")!;
      const newDigit = document.createElement("span");
      newDigit.textContent = String(newLevel);
      badge.classList.add("is-rolling");
      audio.xpFlame("rollover");
      badge.append(newDigit);
      badge.setAttribute("aria-label", `Level ${newLevel}`);
      oldDigit.animate([{transform: "translateY(0)"}, {transform: "translateY(-100%)"}],
        {duration: 320, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards"});
      newDigit.animate([{transform: "translateY(100%)"}, {transform: "translateY(0)"}],
        {duration: 320, easing: "cubic-bezier(.3,0,.2,1)"}).onfinish = () => {
          if (runs.get(flame) !== run) return;
          badge.replaceChildren(newDigit);
          badge.classList.remove("is-rolling");
        };
    }
    const start = performance.now();
    let exploded = false;
    const tick = (now: number) => {
      if (!flame.isConnected || runs.get(flame) !== run) return;
      const elapsed = now - start;
      if (!exploded && elapsed >= 400) {
        exploded = true;
        const label = document.createElement("span");
        label.className = "cr-xp-level-up";
        const level = Number(flame.dataset.level ?? 1) + Number(preview);
        label.innerHTML = `<strong>LEVEL UP!</strong><b>LEVEL ${level}</b>`;
        label.setAttribute("aria-hidden", "true");
        flame.append(label);
        audio.xpFlame("levelUp");
        const entrance = 200, hold = 2000, dissolve = 1000;
        const duration = entrance + hold + dissolve;
        const width = label.offsetWidth, height = label.offsetHeight;
        const cellSize = Math.max(2, Math.round(height / 8));
        const fragments: {path: string; order: number}[] = [];
        for (let y = -3; y < height + 3; y += cellSize) {
          for (let x = -3; x < width + 3; x += cellSize) {
            fragments.push({
              path: `M${x} ${y}H${Math.min(width + 3, x + cellSize)}V${Math.min(height + 3, y + cellSize)}H${x}Z`,
              order: Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1,
            });
          }
        }
        fragments.sort((a, b) => a.order - b.order);
        const clip = (removed: number) => `path("${fragments.slice(removed).map(cell => cell.path).join(' ') || 'M0 0H0V0Z'}")`;
        const frames: Keyframe[] = [
          {opacity: 0, transform: "translate(-50%, -50%) scale(.5)", offset: 0},
          {opacity: 1, transform: "translate(-50%, -50%) scale(1.15)", offset: 120 / duration},
          {opacity: 1, transform: "translate(-50%, -50%) scale(1)", offset: entrance / duration},
          {opacity: 1, clipPath: clip(0), offset: (entrance + hold) / duration, easing: "steps(1, end)"},
        ];
        for (let step = 1; step <= 12; step++) {
          frames.push({opacity: 1, clipPath: clip(Math.ceil(fragments.length * step / 12)),
            offset: (entrance + hold + dissolve * step / 12) / duration, easing: "steps(1, end)"});
        }
        label.animate(frames, {duration, easing: "linear"}).onfinish = () => {
          label.remove();
          if (flame.isConnected && runs.get(flame) === run)
            animateXpFlames(flame.parentElement!, true);
        };
        cells.forEach(cell => {
          cell.classList.remove("is-filled");
          for (let i = 0; i < 2; i++) {
            const particle = document.createElement("span");
            particle.className = "cr-xp-flame-particle";
            const x = cell.offsetLeft + cell.offsetWidth / 2;
            const y = cell.offsetTop + cell.offsetHeight / 2;
            const angle = Math.atan2(y - grid.offsetHeight / 2, x - grid.offsetWidth / 2) + (Math.random() - .5);
            const distance = cell.offsetWidth * (4 + Math.random() * 10);
            const size = cell.offsetWidth * (.25 + Math.random() * .5);
            particle.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${cell.style.getPropertyValue("--flame-color")};box-shadow:0 0 ${size}px #ffb52e`;
            grid.append(particle);
            particle.animate([
              {opacity: 1, transform: "translate(0,0) scale(1.5)"},
              {opacity: .9, offset: .45},
              {opacity: 0, transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance - cell.offsetHeight * 3}px) scale(.1)`},
            ], {duration: 400 + Math.random() * 240, easing: "ease-out"}).onfinish = () => particle.remove();
          }
        });
      }
      if (!exploded) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

export function animateXpFlames(scope: ParentNode, replay = false, budget = 2000, preserveLabel = false, transition?: {fillToTop: boolean; onComplete: () => void}) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  scope.querySelectorAll<HTMLElement>(".cr-xp-flame").forEach(flame => {
    if (flame.dataset.flameAnimated && !replay) return;
    const run = {};
    runs.set(flame, run);
    flame.dataset.flameAnimated = "true";
    flame.getAnimations({subtree: true}).forEach(animation => {
      const target = (animation.effect as KeyframeEffect | null)?.target;
      if (preserveLabel && target instanceof Element && target.closest(".cr-xp-level-up")) return;
      animation.cancel();
    });
    flame.querySelectorAll(preserveLabel ? ".cr-xp-flame-particle" : ".cr-xp-flame-particle, .cr-xp-level-up").forEach(particle => particle.remove());
    const cells = Array.from(flame.querySelectorAll<HTMLElement>(".cr-xp-flame-pixel"));
    const count = transition?.fillToTop ? cells.length : Number(flame.dataset.flameCount);
    // Every reveal starts empty, including the first fill before a level-up.
    const initial = 0;
    cells.forEach((cell, index) => cell.classList.toggle("is-filled", index < (reduced ? count : initial)));
    if (reduced || count === 0) return;
    const grid = flame.querySelector<HTMLElement>(".cr-xp-flame-grid")!;
    // Leave the last 200ms for the final cell to settle; replay ends within two seconds.
    const steps = count - initial;
    const fillWindow = Math.min(Math.max(0, budget - 200), Math.max(0, steps - 1) * 55);
    // Inverse ease-out: closely spaced early bricks, longer pauses at the top.
    const arrival = (index: number) => fillWindow *
      (1 - Math.sqrt(1 - (index - initial) / Math.max(1, steps - 1)));
    const impacts: number[] = [];
    let settledAt = 0;
    const start = performance.now();
    let filled = initial;
    const tick = (now: number) => {
      if (!flame.isConnected || runs.get(flame) !== run) return;
      while (filled < count && now - start >= arrival(filled)) {
        const cell = cells[filled];
        cell.classList.add("is-filled");
        const duration = Math.max(0, Math.min(200, budget - (now - start)));
        if (duration) impacts.push(now + duration * .55);
        settledAt = now - start + duration;
        if (duration) cell.querySelector<HTMLElement>(".cr-xp-flame-fill")!.animate([
          {opacity: 0, transform: "translateY(-10px) scale(1.7)", filter: "blur(1px)"},
          {opacity: 1, transform: "translateY(1px) scale(1.2,.7)", filter: "blur(0)", offset: .55},
          {transform: "translateY(-1px) scale(.95,1.1)", offset: .78},
          {transform: "translateY(0) scale(1)"},
        ], {duration, easing: "linear"});
        if (duration && filled % 4 === 0) for (let i = 0; i < 4; i++) {
          const particle = document.createElement("span");
          particle.className = "cr-xp-flame-particle";
          const size = Math.max(2, cell.offsetWidth * (.2 + Math.random() * .3));
          const dx = (i % 2 ? 1 : -1) * cell.offsetWidth * (1.5 + Math.random() * 4.5);
          const dy = -cell.offsetHeight * (2 + Math.random() * 6);
          const sway = (Math.random() - .5) * cell.offsetWidth * 2;
          const lifetime = Math.min(260 + Math.random() * 190, budget - (now - start));
          particle.style.width = particle.style.height = `${size}px`;
          particle.style.background = ["#fff6be", "#ffe34d", "#ffaf32", "#ff7025"][i];
          particle.style.boxShadow = `0 0 ${size * 2}px ${particle.style.background}`;
          particle.style.left = `${cell.offsetLeft + cell.offsetWidth / 2}px`;
          particle.style.top = `${cell.offsetTop + cell.offsetHeight / 2}px`;
          grid.append(particle);
          particle.animate([
            {opacity: 1, transform: "translate(0,0) scale(1.3)"},
            {opacity: .55, transform: `translate(${dx * .4 + sway}px,${dy * .45}px) scale(.7)`, offset: .4},
            {opacity: .95, transform: `translate(${dx * .75 - sway}px,${dy * .75}px) scale(1)`, offset: .7},
            {opacity: 0, transform: `translate(${dx}px,${dy}px) scale(.2)`},
          ], {duration: lifetime, easing: "ease-out"}).onfinish = () => particle.remove();
        }
        filled++;
      }
      while (impacts.length && impacts[0] <= now) {
        impacts.shift();
        audio.xpFlame("brick");
      }
      if (filled < count || impacts.length || (transition && now - start < settledAt))
        requestAnimationFrame(tick);
      else transition?.onComplete();
    };
    requestAnimationFrame(tick);
  });
}
