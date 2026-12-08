import type { Career } from './careerSeason.ts';
export const vibeConfig = { consequencesEnabled: false, initialScore: 70, thresholds: [0,20,40,60,80] };
export const vibeStates = ['Taking a Break','Disengaging','Frustrated','Settled','Thriving'] as const;
export type VibeState = { score: number; events: {id:string; kind:string; season:number; round:number; day:number}[] };
export function initializeVibes(c: Career) {
  if (!c.captain) return;
  const states=c.captain.vibes ??= {};
  for (const id of Object.keys(c.captain.development ?? {})) {
    if (id===c.captain.playerId) continue;
    const old=states[id] as VibeState | number | undefined;
    states[id]=typeof old==='number' ? {score:Math.max(0,Math.min(100,(old-1)*20+10)),events:[]} : old ?? {score:vibeConfig.initialScore,events:[]};
  }
  delete states[c.captain.playerId];
}
export function recordVibeEvent(c:Career,id:string,eventId:string,kind:string) {
  const state=c.captain?.vibes?.[id];
  if (!state || state.events.some(e=>e.id===eventId)) return;
  state.events.push({id:eventId,kind,season:c.season,round:c.round,day:c.day});
  // Deliberately inert: no attendance or attribute consequences in this milestone.
}
export function vibeLabel(state?:VibeState) {
  const tier=vibeConfig.thresholds.filter(t=>(state?.score??vibeConfig.initialScore)>=t).length-1;
  return vibeStates[Math.max(0,Math.min(4,tier))];
}
export function vibeMarkup(state?:VibeState) {
  const label=vibeLabel(state), i=vibeStates.indexOf(label);
  // The sheet runs from Thriving to Taking a Break, opposite the score tiers.
  return `<span class="cc-vibe cc-vibe-${i}"><span class="cc-vibe-icon" style="background-position:${(4-i)*25}% 0" aria-hidden="true"></span><span>${label}</span></span>`;
}
