// The garage slab in the Midtown model is 64 × 43, centered on the pitch.
export const topDeckStreetY = -16.08;

export function overTopDeckRoof({ x, z }: { x: number; z: number }) {
  return Math.abs(x) <= 32 && Math.abs(z) <= 21.5;
}

export function topDeckBallFloor(
  position: { x: number; z: number },
  previousHeight: number,
) {
  return previousHeight >= 0.18 && overTopDeckRoof(position)
    ? 0
    : topDeckStreetY;
}
