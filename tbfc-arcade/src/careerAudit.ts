import type {Career} from './careerSeason.ts'
import {developmentConfig} from './careerDevelopment.ts'
import {performanceConfig,positionWeights} from './careerPerformance.ts'

/** Local export only: omit team chat and unrelated browser/account data. */
export function careerAudit(c:Career){
 const seasons=[...c.history.map(s=>({season:s.season,division:s.division,reports:s.reports})),{season:c.season,division:c.division,reports:c.reports}];
 return {
  format:'tbfc-career-audit',version:1,exportedAt:new Date().toISOString(),
  career:{id:c.id,player:c.player,rosterId:c.development?.rosterId,type:c.careerType,xp:c.xp,currentAttributes:c.attributes,development:c.development},
  currentTuning:{development:structuredClone(developmentConfig),performance:structuredClone(performanceConfig),positionWeights},
  notes:[
   'Each individual report snapshots its development tuning, action totals, reward breakdown and attribute changes.',
   'Raw action traces are collected only while Developer Mode is enabled. Audit traces never award progression.',
   'At most 1,000 trace events are retained per fixture. auditDropped reports omitted trace events; aggregate statistics remain complete.',
   'Movement snapshots are sampled once per football minute. Total distance includes active sliding and excludes resets/replays.',
   'Full simulations have result events but no verified human-action evidence or attribute development.',
   'The file contains game data only and is downloaded locally. It is not automatically sent anywhere.',
  ],
  seasons:seasons.map(s=>({...s,summary:{fixtures:s.reports.length,xp:s.reports.reduce((n,r)=>n+(r.xpEarned??0),0),
   ratedFixtures:s.reports.filter(r=>r.individual?.stars!==null&&r.individual?.stars!==undefined).length,
   playerOfTheMatchFixtures:s.reports.filter(r=>(r.individual?.stars??0)>=4.5).length,
   fiveStarFixtures:s.reports.filter(r=>r.individual?.stars===5).length,
   gains:s.reports.reduce((totals,r)=>{for(const [stat,change] of Object.entries(r.individual?.changes??{}))if(change)totals[stat]=(totals[stat]??0)+change.after-change.before;return totals},{} as Record<string,number>),
  }})),
 }
}
