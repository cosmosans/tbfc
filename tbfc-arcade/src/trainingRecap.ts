import type { Career } from './careerSeason.ts';
import type { TrainingResult, TrainingWeek } from './captainTraining.ts';
export type TrainingRecapSession = { id: string; result: string; outcomes: string[]; message?: string };
export type TrainingRecapPlayer = {
  id: string; name: string; sessions: string[];
  changes: TrainingResult['changes'][string];
  before: number; after: number; vibeEarned: number;
  outcomes: string[]; messages: string[];
  sessionDetails?: TrainingRecapSession[];
};
export type TrainingRecap = { players: TrainingRecapPlayer[]; xp: number; dismissed?: boolean };
/** Read recorded outcomes only. Never awards or resolves anything. */
export function buildTrainingRecap(c: Career, w: TrainingWeek): TrainingRecap {
  const players = new Map<string, TrainingRecapPlayer>();
  let xp = 0;
  const relevant = w.sessions.filter(s => (!w.recapSessionIds || w.recapSessionIds.includes(s.opportunityId)) && s.status !== 'canceled');
  const order: string[] = [];
  const sessionNames = new Map<string, string[]>();
  for (const s of relevant) {
    const o = w.opportunities.find(o => o.id === s.opportunityId);
    if (!o) continue;
    const recipients = new Set([o.playerId, ...Object.entries(s.result?.changes ?? {}).filter(([, values]) => Object.values(values).some(x => x.earned > 0)).map(([id]) => id)]);
    for (const id of recipients) {
      if (!order.includes(id)) order.push(id);
      sessionNames.set(id, [...(sessionNames.get(id) ?? []), o.drill]);
    }
  }
  // Delegation resolves before stadium drills, even if selected later.
  for (const s of [...relevant].sort((a,b) => (a.result?.completionOrder ?? Infinity) - (b.result?.completionOrder ?? Infinity))) {
    if (w.recapSessionIds && !w.recapSessionIds.includes(s.opportunityId)) continue;
    if (s.status === 'canceled') continue;
    const o = w.opportunities.find(o => o.id === s.opportunityId);
    if (!o) continue;
    const r = s.result;
    xp += r?.xp ?? 0;
    const ids = new Set([o.playerId, ...Object.entries(r?.changes ?? {}).filter(([, values]) => Object.values(values).some(x => x.earned > 0)).map(([id]) => id)]);
    for (const id of ids) {
      const state = c.captain?.vibes?.[id];
      const event = r && state?.events.find(e => e.id === `${o.id}:completed`);
      let p = players.get(id);
      if (!p) {
        p = { id, name: c.captain?.development?.[id]?.name ?? o.name, sessions: [], changes: {}, before: event?.before ?? state?.score ?? 11, after: event?.before ?? state?.score ?? 11, vibeEarned: 0, outcomes: [], messages: [], sessionDetails: [] };
        players.set(id, p);
      }
      p.sessions.push(o.drill);
      for (const [attribute, x] of Object.entries(r?.changes[id] ?? {})) {
        if (!x.earned && x.after === x.before) continue;
        const key = attribute as keyof typeof p.changes, previous = p.changes[key];
        p.changes[key] = previous ? { ...x, before: previous.before, progressBefore: previous.progressBefore, earned: previous.earned + x.earned } : { ...x };
      }
      if (event?.after !== undefined) { if (!p.vibeEarned && event.before !== undefined) p.before = event.before; p.after = event.after; p.vibeEarned += event.adjustment ?? 0; }
      const outcome = r ? r.valid === false ? 'Failed · no development earned' : r.tier : s.log.some(l => l.event === 'abandoned') ? 'Abandoned · no rewards earned' : 'Not completed · no rewards earned';
      const detail: TrainingRecapSession = { id: o.id, result: `${o.drill}: ${outcome}${s.mode === 'delegate' ? ' · Delegated' : ''}`, outcomes: [] };
      p.outcomes.push(detail.result);
      if (id === o.playerId) {
        const request = c.captain?.inbox?.items.find(i => i.id === o.requestId);
        if (r?.valid !== false && r && request?.outcome === 'fulfilled') { p.outcomes.push('Request fulfilled'); detail.outcomes.push('Request fulfilled'); }
        if (r && o.commitment?.status === 'fulfilled') { p.outcomes.push('Commitment fulfilled'); detail.outcomes.push('Commitment fulfilled'); }
      }
      const message = c.captain?.inbox?.items.find(i => i.id === `${o.id}:result:${id}`);
      if (message) { p.messages.push(message.text); detail.message = message.text; }
      p.sessionDetails!.push(detail);
    }
  }
  return { players: order.map(id => ({ ...players.get(id)!, sessions: sessionNames.get(id)!, sessionDetails: players.get(id)!.sessionDetails!.sort((a,b) => relevant.findIndex(s => s.opportunityId === a.id) - relevant.findIndex(s => s.opportunityId === b.id)) })), xp };
}
