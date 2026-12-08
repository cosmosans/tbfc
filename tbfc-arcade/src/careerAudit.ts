import {careerStadiumNames} from "./careerStadiums.ts"
import type {Career} from './careerSeason.ts'
import {developmentConfig} from './careerDevelopment.ts'
import {performanceConfig,positionWeights} from './careerPerformance.ts'
import {captainXpRules} from './captainCareer.ts'
import {trainingConfig} from './captainTraining.ts'
import {vibeConfig} from './captainVibe.ts'

/** Local export only: omit team chat and unrelated browser/account data. */
export function careerAudit(c:Career){
 const seasons=[...c.history.map(s=>({season:s.season,division:s.division,reports:s.reports})),{season:c.season,division:c.division,reports:c.reports}];
 return {
  format:'tbfc-career-audit',version:2,exportedAt:new Date().toISOString(),
  career:{id:c.id,player:c.player,rosterId:c.captain?.playerId??c.development?.rosterId,type:c.careerType,xp:c.xp,currentAttributes:c.attributes,development:c.development,season:c.season,round:c.round,day:c.day,division:c.division},
  currentTuning:{development:structuredClone(developmentConfig),performance:structuredClone(performanceConfig),positionWeights,...(c.captain?{captainXp:structuredClone(captainXpRules),training:structuredClone(trainingConfig),vibe:structuredClone(vibeConfig)}:{})},
  notes:[
   'Stadiums are recorded for matches completed after the rotation update. Older reports have no recorded venue; missing venues are not reconstructed.',
   'Each individual report snapshots its development tuning, action totals, reward breakdown and attribute changes.',
   'Raw action traces are collected only while Developer Mode is enabled. Audit traces never award progression.',
   'At most 1,000 trace events are retained per player per fixture. auditDropped reports omitted trace events; aggregate statistics remain complete.',
   'Movement snapshots are sampled once per football minute. Total distance includes active sliding and excludes resets/replays.',
   c.captain
    ? 'Captain simulations can award squad development from generated evidence. Simulated reports are labeled; their evidence is not a live action trace. In partial simulations, squad evidence covers only the played portion.'
    : 'Player Career full simulations have result events but no verified human-action evidence or attribute development.',
   ...(c.captain?[
    'Captain squad human* fields represent qualifying actions by that Burner, including AI actions; they do not identify human control.',
    'Squad traces start only in new matches launched with Developer Mode enabled. Older reports retain their original evidence and cannot be backfilled.',
    'Training includes recorded metrics, scheduling logs, commitments, reward IDs, and before/after development. These are aggregate drill records, not raw frame-by-frame traces. New results snapshot tuning; older results may not.',
    'Vibe uses 15 notches. Recognition, completed requested training and unmet weekly requests record adjustments; attendance and attributes are not changed by Vibe.',
   ]:[]),
   'The file contains game data only and is downloaded locally. It is not automatically sent anywhere.',
  ],
  ...(c.captain?{captain:{
   playerId:c.captain.playerId,leadershipXp:c.captain.leadershipXp,
   squad:structuredClone(c.captain.development??{}),
   training:structuredClone(c.captain.training??null),
   vibes:structuredClone(c.captain.vibes??{}),
   recognition:structuredClone(c.captain.recognition??[]),
   rewardedEvents:[...c.captain.rewardedEvents],
   currentLineup:structuredClone(c.week.sheet),
   lineupDraft:structuredClone(c.captain.lineupDraft??null),
  }}:{}),
  seasons:seasons.map(s=>({...s,stadiums:s.reports.map((r,index)=>({matchday:index+1,id:r.stadium??null,name:r.stadium?careerStadiumNames[r.stadium]:null})),summary:{fixtures:s.reports.length,
   ...(c.captain?{captainXp:s.reports.reduce((n,r)=>n+(r.captainXpEarned??0),0),
    squadGains:s.reports.reduce((totals,r)=>{
     for(const [name,entry] of Object.entries(r.squadGrowth??{})){
      const player=totals[name]??={};
      for(const [stat,change] of Object.entries(entry.changes))if(change)player[stat]=(player[stat]??0)+change.after-change.before;
     }return totals;
    },{} as Record<string,Record<string,number>>),
   }:{}),xp:s.reports.reduce((n,r)=>n+(r.xpEarned??0),0),
   ratedFixtures:s.reports.filter(r=>r.individual?.stars!==null&&r.individual?.stars!==undefined).length,
   playerOfTheMatchFixtures:s.reports.filter(r=>(r.individual?.stars??0)>=4.5).length,
   fiveStarFixtures:s.reports.filter(r=>r.individual?.stars===5).length,
   gains:s.reports.reduce((totals,r)=>{for(const [stat,change] of Object.entries(r.individual?.changes??{}))if(change)totals[stat]=(totals[stat]??0)+change.after-change.before;return totals},{} as Record<string,number>),
  }})),
 }
}
