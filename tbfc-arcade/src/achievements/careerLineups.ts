import type {Career, Report} from '../careerSeason.ts';
import {burnerFormationRoles,positionPreferenceCost} from '../burnerPositions.ts';
export type LineupEvidence={shape:string;starters:string[];positions:string[];preferred:boolean[];available:string[];fromProvisional:boolean};
export function snapshotCareerLineup(c:Career):LineupEvidence {
 const sheet=c.week.sheet, positions=[...(burnerFormationRoles[sheet.shape]??[]),'GK'];
 return {shape:sheet.shape,starters:[...sheet.starters],positions,preferred:sheet.starters.map((name,i)=>positionPreferenceCost(name,positions[i])<60),
 available:[...new Set(c.week.events.map(e=>e.name))].filter(name=>['Yes','Late'].includes(c.week.events.filter(e=>e.name===name&&e.day<=5).at(-1)?.answer??'')),
 fromProvisional:!!c.captain?.lineupDraft?.beganIncomplete&&c.captain.lineupDraft.fixture===`${c.season}:${c.round}`};
}
const valid=(e:LineupEvidence|undefined):e is LineupEvidence=>!!e&&!!burnerFormationRoles[e.shape]&&e.starters.length===7&&e.starters.every(Boolean)&&new Set(e.starters).size===7&&e.positions.length===7&&e.preferred.length===7;
const won=(r:Report)=>r.score[0]>r.score[1]||(r.score[0]===r.score[1]&&!!r.pens&&r.pens[0]>r.pens[1]);
export function lineupChallenges(c:Career):string[]{
 const found=new Set<string>(),forms=new Set<string>(),positions=new Set<string>();let preferredStarts=0;
 const draft=c.captain?.lineupDraft;
 if(c.careerType==='captain'&&draft?.fixture===`${c.season}:${c.round}`){
  const e=snapshotCareerLineup({...c,week:{...c.week,sheet:draft}});
  if(valid(e)){
   if(e.fromProvisional)found.add('CM-057');
   if(e.preferred.filter(p=>!p).length>=2)found.add('CM-059');
  }
 }
 let previous:Report|undefined;
 const reports=[...[...c.history].sort((a,b)=>a.season-b.season).flatMap(s=>s.reports),...c.reports];
 for(const r of reports){const e=r.lineupEvidence;
  if(!valid(e)){previous=r;continue;}
  if(c.careerType==='player'){
   const index=e.starters.indexOf(c.player);
   if(index>=0){positions.add(e.positions[index]);if(e.preferred[index])preferredStarts++;}
  }else if(c.careerType==='captain'){
   forms.add(e.shape);
   if(e.fromProvisional)found.add('CM-057');
   if(e.preferred.filter(p=>!p).length>=2)found.add('CM-059');
   if(e.available.length&&e.available.every(name=>r.played.includes(name)))found.add('CM-067');
   if(won(r)){
    if(e.preferred.every(Boolean))found.add('CM-066');
    if(!e.starters.includes(c.player))found.add('CM-068');
    const old=previous?.lineupEvidence;
    if(valid(old)){
     if(old.shape!==e.shape)found.add('CM-063');
     if(previous&&won(previous)&&old.shape===e.shape&&old.starters.every(name=>e.starters.includes(name)))found.add('CM-062');
    }
   }
  }
  previous=r;
 }
 if(c.careerType==='player'){
  if(preferredStarts>=20)found.add('CM-035');if(positions.size>=3)found.add('CM-036');
 }
 if(c.careerType==='captain'&&Object.keys(burnerFormationRoles).every(shape=>forms.has(shape)))found.add('CM-061');
 return [...found];
}
