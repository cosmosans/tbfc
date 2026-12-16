import {playableClubNames, rivalClubNames} from '../playableClubNames.ts';
import type {State} from './engine.ts';
import {masteryRequirements} from './mastery.ts';
import {releaseModes, releaseStadiums} from './eligibility.ts';
import {snowMasteryStadiums} from './expansion.ts';

export type ChallengeProgress = {current:number; target:number; percent:number};
// Explicit mappings to committed counters. Single-match challenges must not
// accumulate across matches or pretend their historical best is current progress.
export function challengeProgress(id:string,state:State):ChallengeProgress|null {
  const counter=(key:string)=>state.counters[key]??0;
  const visited=(keys:string[])=>keys.filter(key=>counter(key)>0).length;
  let current=0,target=0;
  const requirements=masteryRequirements[id];
  if(requirements){target=requirements.length;current=requirements.filter(key=>!!state.unlocked[key]).length;}
  else if(id.startsWith('ACH-041-')){target=10;current=counter(`wins:${id.slice(8)}`);}
  else {
    const cumulative:Record<string,[string,number]>={
      'ACH-022':['career:best-completed-run',3], 'ACH-086':['career:best-title-run',3], 'ACH-092':['career:completed-seasons',10],
      'ACH-003':['goals',10],
      'ACH-004':['goals',100], 'ACH-005':['goals',300],
      'ACH-067':['cleanSheets',5], 'ACH-108':['night',10], 'ACH-115':['matches',100],
      'EXP-003':['exp:meghan-snow-slide-metres',100], 'EXP-053':['exp:snow-slide-metres',100], 'EXP-096':['exp:air-wins',10],
      'EXP-106':['exp:shootout-wins',10],
    };
    const entry=cumulative[id];
    if(entry){current=counter(entry[0]);target=entry[1];}
    else {
      const collections:Record<string,string[]>={
        'ACH-114':rivalClubNames.map(club=>`rival-beaten:${club}`),
        'ACH-113':playableClubNames.map(club=>`club-win:${club}`),
        'ACH-069':releaseModes.map(mode=>`mode:${mode}`),
        'ACH-107':['Sun','Clouds','Rain','Snow'].map(weather=>`weather:${weather}`),
        'ACH-109':releaseStadiums.map(stadium=>`stadium:${stadium}`),
        'ACH-110':[...releaseStadiums,'gulch'].flatMap(stadium=>['Day','Evening','Night'].map(time=>`visit:${stadium}:${time}`)),
        'EXP-052':snowMasteryStadiums.map(stadium=>`exp:snow-win:${stadium}`),
      };
      const keys=collections[id];if(!keys)return null;
      target=keys.length;current=visited(keys);
    }
  }
  current=state.unlocked[id]?target:Math.floor(Math.min(target,Math.max(0,current)));
  return {current,target,percent:Math.floor(current/target*100)};
}
