/** Hysteresis only latches after an action; slow pushes must still trigger. */
export function carouselStick() {
  let direction = 0, repeatAt = 0;
  return (axis: number, now: number): number => {
    if (Math.abs(axis) < 0.22) { direction = 0; repeatAt = 0; return 0; }
    if (Math.abs(axis) < 0.45) return 0;
    const next = Math.sign(axis);
    if (next !== direction) { direction = next; repeatAt = now + 450; return next; }
    if (now >= repeatAt) { repeatAt = now + 300; return next; }
    return 0;
  };
}
