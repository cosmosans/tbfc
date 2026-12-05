import {feedbackBank} from './careerFeedbackBank.ts'
import type {MatchEvidence} from './careerPerformance.ts'
type Profile=keyof typeof feedbackBank
export type FeedbackContext={winningGoal?:boolean;lateEqualizer?:boolean;stars?:number|null;position?:string;cleanSheet?:boolean;debut?:boolean;ownGoals?:number;previous?:string[]}
export function matchFeedback(seed:string,e:MatchEvidence|undefined,goals:number,assists:number,yellow:number,won:boolean,played:boolean,context:FeedbackContext={}){
 if(!e||!played)return {profiles:['unavailable-evidence','unavailable-development'],paragraphs:[
  !played?'You did not appear in this fixture.':goals>0?`You scored ${goals} ${goals===1?'goal':'goals'} in this fixture. The result records your contribution, although detailed action data is unavailable.`:assists>0?`You provided ${assists} ${assists===1?'assist':'assists'} in this fixture. Detailed action data is unavailable.`:'This fixture has no verified individual action data to assess.',
  'Attribute development requires verified human-controlled actions during a played match.',
 ]};
 const accuracy=e&&e.passesAttempted?e.passesCompleted/e.passesAttempted:0;
 const humanAccuracy=e&&e.humanPassAttempts?e.humanPassCompletions/e.humanPassAttempts:0;
 // First eligible entry wins: explicit priority keeps exceptional contributions ahead of generic praise.
 const positives:[Profile,boolean][]=[
  ['Player of the Match',(context.stars??0)>=4.5],
  ['Hat trick',goals>=3],['Brace in a victory',goals>=2&&won],
  ['Decisive winning goal',!!context.winningGoal],['Late equalizer',!!context.lateEqualizer],
  ['Goal and assist',goals>0&&assists>0],['Multiple assists',assists>=2],
  ['Clinical finishing',goals>=2&&!!e&&e.shots>=2&&goals/e.shots>=.5],
  ['High chances created',!!e&&e.chances>=3],
  ['Strong tackling',!!e&&e.tackles>=4],
  ['Perfect passing execution',e.perfectPasses>=5],
  ['Accurate passing',!!e&&e.passesAttempted>=10&&accuracy>=.9],
  ['Strong dribbling and possession retention',!!e&&e.resisted>=3],
  ['Impact substitute',!!e&&e.minutes<=20&&goals+assists>0],
  ['All-round performance',goals+assists>0&&e.chances>=2&&e.tackles>=3&&e.passesCompleted>=10],
  ['Creative contribution',context.position==='Attacker'&&!!e&&e.passesCompleted>=10&&e.chances>=2],
  ['Clean sheet contribution',!!context.cleanSheet&&!!e&&e.minutes>=30&&e.tackles>=2],
  ['Disciplined defending',!!e&&e.minutes>=30&&e.fouls===0&&yellow===0&&e.tackles>=2],
  ['Effective sprinting',!!e&&e.sprintSeconds>=60&&e.activeMinutes>=15],
  ['High work rate',!!e&&e.activeMinutes>=30],
  ['Strong losing performance',!won&&(context.stars??0)>=4],
  ['Encouraging debut',!!context.debut&&!!e&&e.minutes>=10],
  ['Goal scored',goals>0],['Assist provided',assists>0],
  ['Reliable performance',(context.stars??0)>=3],
  ['Limited evidence',true],
 ];
 const positive:Profile=!played||!e?'Limited evidence':positives.find(([,eligible])=>eligible)![0];
 // Critiques of execution use actions owned by the human at initiation, not AI shot/pass volume.
 const opportunities:[Profile,boolean][]=[
  ['Insufficient evidence',!played||!e],
  ['Short appearance',!!e&&e.minutes<10],
  ['Own goal',(context.ownGoals??0)>0&&!!e&&e.humanMinutes>=e.minutes-.01],
  ['Yellow card',yellow>0&&!!e&&e.humanMinutes>=e.minutes-.01],
  ['Excessive fouls',!!e&&e.fouls>=3&&e.humanMinutes>=e.minutes-.01],
  ['Low shooting accuracy',!!e&&e.humanShots>=6&&e.humanOnTarget/e.humanShots<.4],
  ['Scoreless despite opportunities',context.position==='Attacker'&&e.humanShots>=6&&e.humanOnTarget>=3&&e.humanGoals===0],
  ['Poor shot conversion',!!e&&e.humanShots>=8&&e.humanGoals/e.humanShots<.15],
  ['Poor passing accuracy',!!e&&e.humanPassAttempts>=8&&humanAccuracy<.55],
  ['Inconsistent pass timing',e.humanPassAttempts>=10&&humanAccuracy>=.55&&e.humanPerfectPasses===0],
  ['No significant weakness',positive!=='Limited evidence'],
  ['Insufficient evidence',true],
 ];
 const opportunity=opportunities.find(([,eligible])=>eligible)![0];
 let hash=Array.from(seed).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
 const facts:Record<string,number>={humanShots:e.humanShots,humanOnTarget:e.humanOnTarget,humanGoals:e.humanGoals,humanPassAttempts:e.humanPassAttempts,humanPassCompletions:e.humanPassCompletions,humanAccuracy:Math.round(humanAccuracy*100),humanShotAccuracy:e.humanShots?Math.round(e.humanOnTarget/e.humanShots*100):0,humanConversion:e.humanShots?Math.round(e.humanGoals/e.humanShots*100):0,goals,assists,shots:e?.shots??0,passes:e?.passesCompleted??0,accuracy:Math.round(accuracy*100),tackles:e?.tackles??0,chances:e?.chances??0};
 const phrase=(profile:Profile)=>{
  const all=feedbackBank[profile].phrases;
  const expand=(value:string)=>value.replace(/\{(\w+)\}/g,(_,key)=>String(facts[key]??'—'));
  const fresh=all.filter(value=>!context.previous?.includes(expand(value)));
  const variants=fresh.length?fresh:all;
  const value=variants[hash%variants.length];hash=(Math.imul(hash,1664525)+1013904223)>>>0;
  return value.replace(/\{(\w+)\}/g,(_,key)=>String(facts[key]??'—'));
 };
 return {profiles:[positive,opportunity],paragraphs:[phrase(positive),phrase(opportunity)]};
}
