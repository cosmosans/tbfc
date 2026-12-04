/** Walk outside the pitch, sliding along its perimeter without crossing either line. */
export function walkOutsidePitch(x: number, z: number, dx: number, dz: number, halfLength: number, halfWidth: number, clearance = .35) {
  const length = halfLength + clearance, width = halfWidth + clearance;
  let nextX = x + dx, nextZ = z + dz;
  if (Math.abs(z) < width) {
    if (x <= -length) nextX = Math.min(nextX, -length);
    else if (x >= length) nextX = Math.max(nextX, length);
  }
  if (Math.abs(nextX) < length) {
    if (z <= -width) nextZ = Math.min(nextZ, -width);
    else if (z >= width) nextZ = Math.max(nextZ, width);
  }
  return {x: nextX, z: nextZ};
}
export function spectatorAxis(value: number) {
  return Math.abs(value) < .18 ? 0 : Math.sign(value) * Math.min(1, (Math.abs(value) - .18) / .82);
}

export function careerSpectatorAllowed(watchingFromBench: boolean, mode: string | undefined, careerType: string | undefined, onBench: boolean, onPitch: boolean) {
  return watchingFromBench && mode === 'burner' && careerType !== 'team' && onBench && !onPitch;
}
