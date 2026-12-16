// Shared Arcade shooting strategy. No goal-success roll: the world resolves every shot.
export type Point = { x: number; y: number; z: number };
export type Barrier = { x: number; z: number; radius: number; height: number };
export type ShotContext = {
  origin: Point; goalX: number; halfWidth: number; goalHeight: number; pitchHalfWidth: number;
  shooting: number; finishing: number; technique: number; stamina: number;
  facing: number; speed: number; pressure: number; chemistry: boolean; burn: boolean;
  keeper: { x: number; z: number; ability: number } | null;
  obstacles: Barrier[]; curled: boolean; seed: number; preferredFoot?: number;
};
export const defaultTuning = {
  maxCurve: 8, curveSweetSpot: 2.6, curveMultiplier: .6, curvePowerResponse: 1.15,
  direction: 0, distanceWeight: .32, angleWeight: .24, pressureWeight: .17,
  accuracyScale: 1, endpointTolerance: .025,
};
export type ShootingTuning = typeof defaultTuning;
export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => { state += 0x6D2B79F5; let n = state; n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}
// Power is execution, never an input or a second finishing roll. A separate
// seeded stream leaves the established target/accuracy random sequence intact.
export function automaticShotPower(c: ShotContext) {
  const distance = Math.hypot(c.goalX - c.origin.x, c.origin.z);
  const intendedPower = .2 + .78 * clamp(distance / 32) ** .85;
  const execution = clamp((c.shooting * .65 + c.finishing * .35) / 100);
  const random = seededRandom(c.seed ^ 0x504f5745);
  const powerError = (random() + random() - 1) * (.01 + .16 * (1 - execution));
  const powerCapacity = .4 + .6 * clamp(c.shooting / 100);
  const power = clamp(intendedPower + powerError, .12, powerCapacity);
  return { intendedPower, powerCapacity, powerError: power - intendedPower, power,
    launchSpeed: (12 + 28 * power) * (c.burn ? 1.18 : 1) };
}

export function curveForPower(power: number, distance: number, technique: number, tuning: ShootingTuning = defaultTuning) {
  // The slider sets bend at a reference 65% strike. The same sweet spot then
  // scales with automatically applied power, bounded for close-range finishes.
  const requested = tuning.curveSweetSpot * tuning.curveMultiplier *
    (clamp(power) / .65) ** tuning.curvePowerResponse * (.65 + .35 * clamp(technique / 100));
  return Math.min(distance * .3, tuning.maxCurve, requested);
}

export type ArcadeShot = ReturnType<typeof calculateArcadeShot>;
export function trajectoryPoint(origin: Point, velocity: Point, acceleration: Point, time: number): Point {
  return { x: origin.x + velocity.x * time + acceleration.x * time * time / 2,
    y: origin.y + velocity.y * time + acceleration.y * time * time / 2,
    z: origin.z + velocity.z * time + acceleration.z * time * time / 2 };
}
export function trajectory(origin: Point, target: Point, duration: number, bend: number) {
  // Constant lateral acceleration with a compensated launch vector. Integrating
  // velocity (including after contact) preserves the endpoint without snapping.
  const acceleration = { x: 0, y: -17, z: -8 * bend / (duration * duration) };
  const velocity = { x: (target.x - origin.x) / duration,
    y: (target.y - origin.y) / duration - acceleration.y * duration / 2,
    z: (target.z - origin.z) / duration - acceleration.z * duration / 2 };
  return { velocity, acceleration };
}
export function pathClearance(origin: Point, target: Point, duration: number, bend: number, obstacles: Barrier[], pitchWidth: number) {
  const path = trajectory(origin, target, duration, bend);
  let score = 0;
  for (let i = 1; i < 80; i++) {
    const p = trajectoryPoint(origin, path.velocity, path.acceleration, duration * i / 80);
    if (Math.abs(p.z) > pitchWidth - .2) score -= 2;
    for (const o of obstacles) {
      if (p.y > o.height + .18) continue;
      const clearance = Math.hypot(p.x - o.x, p.z - o.z) - o.radius - .18;
      if (clearance < .45) score -= (.45 - clearance) * 3;
    }
  }
  return score;
}
export function calculateArcadeShot(c: ShotContext, tuning: ShootingTuning = defaultTuning) {
  const random = seededRandom(c.seed), forward = Math.max(.1, c.goalX - c.origin.x);
  const distance = Math.hypot(forward, c.origin.z), angle = forward / distance;
  const { power, intendedPower, powerCapacity, powerError, launchSpeed } = automaticShotPower(c);
  // Composed close finishes use more of the goal rather than feeding the
  // keeper the same inset lane at every distance. Keep a margin inside the posts.
  const corner = .78 + .12 * clamp((10 - distance) / 5) * clamp(c.finishing / 100);
  const lanes = [-corner, -.4, 0, .4, corner].map(f => {
    const z = f * c.halfWidth;
    const obstruction = c.obstacles.reduce((total, o) => {
      const t = (o.x - c.origin.x) / forward;
      return total + (t > 0 && t < 1 && Math.abs(c.origin.z + (z - c.origin.z) * t - o.z) < o.radius + .2 ? 1 : 0);
    }, 0);
    const exposed = c.keeper ? Math.abs(z - c.keeper.z) / (2 * c.halfWidth) : 1;
    return { z, obstruction, score: exposed * .7 - obstruction * .3 - Math.abs(z) * .015 };
  }).sort((a, b) => b.score - a.score);
  const lane = lanes[0];
  const modifiers = {
    shooting: (c.shooting - 50) / 100 * .22,
    finishing: (c.finishing - 50) / 100 * .38,
    distance: -clamp(distance / 35, 0, 1.5) * tuning.distanceWeight,
    angle: -(1 - angle) * tuning.angleWeight,
    pressure: -clamp(c.pressure) * tuning.pressureWeight,
    bodyOrientation: -.06 * (1 - Math.cos(c.facing - Math.atan2(-c.origin.z, forward))) / 2,
    movement: -.04 * clamp(c.speed / 7), stamina: -.08 * (1 - clamp(c.stamina / 100)),
    chemistry: c.chemistry ? .06 : 0, burn: c.burn ? .13 : 0,
    ballHeight: -clamp(Math.abs(c.origin.y - .18) / 3) * .04,
  };
  const quality = clamp(.78 + Object.values(modifiers).reduce((a, b) => a + b, 0), .08, .97);
  const intendedTarget = { x: c.goalX, y: .35 + random() * .65, z: lane.z };
  const mishit = random() < .015 + (1 - quality) * .12;
  const error = tuning.accuracyScale * (mishit ? 3 : .08 + (1 - quality) ** 1.6 * 4.5);
  const accuracyVariation = { z: (random() + random() - 1) * error * 2, y: (random() + random() - 1) * error };
  const actualTarget = { x: c.goalX, y: Math.max(.2, intendedTarget.y + accuracyVariation.y), z: intendedTarget.z + accuracyVariation.z };
  const duration = Math.max(.18, distance / launchSpeed);
  const magnitude = curveForPower(power, distance, c.technique, tuning);
  const left = pathClearance(c.origin, actualTarget, duration, -magnitude, c.obstacles, c.pitchHalfWidth);
  const right = pathClearance(c.origin, actualTarget, duration, magnitude, c.obstacles, c.pitchHalfWidth);
  const direction = tuning.direction || (Math.abs(right - left) < 1e-8 ? c.preferredFoot || (c.origin.z > 0 ? -1 : 1) : right > left ? 1 : -1);
  const curvature = c.curled ? magnitude : 0;
  const path = trajectory(c.origin, actualTarget, duration, curvature * direction);
  const characteristics = c.burn ? 'Burn-powered strike' : c.origin.y > 1.2 ? 'Header' : c.origin.y > .5 ? 'Volley' : distance < 7 ? 'Close-range finish' : distance > 22 ? 'Long-range power shot' : power > .7 ? 'Driven strike' : 'Placed finish';
  const estimatedProbability = clamp(quality * (c.keeper ? .8 - c.keeper.ability / 250 + Math.abs(lane.z - c.keeper.z) * .08 : 1) * (lane.obstruction ? .6 : 1), .01, .98);
  return { chanceQuality: quality, estimatedProbability, intendedTarget, actualTarget, accuracyVariation,
    origin: { ...c.origin }, duration, velocity: path.velocity, acceleration: path.acceleration,
    requestedType: c.curled ? 'Curled' as const : 'Standard' as const, characteristics,
    curveDirection: c.curled ? direction : 0, curvature, power, intendedPower, powerCapacity, powerError, launchSpeed, seed: c.seed,
    distance, angle, directLaneObstructed: lane.obstruction > 0, exposedGoalArea: lanes.filter(l => !l.obstruction).length / lanes.length,
    modifiers, shooting: c.shooting, finishing: c.finishing };
}
export function pairedComparison(c: ShotContext, tuning: ShootingTuning = defaultTuning) {
  const standard = calculateArcadeShot({ ...c, curled: false }, tuning);
  const curled = calculateArcadeShot({ ...c, curled: true }, tuning);
  const end = (s: ArcadeShot) => trajectoryPoint(s.origin, s.velocity, s.acceleration, s.duration);
  const a = end(standard), b = end(curled);
  const deviation = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const reproducible = JSON.stringify(curled) === JSON.stringify(calculateArcadeShot({ ...c, curled: true }, tuning));
  const increasingCurve = [.2, .4, .6, .8, 1].map(power => curveForPower(power, standard.distance, c.technique, tuning));
  return { standard, curled, deviation, passed: deviation <= tuning.endpointTolerance && reproducible && increasingCurve.every((n, i) => !i || n >= increasingCurve[i - 1]), reproducible, increasingCurve };
}


// One pending intention, consumed once at contact. Repeated taps replace it;
// they never accumulate a chain of automatic shots after the ball arrives.
export class ArcadeShotBuffer {
  private pending: { curled: boolean; expires: number } | null = null;
  queue(curled: boolean, now: number) { this.pending = { curled, expires: now + 2500 }; }
  peek(now: number) {
    if (this.pending && now > this.pending.expires) this.pending = null;
    return this.pending;
  }
  take(now: number) { const request = this.peek(now); this.pending = null; return request; }
  clear() { this.pending = null; }
}

/** The calculator attacks +X; mirror its inputs and flight for either half/team. */
export function calculateDirectedArcadeShot(c: ShotContext, direction: 1 | -1, tuning = defaultTuning): ArcadeShot {
  const shot = calculateArcadeShot({ ...c,
    origin: { ...c.origin, x: c.origin.x * direction }, goalX: c.goalX * direction,
    facing: Math.atan2(Math.sin(c.facing), Math.cos(c.facing) * direction),
    keeper: c.keeper && { ...c.keeper, x: c.keeper.x * direction },
    obstacles: c.obstacles.map(o => ({ ...o, x: o.x * direction })),
  }, tuning);
  return { ...shot, origin: { ...shot.origin, x: shot.origin.x * direction },
    intendedTarget: { ...shot.intendedTarget, x: shot.intendedTarget.x * direction },
    actualTarget: { ...shot.actualTarget, x: shot.actualTarget.x * direction },
    velocity: { ...shot.velocity, x: shot.velocity.x * direction },
    acceleration: { ...shot.acceleration, x: shot.acceleration.x * direction } };
}
export function arcadeGoalResult(target: Point, halfWidth: number, height: number) {
  if (Math.abs(Math.abs(target.z) - halfWidth) <= .14 && target.y <= height + .14) return 'Post' as const;
  if (Math.abs(target.y - height) <= .14 && Math.abs(target.z) <= halfWidth + .14) return 'Crossbar' as const;
  if (Math.abs(target.z) >= halfWidth) return 'Wide' as const;
  return target.y >= height ? 'Over' as const : 'Goal' as const;
}
