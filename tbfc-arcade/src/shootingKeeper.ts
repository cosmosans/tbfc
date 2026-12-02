// Shared with normal match shooting: identical tracking, dive response and catch envelope.
type Point = { x: number; y: number; z: number };
const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export function keeperCover(ballZ: number, tracking: number) { return clamp(ballZ * tracking, -1.55, 1.55); }
export function keeperDivePosition(startX: number, startZ: number, targetX: number, targetZ: number, time: number, ballY: number, saved: boolean, bend?: number): Point {
  const t = clamp((time - .25) / .75), dive = t * t * (3 - 2 * t);
  const reach = bend !== undefined ? targetZ - bend * (1 - time) ** 2 : saved ? targetZ : targetZ - Math.sign(targetZ - startZ || 1) * 1.2;
  return { x: saved ? startX + (targetX - startX) * dive : startX,
    z: startZ + (clamp(reach, -2, 2) - startZ) * dive,
    y: saved ? dive * Math.min(.85, ballY * .65) : 0 };
}
export function keeperContact(previous: Point, current: Point, keeper: {x: number; z: number}, reach = 1) {
  const dx = current.x - previous.x, t = dx ? (keeper.x - previous.x) / dx : -1;
  if (t < 0 || t > 1) return null;
  const z = previous.z + (current.z - previous.z) * t, y = previous.y + (current.y - previous.y) * t;
  return Math.hypot((z - keeper.z) / (.82 * reach), (y - .7) / (1.12 * reach)) <= 1 ? { x: keeper.x, y, z } : null;
}

// Arcade keepers react in real seconds. Short shots must not grant the same
// completed dive as a long flight simply because both have reached 80% progress.
export function arcadeKeeperPosition(startX:number,startZ:number,targetZ:number,seconds:number,ballY:number,ability:number):Point {
  const skill=clamp(ability/100);
  const reacting=Math.max(0,seconds-(.25-.15*skill));
  const travel=reacting*(1.8+1.8*skill);
  const z=startZ+clamp(clamp(targetZ,-2,2)-startZ,-travel,travel);
  return {x:startX,z,y:Math.min(.85,ballY*.65,reacting*2)};
}
