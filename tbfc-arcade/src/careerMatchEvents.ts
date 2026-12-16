import type { Report } from './careerSeason';

export type CareerMatchEvent = {
  kind: 'goal' | 'yellow' | 'substitution';
  minute: number;
  club: number;
  player: string;
  incoming?: string;
  assist?: string;
};

export function careerMatchEvents(report: Report): CareerMatchEvent[] {
  const events: CareerMatchEvent[] = report.goals.map(goal => ({
    kind: 'goal', minute: goal.minute, club: goal.club, player: goal.player, assist: goal.assist,
  }));
  events.push(...(report.events ?? []));
  return events.sort((a, b) => a.minute - b.minute);
}

export function careerSeasonPlayerStats(reports: Report[], name: string) {
  return {
    appearances: reports.filter(report => report.played.includes(name)).length,
    goals: reports.reduce((sum, report) => sum + report.goals.filter(goal => !goal.ownGoal && goal.club === 0 && goal.player === name).length, 0),
    assists: reports.reduce((sum, report) => sum + report.goals.filter(goal => !goal.ownGoal && goal.club === 0 && goal.assist === name).length, 0),
    yellow: reports.reduce((sum, report) => sum + (report.events
      ? report.events.filter(event => event.kind === 'yellow' && event.club === 0 && event.player === name).length
      : Number(report.bookedPlayers?.includes(name) ?? false)), 0),
  };
}

export function careerSubstitutionEvents(before: string[], after: string[], minute: number, club: number): NonNullable<Report['events']> {
  const outgoing = before.filter(name => !after.includes(name));
  const incoming = after.filter(name => !before.includes(name));
  return outgoing.map((player, i) => ({ kind: 'substitution', minute, club, player, incoming: incoming[i] }));
}

export type CareerTimelineEntry = CareerMatchEvent | {
  kind: 'divider'; minute: number; label: string;
};
export function careerTimelineEntries(report: Report): CareerTimelineEntry[] {
  const entries: CareerTimelineEntry[] = [{ kind: 'divider', minute: 0, label: 'Kick Off' }, ...careerMatchEvents(report)];
  entries.push({ kind: 'divider', minute: 25, label: 'Half Time' });
  const simulationStart = report.simulatedFrom ?? (report.simulated ? 0 : undefined);
  if (simulationStart !== undefined)
    entries.push({ kind: 'divider', minute: simulationStart, label: 'Simulation Started' });
  entries.push({ kind: 'divider', minute: 50, label: 'Full Time' });
  return entries.sort((a, b) => a.minute - b.minute);
}

// Starting on the bench does not count as having requested/received a substitution.
export function careerSidesLocked(mode:string|undefined, player:string|undefined, onField:readonly string[], events:readonly CareerMatchEvent[]) {
  return mode === 'burner' && (onField.includes(player ?? '') ||
    !events.some(event => event.kind === 'substitution' && event.club === 0 && event.player === player));
}
