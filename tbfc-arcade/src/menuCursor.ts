import { setting } from "./settingsService";
/** Free-moving controller pointer for settings screens. Coordinates are viewport pixels. */
import "./menuCursor.css";

export function menuCursor(root: HTMLElement) {
  const pointer = document.createElement('div');
  pointer.className = 'house-pad-cursor house-pad-cursor-pulse';
  pointer.setAttribute('aria-hidden', 'true');
  // Settings surfaces may be panels inside a native modal rather than dialogs
  // themselves. Keep the pointer in that modal's top layer from its first frame.
  const pointerHost = (surface: HTMLElement) =>
    surface.closest<HTMLDialogElement>('dialog[open]') ??
    root.closest<HTMLDialogElement>('dialog[open]') ?? document.body;
  pointerHost(root).append(pointer);
  let x = innerWidth / 2;
  let y = innerHeight / 2;
  pointer.style.transform = `translate(${x}px, ${y}px)`;
  root.classList.add('house-cursor-active');
  let introUntil = performance.now() + 900;
  let lastTime = 0;
  let wasMoving = false;
  let hovered: HTMLElement | null = null;
  const clearHover = () => { hovered?.classList.remove('house-cursor-hover'); hovered?.dispatchEvent(new Event('menu-cursor-leave', { bubbles: true })); hovered = null; };
  const pulse = () => {
    pointer.classList.remove('house-pad-cursor-pulse');
    void pointer.offsetWidth;
    pointer.classList.add('house-pad-cursor-pulse');
  };
  const hide = () => {
    introUntil = 0;
    wasMoving = false;
    pointer.hidden = true;
    root.classList.remove('house-cursor-active');
    clearHover();
  };
  window.addEventListener('pointermove', hide);
  window.addEventListener('pointerdown', hide);
  window.addEventListener('keydown', hide);
  const hit = () => {
    const element = document.elementFromPoint(x, y);
    return element && root.contains(element) ? element : null;
  };
  return {
    update(pad: Gamepad | undefined, now: number, surface: HTMLElement = root) {
      // Native dialogs occupy the top layer; their cursor must live there too.
      const host = pointerHost(surface);
      if (pointer.parentElement !== host) host.append(pointer);
      const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 1 / 60;
      lastTime = now;
      if (!pad) {
        if (now >= introUntil) hide();
        return;
      }
      let ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
      // D-pad also nudges the pointer, without switching back to button focus.
      if (pad.buttons[14]?.pressed) ax = -1;
      else if (pad.buttons[15]?.pressed) ax = 1;
      if (pad.buttons[12]?.pressed) ay = -1;
      else if (pad.buttons[13]?.pressed) ay = 1;
      const magnitude = Math.hypot(ax, ay);
      const moving = magnitude > .18;
      if (moving && !wasMoving) pulse();
      wasMoving = moving;
      if (moving || pad.buttons.some(b => b.pressed)) {
        pointer.hidden = false;
        root.classList.add('house-cursor-active');
      }
      if (pointer.hidden) return;
      if (moving) {
        // Gentle deflection is precise; full deflection crosses the panel quickly.
        const deflection = (Math.min(1, magnitude) - .18) / .82;
        const speed = setting("cursorSpeed") * Math.pow(deflection, 1.5);
        x += ax / magnitude * speed * dt;
        y += ay / magnitude * speed * dt;
      }
      const bounds = surface.getBoundingClientRect();
      x = Math.max(Math.max(0, bounds.left) + 2, Math.min(Math.min(innerWidth, bounds.right) - 2, x));
      y = Math.max(Math.max(0, bounds.top) + 2, Math.min(Math.min(innerHeight, bounds.bottom) - 2, y));
      pointer.style.transform = `translate(${x}px, ${y}px)`;
      root.dispatchEvent(new CustomEvent('menu-cursor-move', {detail: {x, y}}));
      let element = hit();
      // Holding the stick into a scrollable panel's top/bottom edge reveals more settings.
      for (let panel: Element | null = element; panel && root.contains(panel); panel = panel.parentElement) {
        if (!(panel instanceof HTMLElement) || panel.scrollHeight <= panel.clientHeight || !/auto|scroll/.test(getComputedStyle(panel).overflowY)) continue;
        const rect = panel.getBoundingClientRect();
        if (moving && ay < -.18 && y < rect.top + 36) panel.scrollTop -= 420 * dt;
        if (moving && ay > .18 && y > rect.bottom - 36) panel.scrollTop += 420 * dt;
        break;
      }
      element = hit();
      const next = element?.closest<HTMLElement>('[data-cursor-action]') ?? element?.closest<HTMLElement>('button:enabled,input:enabled,summary,[data-cursor-action]') ?? null;
      if (next !== hovered) {
        clearHover();
        hovered = next;
        hovered?.classList.add('house-cursor-hover');
        hovered?.dispatchEvent(new Event('menu-cursor-hover', { bubbles: true }));
      }
      pointer.classList.toggle('house-pad-cursor-clickable', !!hovered);
    },
    click() {
      if (pointer.hidden) return;
      if (!root.dispatchEvent(new CustomEvent('menu-cursor-select', {cancelable:true, detail:{x,y}}))) return;
      const target = hit()?.closest<HTMLElement>('[data-cursor-action]') ?? hit()?.closest<HTMLElement>('button:enabled,input:enabled,summary,[data-cursor-action]');
      if (!target || pointer.hidden) return;
      target.focus({preventScroll: true});
      if (target instanceof HTMLInputElement && target.type === 'range') {
        const rect = target.getBoundingClientRect();
        const min = Number(target.min || 0), max = Number(target.max || 100), step = Number(target.step || 1);
        target.value = String(Math.max(min, Math.min(max, min + Math.round(((x-rect.left)/rect.width)*(max-min)/step)*step)));
        target.dispatchEvent(new Event('input', {bubbles:true}));
        target.dispatchEvent(new Event('change', {bubbles:true}));
      } else target.click();
    },
    destroy() {
      hide();
      pointer.remove();
      window.removeEventListener('pointermove', hide);
      window.removeEventListener('pointerdown', hide);
      window.removeEventListener('keydown', hide);
    },
  };
}
