import type {Career} from '../careerSeason.ts';
import {ratingLabels} from '../playerRatings.ts';
import {lineupChemistry} from '../lineupChemistry.ts';
import {burnerFormationRoles} from '../burnerPositions.ts';
import type {Shape} from '../lineupRoles.ts';
export function teamQualityChallenges(c:Career):string[]{
 if(c.careerType!=='captain'||!c.captain)return [];
 const found=new Set<string>(),squad=c.captain.development??{},leader=squad[c.captain.playerId];
 const rating=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=99;
 if(leader)for(const [id,p] of Object.entries(squad)){
  if(id===c.captain.playerId)continue;
  if(ratingLabels.some(key=>{
   const current=p.attributes?.[key],start=p.development?.start?.[key],captain=leader.attributes?.[key];
   return rating(current)&&rating(start)&&rating(captain)&&current>start&&current>captain;
  }))found.add('CM-078');
 }
 const draft=c.captain.lineupDraft;
 const sheet=draft?.fixture===`${c.season}:${c.round}`?draft:c.week?.sheet;
 if(sheet&&burnerFormationRoles[sheet.shape]&&sheet.starters.length===7&&sheet.starters.every(Boolean)&&new Set(sheet.starters).size===7){
  if(lineupChemistry('Turf Burners FC',sheet.shape as Shape,sheet.starters,c.bonds).score>=90)found.add('CM-092');
 }
 return [...found];
}
