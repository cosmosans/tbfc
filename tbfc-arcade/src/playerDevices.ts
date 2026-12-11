/** A player can use keyboard plus one unclaimed controller, or a dedicated device. */
export type PlayerDevice = { device: number; sharedController?: boolean };
export function playerPad<T extends { index: number }>(seat: PlayerDevice, seats: readonly PlayerDevice[], pads: readonly (T | null)[]): T | undefined {
  if (seat.device >= 0) return pads.find(p => p?.index === seat.device) ?? undefined;
  const shared = seat.sharedController ?? seats.length === 1;
  return shared ? pads.find(p => p && !seats.some(s => s.device === p.index)) ?? undefined : undefined;
}
