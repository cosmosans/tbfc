import { bios, type PlayerRole } from './lineupRoles.ts';
import { opponentAttributes } from './opponentAttributes.ts';

// Freeze identity by original roster ID, never by the current starting lineup.
// Each original opponent squad has one central midfielder (slot 5). Alternate
// these across the club roster; odd-sized totals differ by at most one.
const midfieldIds = Object.values(opponentAttributes).flatMap(roster =>
  Object.values(roster).filter(player => player.id.endsWith(':player:5')).map(player => player.id)
).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
const midfieldRoles = new Map(midfieldIds.map((id, index) =>
  [id, index % 2 === 0 ? 'Defender' : 'Attacker'] as const));
export function playerRole(club: string, name: string): PlayerRole {
  if (club === 'Turf Burners FC') return bios[name]?.[1] ?? 'Attacker';
  const id = opponentAttributes[club]?.[name]?.id;
  if (!id) return 'Attacker';
  const slot = Number(id.split(':').at(-1));
  if (slot === 11) return 'Goalkeeper';
  if (slot === 5) return midfieldRoles.get(id)!;
  // The original front three stay attackers and back pair stay defenders.
  // Bench players receive permanent alternating roles as well.
  return slot <= 3 || slot === 7 || slot === 9 ? 'Attacker' : 'Defender';
}
