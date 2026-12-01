import { clamp, trajectoryPoint, type ArcadeShot, type Barrier, type Point, type ShotContext } from './arcadeShooting.ts';
import { keeperContact, keeperCover, keeperDivePosition } from './shootingKeeper.ts';
export type Outcome = 'Goal' | 'Save' | 'Block' | 'Wide' | 'Woodwork' | 'In flight';
export type ShotFlight = {
  shot: ArcadeShot; position: Point; velocity: Point; acceleration: Point; age: number;
  outcome: Outcome; resolvedAt: number; deflected: boolean; keeperStart: Point | null;
  trail: Point[]; blocked: boolean; saved: boolean; woodwork: boolean;
};
export function newFlight(shot: ArcadeShot): ShotFlight {
  return { shot, position: { ...shot.origin }, velocity: { ...shot.velocity }, acceleration: { ...shot.acceleration }, age: 0,
    outcome: 'In flight', resolvedAt: 0, deflected: false, keeperStart: null, trail: [{ ...shot.origin }], blocked: false, saved: false, woodwork: false };
}
export function selectThreat(balls: ShotFlight[], keeperX: number) {
  return balls.filter(b => b.outcome === 'In flight' && b.velocity.x > .1 && b.position.x < keeperX + .2)
    .sort((a, b) => (keeperX - a.position.x) / a.velocity.x - (keeperX - b.position.x) / b.velocity.x)[0];
}
export function stepKeeper(keeper: Point, threat: ShotFlight | undefined, dt: number, homeX: number, tracking: number, ability: number, idleBallZ = 0) {
  if (!threat) {
    keeper.x += clamp(homeX - keeper.x, -6 * dt, 6 * dt);
    keeper.z += clamp(keeperCover(idleBallZ, tracking) - keeper.z, -3 * dt, 3 * dt);
    keeper.y *= Math.exp(-7 * dt);
    return;
  }
  threat.keeperStart ??= { ...keeper };
  const remaining = Math.max(0, (keeper.x - threat.position.x) / Math.max(.1, threat.velocity.x));
  // Follow the evolving flight using the ordinary match dive response. No outcome roll.
  const reach = threat.position.z + threat.velocity.z * remaining;
  const t = clamp(threat.age / threat.shot.duration * (.4 + ability / 160));
  const p = keeperDivePosition(threat.keeperStart.x, threat.keeperStart.z, homeX, reach, t, threat.position.y, true);
  keeper.x = p.x; keeper.z = p.z; keeper.y = p.y;
}
export function stepFlight(b: ShotFlight, dt: number, world: Pick<ShotContext, 'goalX' | 'halfWidth' | 'goalHeight' | 'pitchHalfWidth' | 'obstacles'>, keeper: (Point & { ability: number }) | null) {
  const previous = { ...b.position };
  b.age += dt;
  const next = trajectoryPoint(b.position, b.velocity, b.acceleration, dt);
  b.position = next;
  b.velocity.x += b.acceleration.x * dt; b.velocity.y += b.acceleration.y * dt; b.velocity.z += b.acceleration.z * dt;
  const resolve = (outcome: Outcome) => { if (b.outcome === 'In flight') { b.outcome = outcome; b.resolvedAt = b.age; } };
  const deflect = () => { b.deflected = true; b.acceleration = { x: 0, y: -17, z: 0 }; };
  // Swept cylinders prevent fast shots tunneling through the physical mannequins.
  for (const o of world.obstacles) {
    const hit = barrierContact(previous, next, o);
    if (!hit) continue;
    const normalX = (hit.x - o.x) / hit.radius, normalZ = (hit.z - o.z) / hit.radius;
    const dot = b.velocity.x * normalX + b.velocity.z * normalZ;
    if (dot >= 0) continue;
    b.position = { x: hit.x + normalX * .005, y: hit.y, z: hit.z + normalZ * .005 };
    b.velocity.x -= 1.65 * dot * normalX; b.velocity.z -= 1.65 * dot * normalZ;
    b.blocked = true; deflect(); break;
  }
  if (keeper && !b.saved) {
    const contact = keeperContact(previous, b.position, keeper, .75 + keeper.ability / 200);
    if (contact) {
      b.position = contact; b.saved = true; resolve('Save'); deflect();
      // Slow shots are held briefly; hard shots parry back into the pitch.
      const catchable = Math.hypot(b.velocity.x, b.velocity.z) < 24 + keeper.ability * .08;
      b.velocity = catchable ? { x: 0, y: 0, z: 0 } : { x: -Math.abs(b.velocity.x) * .35, y: 2.5, z: b.velocity.z * .35 };
      if (catchable) b.acceleration = { x: 0, y: 0, z: 0 };
    }
  }
  if (previous.x < world.goalX && b.position.x >= world.goalX) {
    const t = (world.goalX - previous.x) / (b.position.x - previous.x);
    const z = previous.z + (b.position.z - previous.z) * t, y = previous.y + (b.position.y - previous.y) * t;
    const post = Math.abs(Math.abs(z) - world.halfWidth) <= .14 && y <= world.goalHeight + .14;
    const bar = Math.abs(y - world.goalHeight) <= .14 && Math.abs(z) <= world.halfWidth + .14;
    if (post || bar) {
      b.woodwork = true; resolve('Woodwork'); deflect();
      b.position.x = world.goalX - .15; b.velocity.x = -Math.abs(b.velocity.x) * .55;
      if (bar) b.velocity.y = -Math.abs(b.velocity.y) * .5;
    } else if (Math.abs(z) < world.halfWidth && y < world.goalHeight) {
      resolve('Goal'); deflect(); b.velocity.x *= .15; b.velocity.z *= .15;
    } else resolve(b.blocked ? 'Block' : 'Wide');
  }
  if (b.position.y < .18) {
    b.position.y = .18;
    b.velocity.y = b.velocity.y < -1.5 ? -b.velocity.y * .35 : 0;
    if (!b.deflected && b.age < b.shot.duration) deflect();
    const speed = Math.hypot(b.velocity.x, b.velocity.z), retention = Math.max(0, 1 - 6 * dt / Math.max(.001, speed));
    b.velocity.x *= retention; b.velocity.z *= retention;
  }
  if (b.position.x > world.goalX + 1.5 && b.outcome === 'Goal') {
    b.position.x = world.goalX + 1.5; b.velocity.x = -Math.abs(b.velocity.x) * .2;
  }
  if (Math.abs(b.position.z) > world.pitchHalfWidth + 1 || b.position.x < -world.goalX - 1 || b.age > b.shot.duration + 3 || (b.blocked && Math.hypot(b.velocity.x, b.velocity.z) < 1)) resolve(b.blocked ? 'Block' : 'Wide');
  if (b.trail.length < 400 && (b.age * 30 | 0) > (b.age - dt) * 30) b.trail.push({ ...b.position });
}
export function barrierContact(a: Point, b: Point, o: Barrier) {
  const dx = b.x - a.x, dz = b.z - a.z, ox = a.x - o.x, oz = a.z - o.z, radius = o.radius + .18;
  const aa = dx * dx + dz * dz, bb = 2 * (ox * dx + oz * dz), cc = ox * ox + oz * oz - radius * radius;
  const discriminant = bb * bb - 4 * aa * cc;
  if (aa < 1e-12 || discriminant < 0) return null;
  const t = cc < 0 ? 0 : (-bb - Math.sqrt(discriminant)) / (2 * aa);
  const y = a.y + (b.y - a.y) * t;
  return t >= 0 && t <= 1 && y <= o.height + .18 ? { x: a.x + dx * t, z: a.z + dz * t, y, radius } : null;
}
export function simulateFlight(shot: ArcadeShot, c: ShotContext, tracking = .45) {
  const b = newFlight(shot), keeper = c.keeper ? { ...c.keeper, y: 0 } : null;
  for (let i = 0; i < 1440 && b.outcome === 'In flight'; i++) {
    if (keeper) stepKeeper(keeper, selectThreat([b], keeper.x), 1 / 120, c.goalX - 1.4, tracking, keeper.ability);
    stepFlight(b, 1 / 120, c, keeper);
  }
  return b;
}
