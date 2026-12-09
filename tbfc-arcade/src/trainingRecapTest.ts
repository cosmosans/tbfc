import { celebrationSprites } from './celebrationSprites';
import { createCareer } from './careerSeason';
import { bios } from './lineupRoles';
import { syncTraining, currentTraining, beginTrainingSession, finishTrainingSession, emptyTrainingMetrics } from './captainTraining';
import { drillCatalog, type DrillId } from './captainDrills';
import { buildTrainingRecap, type TrainingRecap } from './trainingRecap';
import { showTrainingRecap } from './trainingRecapView';
import { careerCanvasCss } from './careerCanvasCss';
import careerCss from './career.css?inline';
import captainCss from './captainCareer.css?inline';
import playHtml from '../play.html?raw';
import { menuCursor } from './menuCursor';
import { menuPad } from './menuPad';
import { audio } from './matchAudio';
import './menuScale';
import './potmTest.css';
import './trainingRecapTest.css';
const root = document.querySelector<HTMLElement>('#career')!;
const shell = root.querySelector<HTMLElement>('.cr-shell')!;
const tools = document.querySelector<HTMLElement>('#potm-tools')!;
const base = document.createElement('style');
base.textContent = Array.from(new DOMParser().parseFromString(playHtml,'text/html').querySelectorAll('head style')).map(s=>s.textContent).join('\n');
document.head.append(base);
const style = document.createElement('style');
style.textContent = careerCanvasCss(careerCss+'\n'+captainCss);
root.prepend(style);
new ResizeObserver(()=>root.style.setProperty('--career-canvas-scale',String(root.clientWidth/3840))).observe(root);
const names = Object.keys(bios).filter(n=>bios[n][1] !== 'Goalkeeper');
const options = (values: string[], selected: string) => values.map(v=>`<option ${v===selected?'selected':''}>${v}</option>`).join('');
tools.innerHTML = `<h1>Training Recap Playground</h1><p>Real training rewards and the shared POTM presentation. Temporary test career only—your saves are untouched.</p><p>Choose up to three sessions. Repeated Burners consolidate; their first starting Vibe and first starting value for each attribute apply. Delegated sessions cannot earn the Excellent bonus. Vibe rewards require a player request.</p><div class="recap-test-sessions">${['Jan','Daniel','Spencer'].map((name,i)=>`<fieldset data-session="${i}"><legend><label><input type="checkbox" name="enabled" checked> Session ${i+1}</label></legend><label>Burner<select name="player">${options(names,name)}</select></label><label>Drill<select name="drill">${Object.entries(drillCatalog).map(([id,d])=>`<option value="${id}" ${id===['finishing','passing','sprint'][i]?'selected':''}>${d.name}</option>`).join('')}</select></label><label>Leadership<select name="mode"><option value="lead">Personally led</option><option value="delegate">Delegated</option></select></label><label>Performance<select name="result">${options(['Excellent','Good','Completed','Failed','Abandoned'],'Excellent')}</select></label><label>Starting rating<input name="rating" type="number" min="1" max="99" value="75"></label><label>Starting notches<input name="progress" type="number" min="0" max="7" value="${i===0?7:0}"></label><label>Starting Vibe<input name="vibe" type="number" min="1" max="15" value="${[12,8,15][i]}"></label><label><input name="request" type="checkbox" checked> Player request</label><label>Commitment<select name="commitment"><option value="none">None</option><option value="personal">Promise to lead</option><option value="arrange">Promise to arrange</option></select></label></fieldset>`).join('')}</div><div class="recap-test-actions"><button id="recap-preview">Play Training Recap</button><button id="recap-replay" disabled>Replay Last Report</button><button id="recap-mixed">Mixed Outcomes Preset</button><button id="recap-consolidated">Same Burner Preset</button></div><p id="recap-test-status" role="status">Default: rating rollover, Vibe tier crossing, and maximum Vibe.</p><p><a href="./potm-test.html">POTM playground</a> · <a href="./training-test.html">Play training drills</a> · <a href="./play.html">Back to game</a></p>`;
let last: TrainingRecap | undefined;
const status = tools.querySelector<HTMLElement>('#recap-test-status')!;
function preview(report: TrainingRecap) {
  audio.unlock(); audio.setCrowdEnabled(false);
  const saved = JSON.stringify(report);
  showTrainingRecap(report,shell,n=>celebrationSprites[n],()=>{
    status.textContent = JSON.stringify(report)===saved ? `Recap closed. Recorded rewards unchanged: ${report.players.length} Burners, ${report.xp} Captain XP.` : 'Unexpected report mutation.';
  });
}
function generate() {
  const rows = Array.from(tools.querySelectorAll<HTMLFieldSetElement>('[data-session]')).filter(row=>row.querySelector<HTMLInputElement>('[name="enabled"]')!.checked);
  if (!rows.length) { status.textContent='Enable at least one session.'; return; }
  const value = (row: HTMLElement,key:string) => row.querySelector<HTMLInputElement|HTMLSelectElement>(`[name="${key}"]`)!.value;
  const captain = names.find(n=>!rows.some(row=>value(row,'player')===n))!;
  const c=createCareer(captain,'beginnerLeague',42,Object.keys(bios),new Set(['Meghan','Pam','Jan','Mandy','Nadia']),6,true,'captain');
  syncTraining(c);
  const w=currentTraining(c)!, template=w.opportunities[0];
  w.opportunities=[]; w.sessions=[]; w.started=true;
  const initialized=new Set<string>();
  rows.forEach((row,i)=>{
    const name=value(row,'player'), id=Object.entries(c.captain!.development!).find(([,p])=>p.name===name)![0];
    const drill=value(row,'drill') as DrillId, d=drillCatalog[drill], sid=`recap-debug-${i}`;
    const mode=value(row,'mode') as 'lead'|'delegate', request=row.querySelector<HTMLInputElement>('[name="request"]')!.checked;
    const kind=value(row,'commitment');
    const o={...template,id:sid,name,playerId:id,participants:[id],drillId:drill,drill:d.name,attribute:d.attribute,requestId:request?`${sid}:request`:undefined,commitment:kind==='none'?undefined:{kind:kind as 'personal'|'arrange',status:'scheduled' as const,history:[]}};
    const number=(key:string,min:number,max:number)=>Math.min(max,Math.max(min,Math.round(Number(value(row,key))||min)));
    if(!initialized.has(id)) {c.captain!.vibes![id].score=number('vibe',1,15); initialized.add(id);}
    if(!initialized.has(id+d.attribute)) {
      c.captain!.development![id].attributes[d.attribute]=number('rating',1,99);
      c.captain!.development![id].development.progress[d.attribute]=number('progress',0,7); initialized.add(id+d.attribute);
    }
    if(request) c.captain!.inbox!.items.push({...c.captain!.inbox!.items[0],id:o.requestId!,playerId:id,text:`Can we work on ${d.name}?`,outcome:undefined});
    w.opportunities.push(o);
    w.sessions.push({opportunityId:sid,mode,day:c.day,status:'scheduled',log:[]});
  });
  w.recapSessionIds=w.sessions.map(s=>s.opportunityId);
  rows.forEach((row,i)=>{
    const o=w.opportunities[i],s=w.sessions[i], result=value(row,'result');
    if(result==='Abandoned') {s.log.push({day:c.day,event:'abandoned'});return;}
    if(!beginTrainingSession(c,o.id)) throw new Error(`Cannot start ${o.drill}`);
    const quality=({Excellent:1,Good:.65,Completed:.25,Failed:0} as Record<string,number>)[result];
    const m=emptyTrainingMetrics();m.attempts=drillCatalog[o.drillId!].attempts;
    m.successes=m.attempts*quality;m.deliveries=quality?1:0;
    m.actions={[o.playerId]:{[o.attribute]:quality*24}};
    s.metrics=m;
    if(!finishTrainingSession(c,o.id)) throw new Error(`Cannot finish ${o.drill}`);
  });
  last=buildTrainingRecap(c,w);
  (tools.querySelector('#recap-replay') as HTMLButtonElement).disabled=false;
  preview(last);
}
tools.querySelector('#recap-preview')!.addEventListener('click',()=>{try{generate();}catch(e){status.textContent=String(e);}});
tools.querySelector('#recap-replay')!.addEventListener('click',()=>{if(last)preview(last);});
tools.querySelector('#recap-mixed')!.addEventListener('click',()=>{
  tools.querySelectorAll<HTMLFieldSetElement>('[data-session]').forEach((row,i)=>{row.querySelector<HTMLInputElement>('[name="enabled"]')!.checked=true;row.querySelector<HTMLSelectElement>('[name="result"]')!.value=['Excellent','Failed','Abandoned'][i];});
  status.textContent='Mixed outcomes selected: successful, failed, abandoned.';
});
tools.querySelector('#recap-consolidated')!.addEventListener('click',()=>{
  tools.querySelectorAll<HTMLFieldSetElement>('[data-session]').forEach(row=>{row.querySelector<HTMLInputElement>('[name="enabled"]')!.checked=true;row.querySelector<HTMLSelectElement>('[name="player"]')!.value='Jan';row.querySelector<HTMLSelectElement>('[name="result"]')!.value='Excellent';});
  status.textContent='Three sessions for Jan; one combined slide with three affected attributes.';
});
const cursor=menuCursor(root);let previous:boolean[]=[];
function frame(now:number) {
  const pad=menuPad(),dialog=root.querySelector<HTMLDialogElement>('dialog[open]');cursor.update(pad,now,dialog??tools);
  const pressed=[0,1,4,5].map(i=>!!pad?.buttons[i]?.pressed);
  if(dialog) pressed.forEach((down,i)=>{if(down&&!previous[i])dialog.dispatchEvent(new CustomEvent('training-recap-action',{detail:['advance','skip','previous','next'][i]}));});
  else if(pressed[0]&&!previous[0])cursor.click();
  if(dialog&&Math.abs(pad?.axes[3]??0)>.22)dialog.querySelector('article')?.scrollBy(0,pad!.axes[3]*24);
  previous=pressed;requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
