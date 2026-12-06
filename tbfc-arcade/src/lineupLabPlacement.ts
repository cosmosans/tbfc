/** A pickup never mutates the lineup. Commit one atomic move/swap on drop. */
export function placeBurner(slots: readonly (string | null)[], name: string, target: number | null) {
  const next = [...slots];
  const source = next.indexOf(name);
  if (target === null) {
    if (source >= 0) next[source] = null;
    return next;
  }
  if (!Number.isInteger(target) || target < 0 || target >= next.length) return next;
  if (source === target) return next;
  if (source >= 0) next[source] = next[target];
  next[target] = name;
  return next;
}

/** Nearest center wins; callers restrict candidates to the pitch or bench. */
export function nearestPosition(x: number, y: number, positions: readonly {slot: number; x: number; y: number}[]) {
  let closest: number | null = null, distance = Infinity;
  for (const position of positions) {
    const next = (position.x - x) ** 2 + (position.y - y) ** 2;
    if (next < distance) { distance = next; closest = position.slot; }
  }
  return closest;
}
