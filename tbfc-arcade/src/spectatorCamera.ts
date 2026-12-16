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
  return watchingFromBench && careerSidelineSupported(mode, careerType) && onBench && !onPitch;
}

/** A named career Burner can leave either control mode; simulations have no human to withdraw. */
export function careerSidelineSupported(mode: string | undefined, careerType: string | undefined) {
  return (mode === 'burner' || mode === 'team') && (careerType === 'player' || careerType === 'captain');
}

/** Side Select's empty list is explicit AI-only play, regardless of game mode. */
export function spectatorCameraAvailable(humanCount: number, watchingCareer = false) {
  return humanCount === 0 || watchingCareer;
}
