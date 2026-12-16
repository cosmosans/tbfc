/** The marked 4.4 × 9.2 penalty area, including its boundary lines. */
export function inPenaltyArea(x: number, z: number, attackingDirection: number) {
  const forward = x * attackingDirection;
  return forward >= 16.6 && forward <= 21 && Math.abs(z) <= 4.6;
}
export function penaltyForFoul(x: number, z: number, attackingDirection: number, goalkeepers: number, practice: boolean) {
  return goalkeepers > 0 && !practice && inPenaltyArea(x, z, attackingDirection);
}
