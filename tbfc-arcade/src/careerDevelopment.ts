import {ratingLabels} from './playerRatings.ts'
import type {Career} from './careerSeason'
export type Attribute=typeof ratingLabels[number]

// Experience is recognition only. It never contributes to footballing ability.
export const careerTitles = [
 [1,'Rookie'], [5,'Rising Talent'], [10,'First Team Regular'],
 [15,'Established Player'], [20,'Fan Favourite'], [25,'First Team Hero'],
 [30,'Veteran'], [40,'Club Icon'], [50,'Burner Legend'],
 [75,'Hall of Famer'], [100,'Immortal'],
] as const
export function careerLevel(xp:number){return 1+Math.floor(Math.max(0,xp)/100)}
export function careerTitle(xp:number){
 const level=careerLevel(xp)
 return [...careerTitles].reverse().find(([threshold])=>level>=threshold)![1]
}
export function careerRating(c:Career|undefined,name:string,stat:Attribute,base:number){
 if(!c||c.careerType==='team'||name!==c.player)return base
 return Math.min(99,c.attributes?.[stat]??base)
}

export const developmentConfig={version:1,targetMultiplier:.8,protectedMinimum:70,max:99,
 xpDivision:{beginners:1,d6:1.1,d5:1.2},
 developmentDivision:{beginners:1,d6:1.1,d5:1.2},
 sources:{meaningfulPass:1.2,perfectPass:1,throughBall:1,chanceCreated:3,sprintSecond:.08,tackleWon:3,goal:4,onTarget:2,resistedTackle:3,activeMinute:.3},
 limits:{Passing:24,Pace:18,Tackling:24,Finishing:24,Dribbling:18,Stamina:15},
 filtering:{minimumPassDistance:4,maximumPairPasses:5,chanceWindowSeconds:120,resistanceCooldownSeconds:60},
 pacing:{notchesPerPoint:8,goodScore:.65,greatScore:1.25,slowdownStartsAt:85,
  normalContribution:{Passing:12,Pace:8,Tackling:9,Finishing:4,Dribbling:3,Stamina:9}},
 combinations:{multiplier:1.5,windowSeconds:60,cooldownSeconds:120,minimumSprintSeconds:1.5,maximumSprintSeconds:8},
 tuningVersion:4}
export type AttributeValues=Record<Attribute,number>
export type DevelopmentState={version:1;rosterId:string;stock:AttributeValues;start:AttributeValues;multiplier:number;progress:AttributeValues;processed:string[]}
export function developmentThreshold(_rating:number){return developmentConfig.pacing.notchesPerPoint}
export function startingAttributes(stock:AttributeValues){
 const weakest=Math.min(...ratingLabels.map(stat=>stock[stat]));
 const multiplier=weakest<=0?1:Math.min(1,Math.max(developmentConfig.targetMultiplier,developmentConfig.protectedMinimum/weakest));
 const attributes=Object.fromEntries(ratingLabels.map(stat=>[stat,Math.min(99,Math.round(stock[stat]*multiplier))])) as AttributeValues;
 return {multiplier,attributes};
}
export function initializeDevelopment(c:Career,stock:AttributeValues,rosterId:string){
 if(c.careerType==='team'||c.development)return;
 const {multiplier,attributes}=startingAttributes(stock);
 c.attributes={...attributes};
 c.development={version:1,rosterId,stock:{...stock},start:{...attributes},multiplier,
 progress:Object.fromEntries(ratingLabels.map(stat=>[stat,0])) as AttributeValues,processed:[]};
}
export function awardDevelopment(c:Career,fixtureId:string,earned:Partial<AttributeValues>){
 const state=c.development;
 if(!state||state.processed.includes(fixtureId))return null;
 const changes:Partial<Record<Attribute,{before:number;after:number;earned:number;progressBefore:number;progressAfter:number;thresholdBefore:number;thresholdAfter:number}>>={};
 for(const stat of ratingLabels){
  const before=c.attributes?.[stat]??state.start[stat];
  const progressBefore=state.progress[stat];
  let current=before;
  const points=Math.max(0,Number.isFinite(earned[stat])?earned[stat]!:0);
  state.progress[stat]+=points;
  while(current<99&&state.progress[stat]+1e-9>=developmentThreshold(current)){
   state.progress[stat]=Math.max(0,state.progress[stat]-developmentThreshold(current));current++;
  }
  if(current===99)state.progress[stat]=0;
  c.attributes![stat]=current;
  changes[stat]={before,after:current,earned:before===99?0:points,progressBefore,progressAfter:state.progress[stat],thresholdBefore:developmentThreshold(before),thresholdAfter:developmentThreshold(current)};
 }
 state.processed.push(fixtureId);
 return changes;
}
