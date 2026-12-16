export type ShootingMode = 'arcade' | 'simulation';
// Keep the original stored value so existing Classic preferences survive the rename.
export const controlModeLabel = (mode: ShootingMode) => mode === 'arcade' ? 'ARCADE' : 'CLASSIC';
export const matchControlMode = (preference: ShootingMode, classicOnly: boolean): ShootingMode => classicOnly ? 'simulation' : preference;
export const initialControlMode: ShootingMode = 'arcade';
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
function browserStorage(): Storage | undefined {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export const playerControlModeKey = (number: number) => `tbfc-control-mode-p${number}`;
const playerSessionModes = new Map<number, ShootingMode>();
const playerSessionOnly = new Set<number>();
const validMode = (value: unknown): value is ShootingMode => value === 'arcade' || value === 'simulation';
// A match restriction must never overwrite a player slot's saved preference.
export function readPlayerControlMode(number: number, storage = browserStorage()): ShootingMode {
  if (!Number.isInteger(number) || number < 1) throw new RangeError('Invalid player number');
  if (playerSessionOnly.has(number)) return playerSessionModes.get(number)!;
  try {
    const saved = storage?.getItem(playerControlModeKey(number));
    if (validMode(saved)) { playerSessionModes.set(number, saved); return saved; }
  } catch {
    if (playerSessionModes.has(number)) return playerSessionModes.get(number)!;
  }
  const mode = initialControlMode;
  setPlayerControlMode(number, mode, storage);
  return mode;
}
export function setPlayerControlMode(number: number, mode: ShootingMode, storage = browserStorage()) {
  if (!Number.isInteger(number) || number < 1) throw new RangeError('Invalid player number');
  playerSessionModes.set(number, mode);
  try {
    storage?.setItem(playerControlModeKey(number), mode);
    if (storage) playerSessionOnly.delete(number); else playerSessionOnly.add(number);
  } catch { playerSessionOnly.add(number); }
}
export const toggleControlMode = (mode: ShootingMode): ShootingMode => mode === 'arcade' ? 'simulation' : 'arcade';
export function controlModeForSeat(seat: { controlMode: ShootingMode } | undefined, fallback: ShootingMode): ShootingMode {
  return seat?.controlMode ?? fallback;
}
