import {playableClubNames, rivalClubNames} from '../playableClubNames.ts';
import {perfectWinningShootout, missedEveryPenalty, completedShootout} from './shootout.ts';
import {survivalEliminationLimit} from '../survival.ts';
import seed from './seed.json' with {type:'json'};
import careerSeed from './career-seed.json' with {type:'json'};
import {expansionDefinitions, evaluateExpansion, freshPerformance} from './expansion.ts';
import {masteryRequirements} from './mastery.ts';
import type {AirFinish} from '../airBalls.ts';
import type {Kick, Side} from '../shootoutRules.ts';
import {eligible, invalidate, releaseModes, releaseStadiums, type Context, type Policy} from './eligibility.ts';

export const storageKey = 'tbfc.achievements.v1';
const liveIds = [11,19,84,90,1,2,3,4,5,6,7,8,12,13,15,18,22,23,24,25,30,31,34,37,38,40,41,42,45,46,47,48,49,50,51,56,57,58,59,61,62,63,64,67,68,69,73,74,75,76,77,78,79,80,81,83,85,86,89,92,94,95,96,97,101,103,104,105,107,108,109,110,111,113,114,115];
export const definitions = [...seed.map(d => ({...d, policy:d.policy as Policy,
  live:d.status === 'Approved' && liveIds.includes(Number(d.sourceId.slice(4)))})), ...expansionDefinitions,
  ...careerSeed.map(d => ({...d, policy:d.policy as Policy, live:d.status === 'Approved' && ['CM-001','CM-002','CM-003','CM-004','CM-008','CM-009','CM-010','CM-011','CM-007','CM-069','CM-072','CM-073','CM-074','CM-075','CM-076','CM-079','CM-013','CM-014','CM-015','CM-016','CM-017','CM-018','CM-019','CM-020','CM-021','CM-022','CM-023','CM-025','CM-026','CM-027','CM-028','CM-029','CM-030','CM-031','CM-032','CM-005','CM-006','CM-034','CM-041','CM-047','CM-053','CM-054','CM-055','CM-056','CM-077','CM-080','CM-087','CM-088','CM-089','CM-090','CM-091','CM-097','CM-098','CM-099','CM-100','CM-102','CM-103','CM-037','CM-040','CM-042','CM-051','CM-052','CM-111','CM-125','CM-131','CM-113','CM-114','CM-117','CM-118','CM-120','CM-122','CM-124','CM-128','CM-101','CM-104','CM-105','CM-132','CM-081','CM-082','CM-084','CM-085','CM-107','CM-108','CM-109','CM-035','CM-036','CM-057','CM-059','CM-061','CM-062','CM-063','CM-066','CM-067','CM-068','CM-046','CM-049','CM-126','CM-078','CM-092','CM-038','CM-039','CM-044','CM-045','CM-106'].includes(d.id)}))];
export type State = {version:1; counters:Record<string,number>; unlocked:Record<string,string>; processedMatches:Record<string,true>; liveCounters?:Record<string,Record<string,number>>};
export type Storage = Pick<globalThis.Storage,'getItem'|'setItem'>;
export const emptyState = (): State => ({version:1,counters:{},unlocked:{},processedMatches:{}});
export function readState(storage: Storage): State {
  const raw = storage.getItem(storageKey);
  if (!raw) return emptyState();
  const data = JSON.parse(raw) as State;
  if (data.version !== 1 || !data.counters || !data.unlocked || !data.processedMatches ||
    Object.values(data.counters).some(n => !Number.isFinite(n) || n < 0) ||
    Object.values(data.unlocked).some(v => typeof v !== 'string') ||
    Object.values(data.processedMatches).some(v => v !== true) ||
    (data.liveCounters !== undefined && (!data.liveCounters || typeof data.liveCounters !== 'object' || Object.values(data.liveCounters).some(receipt => !receipt || typeof receipt !== 'object' || Object.values(receipt).some(n => !Number.isFinite(n) || n < 0))))) throw new Error('Challenge save could not be read. Existing progress has been preserved.');
  return data;
}
export type Goal = {id:string; team:number; playerTeam:number; player:string; assist?:string; ownGoal:boolean; kind:'open'|'penalty'|'freeKick'|'unknown'; minute:number; points:number; burn?:boolean; bothBurn?:boolean; curved?:boolean; header?:boolean; finish?:AirFinish; outsideBox?:boolean; returnTicket?:boolean; regainedSeconds?:number; trainPassing?:boolean; chainPlayers?:number; survivalRemoved?:[number,number]; fromSean?:boolean; bankShot?:boolean; superSub?:boolean; speedDemon?:boolean; defenderInLane?:boolean};
export type Result = {score:[number,number]; clubs:[string,string]; stars:[number,number]; starters:[string[],string[]]; participantsAtKickoff?:[string[],string[]]; weather:string; time:string; teamSize:number; targetScore:number; yellow:number[]; fouls:number[]; woodwork:number[]; possession:number[]; eliminations:number[]; shootout?:{kicks:Kick[];first:Side;limit:3|5|7}};
// Only irreversible event conditions can unlock before the final whistle.
// Wins, clean sheets, exact final scores, and a whole foul-free match wait.
const immediateIds = new Set(['ACH-011','ACH-019','EXP-005',
  'ACH-034','ACH-038','ACH-042','ACH-063','EXP-046',
  'ACH-018','ACH-049','ACH-075','ACH-105','EXP-027',
  'ACH-003','ACH-045','ACH-056','EXP-028',
  'ACH-051','ACH-080',
  'ACH-007','ACH-101','EXP-010','EXP-045',
  'ACH-002','ACH-004','ACH-005','ACH-006','ACH-008','ACH-015','ACH-023','ACH-024',
  'ACH-030','ACH-031','ACH-037','ACH-046','ACH-047','ACH-048','ACH-050','ACH-059',
  'ACH-073','ACH-076','ACH-094','ACH-095','ACH-097',
  'EXP-002','EXP-003','EXP-014','EXP-ROCKET-MAN','EXP-011','EXP-018','EXP-043','EXP-044','EXP-053','EXP-054',
  'EXP-055','EXP-057','EXP-059','EXP-061','EXP-088','EXP-090','EXP-091','EXP-094',
  'EXP-099','EXP-105','EXP-111','EXP-141',
]);
const liveCounterKeys = new Set(['goals','exp:snow-slide-metres','exp:meghan-snow-slide-metres']);
export function beginMatch(context: Context) {
  const c:Context = structuredClone(context);
  const goals:Goal[] = [], events = new Set<string>(), roof = [0,0];
  const performance = freshPerformance();
  const penaltySaves=[false,false], roles=[new Map<string,number>(),new Map<string,number>()];
  const substitutedAt=[new Map<string,number>(),new Map<string,number>()];
  const solo=[{player:"",own:false,crossed:false},{player:"",own:false,crossed:false}];
  const clearSolo=(team:number)=>{solo[team]={player:"",own:false,crossed:false};};
  let activeSeconds=0, lastWallContact=-Infinity;
  const touchlineOuts=[0,0], burnActivations=[false,false], seanPossession=[false,false];
  const chainPlayers=[new Set<string>(),new Set<string>()], removedPlayers=[new Set<string>(),new Set<string>()], burnSaves=[false,false];
  let possessionOwner:number|null=null, pendingReply:number|null=null, replyTeam:number|null=null, trackedHalf=0;
  const regainedAt=[-Infinity,-Infinity], woodworkHits=[0,0], halfLead=[false,false], parked=[false,false], startedHalves=new Set<number>();
  const formationChangedAt=[-Infinity,-Infinity];
  let closed = false, dirty = false;
  return {
    context:c,
    invalidate:(change:Parameters<typeof invalidate>[1]) => invalidate(c,change),
    abandon:() => {closed=true;},
    goal(g: Goal) {if (!closed && !c.replay && !events.has(g.id)) {dirty=true;events.add(g.id);goals.push({...g,superSub:activeSeconds-(substitutedAt[g.team].get(g.player)??-Infinity)<=60,speedDemon:solo[g.team].player===g.player && solo[g.team].own && solo[g.team].crossed,returnTicket:replyTeam===g.team,regainedSeconds:activeSeconds-regainedAt[g.team],chainPlayers:new Set([...chainPlayers[g.team],...(!g.ownGoal && g.playerTeam===g.team?[g.player]:[])]).size,fromSean:seanPossession[g.team]===true,bankShot:c.mode==='street' && activeSeconds-lastWallContact<=5});solo.forEach((_,team)=>clearSolo(team));lastWallContact=-Infinity;seanPossession.fill(false);chainPlayers.forEach(p=>p.clear());possessionOwner=null;regainedAt.fill(-Infinity);replyTeam=null;pendingReply=1-g.team;halfLead.fill(false);performance.saveRuns[1-g.team]=0;
      if(activeSeconds-formationChangedAt[1-g.team]<=60)performance.concededAfterFormation[1-g.team]=true;
    }},
    advanceActiveTime(seconds:number) {if(!closed && !c.replay && Number.isFinite(seconds) && seconds>0)activeSeconds+=seconds;},
    wallContact() {if(!closed && !c.replay && c.mode==='street')lastWallContact=activeSeconds;},
    restart(kickoffTeam?:number) {
      if(closed || c.replay)return;
      replyTeam=kickoffTeam!==undefined && kickoffTeam===pendingReply ? kickoffTeam : null;
      pendingReply=null;possessionOwner=null;regainedAt.fill(-Infinity);
      solo.forEach((_,team)=>clearSolo(team));lastWallContact=-Infinity;seanPossession.fill(false);chainPlayers.forEach(p=>p.clear());
    },
    beginHalf(half:number,score:readonly number[]) {
      if(closed || c.replay || startedHalves.has(half))return;
      startedHalves.add(half);trackedHalf=half;
      for(const team of [0,1])halfLead[team]=half===2 && score[team]-score[1-team]===1;
    },
    endHalf(half:number,score:readonly number[]) {
      if(closed || c.replay || trackedHalf!==half)return;
      for(const team of [0,1])if(halfLead[team] && score[team]-score[1-team]===1)parked[team]=true;
      trackedHalf=0;halfLead.fill(false);dirty=true;
    },
    woodworkHit(id:string,team:number) {
      if(closed || c.replay || ![0,1].includes(team) || events.has(id))return;
      events.add(id);woodworkHits[team]++;dirty=true;
    },
    possession(team:number,player:string) {
      if(closed || c.replay || ![0,1].includes(team))return;
      if(possessionOwner!==null && possessionOwner!==team)regainedAt[team]=activeSeconds;
      if(possessionOwner!==team)regainedAt[1-team]=-Infinity;
      clearSolo(1-team);if(solo[team].player!==player)clearSolo(team);
      possessionOwner=team;
      if(replyTeam!==null && replyTeam!==team)replyTeam=null;
      seanPossession[1-team]=false;
      chainPlayers[1-team].clear();chainPlayers[team].add(player);
      if(player==='Sean')seanPossession[team]=true;
    },
    penaltySaved(team:number) {
      if(!closed && !c.replay && [0,1].includes(team)){penaltySaves[team]=true;dirty=true;}
    },
    playedRole(team:number,player:string,keeper:boolean) {
      if(closed || c.replay || ![0,1].includes(team) || !['José','Sean'].includes(player))return;
      const previous=roles[team].get(player)??0, next=previous|(keeper?1:2);
      if(previous!==next){roles[team].set(player,next);dirty=true;}
    },
    substitutedOn(team:number,player:string) {
      if(!closed && !c.replay && activeSeconds>0 && [0,1].includes(team))substitutedAt[team].set(player,activeSeconds);
    },
    passReleased(team:number) {if(!closed && !c.replay && [0,1].includes(team))clearSolo(team);},
    carryPosition(team:number,player:string,attackingX:number) {
      if(closed || c.replay || ![0,1].includes(team) || !Number.isFinite(attackingX))return;
      clearSolo(1-team);
      if(solo[team].player!==player)solo[team]={player,own:false,crossed:false};
      if(attackingX<0)solo[team].own=true;
      if(attackingX>0 && solo[team].own)solo[team].crossed=true;
    },
    playerLeft(team:number,player:string) {
      if(!closed && !c.replay && [0,1].includes(team))removedPlayers[team].add(player);
    },
    saveBurnShot(team:number) {
      if(!closed && !c.replay && [0,1].includes(team)){burnSaves[team]=true;dirty=true;}
    },
    activateBurn(team:number) {
      if(closed || c.replay || ![0,1].includes(team))return;
      burnActivations[team]=true;dirty=true;
    },
    touchlineOut(id:string,team:number) {
      if(closed || c.replay || ![0,1].includes(team) || events.has(id))return;
      events.add(id);touchlineOuts[team]++;dirty=true;
    },
    formationChanged(team:number) {if(!closed && !c.replay && [0,1].includes(team))formationChangedAt[team]=activeSeconds;},
    action(id:string, team:number, player:string, kind:'tackles'|'fouls'|'saves', humanTriggered=false) {
      if(closed || c.replay || ![0,1].includes(team) || events.has(id))return;
      dirty=true;events.add(id);performance[kind][team][player]=(performance[kind][team][player]??0)+1;
      if(kind==='fouls')performance.humanTackleRuns[team][player]=0;
      if(kind==='tackles' && humanTriggered){const run=(performance.humanTackleRuns[team][player]??0)+1;performance.humanTackleRuns[team][player]=run;performance.bestHumanTackleRuns[team][player]=Math.max(performance.bestHumanTackleRuns[team][player]??0,run);}
      if(kind==='saves')performance.bestSaveRuns[team]=Math.max(performance.bestSaveRuns[team],++performance.saveRuns[team]);
    },
    slide(team:number, metres:number, player?:string) {
      if(!closed && !c.replay && c.mode==='snowpocalypse' && c.humanTeams.includes(team) && Number.isFinite(metres) && metres>0){const before=performance.sliding[team];performance.sliding[team]+=metres;if(player==='Meghan')performance.meghanSliding[team]+=metres;if(Math.floor(before)!==Math.floor(performance.sliding[team]))dirty=true;}
    },
    roof(id:string, team:number) {if (!closed && !c.replay && !events.has(id) && [0,1].includes(team)) {dirty=true;events.add(id);roof[team]++;}},
    checkLive(storage: Storage, r: Result, force=false): {unlocked:string[]; saved:boolean; error?:string} {
      if(!dirty && !force)return {unlocked:[],saved:true};
      dirty=false;
      return this.finish(storage,r,false);
    },
    finish(storage: Storage, r: Result, completed=true): {unlocked:string[]; saved:boolean; error?:string} {
      if (closed) return {unlocked:[],saved:true};
      try {
        const next = structuredClone(readState(storage));
        const before = JSON.stringify(next);
        if (next.processedMatches[c.matchId]) {closed=true;return {unlocked:[],saved:true};}
        const candidates = new Set<string>();
        const offer = (id:number|string, condition=true) => {
          const key=typeof id==='number'?`ACH-${String(id).padStart(3,'0')}`:id;
          if(condition && (completed || immediateIds.has(key)))candidates.add(key);
        };
        const totals:Record<string,number>={};
        const add = (key:string, n=1) => {
          if(!completed && !liveCounterKeys.has(key))return next.counters[key]??0;
          if(liveCounterKeys.has(key)) {
            totals[key]=(totals[key]??0)+n;
            const receipts=next.liveCounters??={};
            const receipt=receipts[c.matchId]??={};
            const delta=Math.max(0,totals[key]-(receipt[key]??0));
            if(delta>0)receipt[key]=totals[key];
            next.counters[key]=(next.counters[key]??0)+delta;
            return next.counters[key]??0;
          }
          return next.counters[key]=(next.counters[key]??0)+n;
        };
        const count = (key:string) => next.counters[key]??0;
        if (eligible(c,{class:'participation'})) {
          offer(1);offer(115,add('matches')>=100);offer(81,!!c.seasonSaveId);
          add(`weather:${r.weather}`);offer(107,['Sun','Clouds','Rain','Snow'].every(w=>count(`weather:${w}`)>0));
          if(r.time==='Night')offer(108,add('night')>=10);
          add(`stadium:${c.stadium}`);add(`visit:${c.stadium}:${r.time}`);
          offer(109,releaseStadiums.every(s=>count(`stadium:${s}`)>0));
          offer(110,[...releaseStadiums,'gulch'].every(s=>['Day','Evening','Night'].every(t=>count(`visit:${s}:${t}`)>0)));
        }
        if (eligible(c,{class:'participation',customParticipation:true}) && !c.seasonSaveId) {
          add(`mode:${c.mode}`);offer(69,releaseModes.every(m=>count(`mode:${m}`)>0));
        }
        for (const team of c.humanTeams) {
          evaluateExpansion(c,r,goals,team,performance,add,count,offer,completed);
          if(eligible(c,{class:'participation',customParticipation:true}))offer(11,penaltySaves[team]);
          offer(80,perfectWinningShootout(r.shootout,team));
          offer(105,missedEveryPenalty(r.shootout,team));
          if(eligible(c,{class:'participation',customParticipation:true}))
            offer(25,r.clubs[team]==='Turf Burners FC' && (r.participantsAtKickoff??r.starters)[team].includes('Jeremy') && !removedPlayers[team].has('Jeremy'));
          const rival=1-team, win=r.score[team]>r.score[rival];
          const attacking=goals.filter(g=>g.team===team && g.playerTeam===team && !g.ownGoal);
          const own=goals.filter(g=>g.playerTeam===team && g.ownGoal);
          if(eligible(c,{class:'environmental',stadiums:['westend']}))offer(34,attacking.some(g=>g.trainPassing));
          if(eligible(c,{class:'environmental',stadiums:['topdeck']})) {offer(30,roof[team]>=1);offer(31,roof[team]>=3);}
          if (eligible(c,{class:'competitive'})) {
            offer('EXP-008',win && r.clubs[team]==='Turf Burners FC' && [...roles[team].values()].some(role=>role===3));
            offer(19,attacking.some(g=>g.superSub));
            const total=add('goals',attacking.length);
            offer(2,total>=1);offer(3,total>=10);offer(45,burnActivations[team]);offer(4,total>=100);offer(5,total>=300);
            offer(6,attacking.some(g=>g.kind==='penalty'));
            offer(7,attacking.some(g=>g.kind==='freeKick'));
            offer(101,touchlineOuts[team]>=5);
            const byPlayer=new Map<string,number>(), assists=new Map<string,number>();
            for(const g of attacking) {byPlayer.set(g.player,(byPlayer.get(g.player)??0)+1);if(g.assist)assists.set(g.assist,(assists.get(g.assist)??0)+1);}
            offer(8,[...byPlayer.values()].some(n=>n>=3));offer(20,[...assists.values()].some(n=>n>=3));
            offer(24,r.clubs[team]==='Turf Burners FC' && (byPlayer.get('José')??0)>=3);
            offer(15,r.starters[team].length>0 && r.starters[team].every(p=>byPlayer.has(p)));
            offer(23,r.clubs[team]==='Turf Burners FC' && attacking.some(g=>g.player==='Daniel' && g.curved));
            offer(50,attacking.some(g=>g.curved));
            offer(51,attacking.some(g=>g.curved && g.defenderInLane));
            offer(18,attacking.some(g=>(g.chainPlayers??0)>=5));
            offer(49,burnSaves[team]);
            offer(38,attacking.some(g=>g.returnTicket));
            offer(42,woodworkHits[team]>=3);
            offer(63,parked[team]);
            const burns=attacking.filter(g=>g.burn);offer(46,burns.length>0);offer(47,burns.length>=3);offer(48,burns.some(g=>g.bothBurn));
            offer(37,attacking.some(g=>g.minute<=.5));offer(94,own.length>=1);offer(95,own.length>=2);
            offer(96,r.woodwork[team]>=5 && r.score[team]===0);offer(97,r.fouls[team]>=5);
            const score=[0,0];let deficit=0, equalized=false;
            for(const g of goals){score[g.team]+=g.points;deficit=Math.max(deficit,score[rival]-score[team]);if(deficit>=2 && score[team]===score[rival])equalized=true;}
            offer(59,equalized);offer(57,win && deficit>=2);offer(58,win && deficit>=3);
            if(r.score[rival]===0)offer(67,add('cleanSheets')>=5);
            offer(12,win && r.score[rival]===0);offer(13,win && r.clubs[team]==='Turf Burners FC');
            offer(40,win && r.weather==='Rain' && c.stadium==='eastside');
            const collectionWin=win || (r.score[team]===r.score[rival] && completedShootout(r.shootout)?.winner===team);
            if(collectionWin && completed && r.clubs[team]==='Turf Burners FC' && rivalClubNames.includes(r.clubs[rival])) {
              add(`rival-beaten:${r.clubs[rival]}`);
              offer(114,rivalClubNames.every(club=>count(`rival-beaten:${club}`)>0));
            }
            if(collectionWin && completed && playableClubNames.includes(r.clubs[team])) {
              add(`club-win:${r.clubs[team]}`);
              offer(113,playableClubNames.every(club=>count(`club-win:${club}`)>0));
            }
            if(win){offer(`ACH-041-${c.stadium}`,add(`wins:${c.stadium}`)>=10);}
            offer(61,win && r.stars[rival]-r.stars[team]>=2);offer(62,win && r.yellow[team]>0);
            const possession=r.possession[team]+r.possession[rival];offer(64,win && possession>0 && r.possession[team]/possession<.25);
            offer(103,r.score[0]===0 && r.score[1]===0);offer(104,r.score[rival]-r.score[team]>=10);
          }
          if(eligible(c,{class:'modeSpecific'})) {
            offer(56,attacking.some(g=>g.header || ['HEADER','VOLLEY','HALF-VOLLEY','BICYCLE KICK'].includes(g.finish??'')));
            offer(75,c.mode==='survival' && attacking.some(g=>!!g.survivalRemoved && g.survivalRemoved[team]-g.survivalRemoved[rival]>=survivalEliminationLimit));
            offer(73,c.mode==='airBalls' && attacking.filter(g=>g.header).length>=3);
            offer(74,c.mode==='survival' && win && r.eliminations[team]>=4);
            offer(76,c.mode==='longRange' && attacking.some(g=>g.points===2));
            offer(77,c.mode==='longRange' && win && attacking.length>0 && attacking.length===goals.filter(g=>g.team===team).length && attacking.every(g=>g.points===2));
            offer(78,c.mode==='firstToFive' && r.targetScore===5 && win && r.score[rival]===0);
            offer(79,c.mode==='street' && r.teamSize===3 && win);
            if(c.mode==='street' && c.stadium==='gulch' && win)offer('ACH-041-gulch',add('wins:gulch')>=10);
          }
        }
        const unlocked:string[]=[];
        for(const d of definitions)if(d.live && candidates.has(d.id) && eligible(c,d.policy) && !next.unlocked[d.id]) {next.unlocked[d.id]=new Date().toISOString();unlocked.push(d.id);}
        for(const [id,requirements] of Object.entries(masteryRequirements)) {
          const definition=definitions.find(d=>d.id===id);
          if(!definition || requirements.some(required=>!definitions.some(d=>d.id===required)))continue;
          if(eligible(c,definition.policy) && requirements.length>0 && requirements.every(required=>!!next.unlocked[required]) && !next.unlocked[id]) {
            next.unlocked[id]=new Date().toISOString();unlocked.push(id);
          }
        }
        // Each live award and its counter receipt commit together, so full time
        // (or replaying a stable career fixture ID) cannot count the same goals twice.
        if(completed){next.processedMatches[c.matchId]=true;delete next.liveCounters?.[c.matchId];}
        const serialized=JSON.stringify(next);
        if(serialized!==before)storage.setItem(storageKey,serialized);
        if(completed)closed=true;
        return {unlocked,saved:true};
      } catch(error) {return {unlocked:[],saved:false,error:String(error)};}
    },
  };
}
