import type { Career, Report } from './careerSeason.ts';
import type { SquadPlayerDevelopment } from './squadDevelopment.ts';
import type { Attribute } from './careerDevelopment.ts';

/** Read-only projections. Opening a profile must never settle rewards or alter a save. */
export function burnerMatches(c: Career, p: SquadPlayerDevelopment) {
  const id = p.development.rosterId;
  return [...c.history, { season: c.season, reports: c.reports }].flatMap(season =>
    season.reports.map((report, round) => {
      const evidence = report.squadEvidence?.[p.name];
      const growth = report.squadGrowth?.[p.name] ?? p.history.find(h => h.season === season.season && h.round === round);
      const appeared = report.played.includes(p.name);
      const attendance = report.captainAttendance?.[id];
      const award = c.captain?.recognition?.find(r => r.season === season.season && r.round === round && r.award?.recipientId === id);
      const individual = report.individual?.rosterId === id ? report.individual : undefined;
      const score = report.pens ?? report.score;
      const simulated = report.simulated || report.mode === 'sim';
      const partial = report.simulatedFrom !== undefined;
      return {
        key: `${season.season}:${round}`, season: season.season, round, report, evidence, growth, award,
        appeared, simulated, partial,
        status: appeared ? (simulated ? 'Simulated' : partial ? 'Played + simulated' : 'Played')
          : attendance === 'available' ? 'Available · unused' : attendance === 'unavailable' ? 'Unavailable'
          : attendance === 'vibe-break' ? 'Vibe-related absence' : 'Did not play · availability unrecorded',
        role: report.events?.some(e => e.kind === 'substitution' && e.club === 0 && e.incoming === p.name) ? 'Substitute'
          : simulated && appeared && !partial ? 'Starter' : 'Starting status unrecorded',
        positions: Object.entries(evidence?.positionMinutes ?? {}).filter(([, minutes]) => minutes > 0).map(([position]) => position),
        minutes: appeared ? evidence?.minutes ?? growth?.minutes ?? null : 0,
        goals: report.goals.filter(g => g.club === 0 && !g.ownGoal && g.player === p.name).length,
        // Older simulations did not record assists. Missing evidence is not a zero.
        assists: simulated && !evidence && !report.goals.some(g => g.assist) ? null
          : report.goals.filter(g => g.club === 0 && !g.ownGoal && g.assist === p.name).length,
        grade: individual?.stars ?? null,
        result: score[0] > score[1] ? 'W' : score[0] < score[1] ? 'L' : 'D',
      };
    }),
  ).sort((a, b) => a.season - b.season || a.round - b.round);
}
export type BurnerMatch = ReturnType<typeof burnerMatches>[number];

export function burnerDevelopmentEvents(c: Career, p: SquadPlayerDevelopment) {
  const matches = p.history.map(h => ({
    id: `match:${h.fixtureId}`, season: h.season, round: h.round, day: 5,
    title: `Match · ${h.opponent || 'Opponent unrecorded'}`, changes: h.changes, growth: h,
  }));
  const practice = (c.captain?.training?.weeks ?? []).flatMap(w => w.sessions.flatMap(s => {
    const changes = s.result?.changes[p.development.rosterId];
    if (!s.completed || !s.result || s.result.valid === false || !changes) return [];
    const opportunity = w.opportunities.find(o => o.id === s.opportunityId);
    return [{ id: `practice:${w.key}:${s.opportunityId}`, season: s.result.season, round: s.result.round,
      day: s.result.day, title: `Practice · ${opportunity?.drill ?? 'Recorded session'}`, changes, growth: undefined }];
  }));
  return [...matches, ...practice].sort((a, b) => a.season - b.season || a.round - b.round || a.day - b.day);
}
export type BurnerDevelopmentEvent = ReturnType<typeof burnerDevelopmentEvents>[number];

export function burnerAttributeSeries(c: Career, p: SquadPlayerDevelopment, attribute: Attribute, seasonOnly: boolean) {
  const events = burnerDevelopmentEvents(c, p).filter(e => !seasonOnly || e.season === c.season);
  const first = events.find(e => e.changes[attribute])?.changes[attribute];
  // A recorded pre-event value is the earliest reliable baseline for this range.
  const start = first?.before ?? p.attributes[attribute];
  const progress = first?.progressBefore ?? p.development.progress[attribute] ?? 0;
  const points = [{ label: events.length ? 'Before first recorded event' : 'Current recorded value',
    value: Math.min(99, start + progress / 8), event: undefined as BurnerDevelopmentEvent | undefined }];
  for (const event of events) {
    const change = event.changes[attribute];
    if (change) points.push({ label: `S${event.season} · Match week ${event.round + 1} · ${event.title}`,
      value: Math.min(99, change.after + change.progressAfter / 8), event });
  }
  return { points, start, recorded: events.length > 0 };
}

export function burnerSeasonSummary(c: Career, p: SquadPlayerDevelopment) {
  const rows = burnerMatches(c, p).filter(r => r.season === c.season);
  const appearances = rows.filter(r => r.appeared);
  return {
    appearances: appearances.length,
    minutes: appearances.reduce((sum, r) => sum + (r.minutes ?? 0), 0),
    minutesComplete: appearances.every(r => r.minutes !== null),
    goals: rows.reduce((sum, r) => sum + r.goals, 0),
    assists: rows.reduce((sum, r) => sum + (r.assists ?? 0), 0),
    assistsComplete: rows.every(r => r.assists !== null),
    awards: rows.filter(r => r.award).length,
    tackles: rows.some(r => r.evidence) ? rows.reduce((sum,r) => sum + (r.evidence?.tackles ?? 0),0) : null,
    interceptions: rows.some(r => r.evidence?.interceptions !== undefined) ? rows.reduce((sum,r) => sum + (r.evidence?.interceptions ?? 0),0) : null,
    passes: rows.some(r => r.evidence) ? rows.reduce((sum,r) => sum + (r.evidence?.passesCompleted ?? 0),0) : null,
  };
}

/** Snapshot only known attendance at match commitment; never infer a historical absence from today's Vibe. */
export function snapshotCaptainAttendance(c: Career, report: Report) {
  if (!c.captain || report.captainAttendance) return;
  report.captainAttendance = Object.fromEntries(Object.entries(c.captain.development ?? {}).map(([id, p]) => {
    const answer = c.week.events.filter(e => e.name === p.name && e.day <= 5).at(-1)?.answer;
    return [id, report.played.includes(p.name) || id === c.captain!.playerId || answer === 'Yes' || answer === 'Late'
      ? 'available' : answer === 'No' ? 'unavailable' : 'unknown'];
  }));
}
