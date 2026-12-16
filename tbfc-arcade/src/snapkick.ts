import { divisionLabel } from "./difficulty.ts";
import type { Career, Report } from './careerSeason.ts';
import { careerClubNames } from './careerLeague.ts';
import { eligibleCaptions, graphicTemplate, type SnapkickContext } from './snapkickCaptions.ts';
import { snapkickGraphic, type SnapkickTemplate } from './snapkickGraphic.ts';

export type SnapkickPost = {
  version:1; kind:'match-result'; id:string; season:number; round:number; date:string; publishedAt:string;
  author:'Chris'; handle:'@TurfBurnersFC'; portrait:string; home:{name:string;crest:string}; away:{name:string;crest:string};
  score:[number,number]; pens?:[number,number]; division:string; seasonLabel:string; stage:string;
  template:SnapkickTemplate; headline:string; caption:string; captionId:string; hashtags:string[];
  engagement:{likes:number;reposts:number;comments:number;views:number}; svg:string;
};
type Assets = {crests:Record<string,string>;portrait:string};
let assets:Assets={crests:{},portrait:''};
// Browser boot registers bundled image bytes. Tests and the simulation engine stay DOM-free.
export function registerSnapkickAssets(value:Assets){assets=value;}
function hash(value:string){let h=2166136261;for(const char of value)h=Math.imul(h^char.charCodeAt(0),16777619);return h>>>0;}
export const snapkickId=(c:Pick<Career,'id'|'season'|'round'>)=>`${c.id}:s${c.season}:r${c.round}`;

export function snapkickContext(c:Career,report:Report):SnapkickContext {
  const [goals,conceded]=report.score;
  const penalties=!!report.pens;
  const resultScore=report.pens??report.score;
  const result=resultScore[0]>resultScore[1]?'win':resultScore[0]<resultScore[1]?'loss':'draw';
  const events=report.goals.slice().sort((a,b)=>a.minute-b.minute);
  // Some legacy reports have partial event logs. Never infer a narrative from those.
  const completeGoals=events.every(g=>Number.isFinite(g.minute)&&g.minute>=0&&g.minute<=50)&&
    events.filter(g=>g.club===0).length===goals&&events.filter(g=>g.club!==0).length===conceded;
  let ours=0,theirs=0,trailed=false,winningMinute=-1;
  const counts=new Map<string,number>();
  for(const event of events){
    if(event.club===0){ours++;if(!event.ownGoal&&event.player)counts.set(event.player,(counts.get(event.player)??0)+1);}
    else theirs++;
    if(ours<theirs)trailed=true;
    if(ours>theirs&&winningMinute<0)winningMinute=event.minute;
    if(ours<=theirs)winningMinute=-1;
  }
  const previous=[...c.history.flatMap(h=>h.reports),...c.reports.slice(0,c.round)];
  const firstGoal=Array.from(counts.keys()).find(name=>!previous.some(r=>r.goals.some(g=>g.club===0&&!g.ownGoal&&g.player===name)));
  const final=c.schedule[7]?.[0];
  return {result,goals,conceded,penalties,knockout:c.round>=6,completeGoals,
    comeback:completeGoals&&trailed&&result==='win',
    lateWinner:completeGoals&&!penalties&&result==='win'&&winningMinute>=45,
    hatTrick:completeGoals?Array.from(counts).find(([,n])=>n===3)?.[0]:undefined,
    firstGoal:completeGoals?firstGoal:undefined,
    shortHanded:report.squadSize!==undefined&&report.squadSize<=7,
    championship:c.round===7&&!!final&&(final.a===0||final.b===0)&&result==='win',
    // Promotion is optional and is not confirmed when this fixture is finalized.
    promotion:false};
}
const headlines:Record<SnapkickTemplate,string[]>={
  victory:['FULL TIME','UP THE BURNERS','JOB DONE','THURSDAY NIGHT DELIGHT'],
  defeat:['WE GO AGAIN','NOT OUR NIGHT','ON TO THE NEXT ONE'],
  draw:['POINTS SHARED','ALL SQUARE','NOTHING BETWEEN US'],
  thriller:['WHAT. A. GAME.','GOALS GALORE'], 'clean-sheet':['CLEAN SHEET','JOB DONE'],
  comeback:['NEVER SAY DIE','THE COMEBACK'], promotion:['WE ARE GOING UP'],championship:['CHAMPIONS'],
};
export function publishSnapkick(c:Career,report:Report,meta:{date:string;publishedAt:string;seasonLabel:string;stage:string}):SnapkickPost|undefined {
  const game=c.schedule[c.round]?.find(g=>g.a===0||g.b===0);
  // Only committed fixture records are eligible; generation cannot finalize a match.
  if(!game?.score||c.reports[c.round]!==report)return undefined;
  const id=snapkickId(c),existing=c.snapkickPosts?.[id];
  if(existing)return existing;
  let seed=hash(id+':snapkick-v1');
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=<T>(items:T[])=>items[Math.floor(random()*items.length)];
  const integer=(low:number,high:number)=>low+Math.floor(random()*(high-low+1));
  const snapshot=(data:string)=>{
    if(!data)return '';
    const key=`image-${hash(data).toString(16)}`;
    (c.snapkickAssets??={})[key]=data;
    return key;
  };
  const club=(slot:number)=>{
    const name=careerClubNames[c.leagueClubs?.[slot]??slot];
    return {name,crest:snapshot(assets.crests[name]??'')};
  };
  const context=snapkickContext(c,report), profile=eligibleCaptions(context)[0];
  const recent=Object.values(c.snapkickPosts??{}).slice(-6).map(p=>p.captionId);
  const variants=profile.phrases.map((text,i)=>({text,id:`${profile.id}:${i}`}));
  const unused=variants.filter(v=>!recent.includes(v.id)),variant=pick(unused.length?unused:variants);
  let caption=variant.text.replaceAll('{goals}',String(context.goals)).replaceAll('{player}',
    profile.requires?.includes('hatTrick')?context.hatTrick??'':context.firstGoal??'');
  if(profile.id==='first-goal'&&context.result==='loss')caption+=' A tough result for the team, but a milestone worth a mention.';
  if(profile.id==='first-goal'&&context.result==='draw')caption+=' Honours even for the team tonight.';
  const template=graphicTemplate(context);
  const options=[...headlines[template]];
  if(template==='victory'&&!context.knockout)options.push('THREE POINTS');
  const special=context.championship?2.8:context.comeback?1.6:context.hatTrick?1.35:1;
  const scale=special*(1+(c.division==='terminusPremier'?.18:c.division==='liga404'?.08:0)+Math.min(c.season-1,8)*.015);
  const post:SnapkickPost={version:1,kind:'match-result',id,season:c.season,round:c.round,...meta,
    author:'Chris',handle:'@TurfBurnersFC',portrait:snapshot(assets.portrait),home:club(game.a),away:club(game.b),
    score:[...game.score],pens:game.pens?[...game.pens]:undefined,
    division:divisionLabel(c.division),
    stage:meta.stage.replace(/^League · Week /i, `${divisionLabel(c.division)} - WEEK `),
    template,headline:pick(options),caption,captionId:variant.id,hashtags:[],
    engagement:{likes:Math.round(integer(8,context.result==='loss'?22:35)*scale),reposts:Math.round(integer(0,6)*scale),
      comments:Math.round(integer(0,12)*scale),views:Math.round(integer(40,300)*scale)},svg:''};
  if(random()>.3){
    post.hashtags.push(pick(['#TasteTheTurf','#TurfBurnersFC','#ThursdayNightFootball']));
    if(context.championship)post.hashtags.push('#Champions');
    else if(context.result==='loss')post.hashtags.push('#WeGoAgain');
    else if(context.comeback)post.hashtags.push('#NeverSayDie');
    else if(context.result==='win'&&context.conceded===0&&!context.penalties)post.hashtags.push('#CleanSheet');
    else if(context.result==='win'&&!context.knockout)post.hashtags.push('#ThreePoints');
  }
  post.engagement.views=Math.max(post.engagement.views,post.engagement.likes*3);
  post.svg=snapkickGraphic({...post,matchday:c.round+1,variation:integer(0,1)});
  (c.snapkickPosts??={})[id]=post;
  return post;
}
