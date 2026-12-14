import {StaticPeachRender} from './render-settings.js';
const DEFAULTS = {
  render:StaticPeachRender.defaults(),
  disturbances:{big:{times:[],duration:400,strength:1},little:{times:[],duration:160,strength:.4}},
  duration:4000, powerDuration:350, peachStart:500, peachDuration:500,
  waveStart:1000, waveDuration:1000, wordStart:2000, wordDuration:500,
  studiosStart:2500, studiosDuration:500, holdDuration:1000, speed:1,
  palette:{background:'#181919',peach:'#DF7439',leaf:'#A2A047',cream:'#F4E3BC'},
  // Full composition coordinates at a native 320 × 180 resolution.
  artwork:{peach:'',leaf:'',wordmark:'',studios:'',wave:[[116,70],[133,70],[133,65],[139,65],[139,80],[145,80],[145,52],[151,52],[151,87],[157,87],[157,63],[163,63],[163,75],[169,75],[169,59],[175,59],[175,70],[204,70]]},
  waveMarkers:[{at:0,progress:0},{at:250,progress:.25},{at:500,progress:.5},{at:750,progress:.75},{at:1000,progress:1}],
  audioMode:'cues', cues:{click:{start:0,volume:1,file:''},static:{start:40,volume:.35,file:''},moog:{start:500,volume:.8,file:''},rhodes:{start:2000,volume:.8,file:''},accent:{start:2500,volume:.65,file:''},mixed:{start:0,volume:1,file:''}}
};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function progress(t,start,duration){return t<start?0:duration===0?1:clamp((t-start)/duration)}
function waveProgress(t,c){if(c.waveDuration===0)return t>=c.waveStart?1:0;const elapsed=clamp((t-c.waveStart)/Math.max(1,c.waveDuration))*1000;const markers=c.waveMarkers;for(let i=1;i<markers.length;i++){if(elapsed<=markers[i].at){const a=markers[i-1],b=markers[i];return a.progress+(b.progress-a.progress)*clamp((elapsed-a.at)/(b.at-a.at));}}return 1;}
function stateAt(t,c,reduced=false){return {power:progress(t,0,c.powerDuration),peach:progress(t,c.peachStart,reduced?0:c.peachDuration),wave:reduced?(t>=c.waveStart?1:0):waveProgress(t,c),word:progress(t,c.wordStart,reduced?0:c.wordDuration),studios:progress(t,c.studiosStart,reduced?0:c.studiosDuration)}}
function disturbanceAt(t,c,disabled=false){
 if(disabled||t<=0)return {amount:0,phase:0,seed:0,big:false};
 let hit={amount:0,phase:0,seed:0,big:false};
 for(const kind of ['big','little']){const cue=c.disturbances[kind];for(const start of cue.times){
  const phase=(t-start)/cue.duration;if(phase<0||phase>=1)continue;
  const amount=cue.strength*Math.pow(1-phase,1.6);
  if(amount>hit.amount)hit={amount,phase,seed:Math.floor((t-start)/24)+Math.round(start)*31+(kind==='big'?701:103),big:kind==='big'};
 }}return hit;
}
function parseDisturbanceTimes(value){
 if(!value.trim())return [];
 const tokens=value.split(',').map(v=>v.trim());
 if(tokens.some(v=>!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)))throw Error('Enter seconds separated by commas, for example 1.20, 2.75.');
 const times=[...new Set(tokens.map(v=>Math.round(Number(v)*1000)))].sort((a,b)=>a-b);
 if(times.length>64||times.some(v=>!Number.isFinite(v)||v<0||v>120000))throw Error('Use up to 64 times between 0 and 120 seconds.');
 return times;
}
function validate(c){
 c.disturbances??=structuredClone(DEFAULTS.disturbances);
 for(const kind of ['big','little']){const cue=c.disturbances[kind];
  if(!cue||!Array.isArray(cue.times)||cue.times.length>64||!Number.isFinite(cue.duration)||cue.duration<30||cue.duration>1500||!Number.isFinite(cue.strength)||cue.strength<0||cue.strength>1||cue.times.some(t=>!Number.isFinite(t)||t<0||t+cue.duration>c.duration))throw Error(`Invalid ${kind} disturbance: times and durations must fit inside the ident.`);
 }

 c.render=StaticPeachRender.normalize(c.render);
 const keys=['duration','powerDuration','peachStart','peachDuration','waveStart','waveDuration','wordStart','wordDuration','studiosStart','studiosDuration','holdDuration'];
 for(const k of keys)if(!Number.isFinite(c[k])||c[k]<0)throw Error(`Invalid ${k}`);
 if(c.duration<100||c.duration>120000||!Number.isFinite(c.speed)||c.speed<.1||c.speed>4)throw Error('Duration must be 0.1–120 seconds; speed must be 0.1–4×.');
 const end=Math.max(c.powerDuration,c.peachStart+c.peachDuration,c.waveStart+c.waveDuration,c.wordStart+c.wordDuration,c.studiosStart+c.studiosDuration);
 if(end+c.holdDuration>c.duration)throw Error('Total duration must include every reveal plus the final hold.');
 for(const k of Object.keys(DEFAULTS.palette))if(!/^#[0-9a-f]{6}$/i.test(c.palette[k]))throw Error('Use six-digit hex colors.');
 const m=c.waveMarkers;if(!Array.isArray(m)||m.length<2||m[0].at!==0||m[0].progress!==0||m.at(-1).at!==1000||m.at(-1).progress!==1)throw Error('Wave markers must run from 0/0 to 1000/1.');
 m.forEach((v,i)=>{if(!Number.isFinite(v.at)||!Number.isFinite(v.progress)||v.progress<0||v.progress>1||(i&&(v.at<=m[i-1].at||v.progress<m[i-1].progress)))throw Error('Wave markers must increase in time and progress.');});
 if(!['cues','mixed'].includes(c.audioMode))throw Error('Unknown audio mode.');
 for(const k of Object.keys(DEFAULTS.cues)){const v=c.cues[k];if(!v||!Number.isFinite(v.start)||v.start<0||!Number.isFinite(v.volume)||v.volume<0||v.volume>1||typeof v.file!=='string')throw Error(`Invalid audio cue: ${k}`);}
 if(c.cues.mixed.start!==0)throw Error('Mastered soundtrack must start at zero.');
 if(!Array.isArray(c.artwork.wave)||c.artwork.wave.length<2||c.artwork.wave.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isFinite(n)||Math.abs(n)>1000)))throw Error('Invalid waveform points.');
 c.artwork.wave.slice(1).forEach((p,i)=>{const a=c.artwork.wave[i];if(p[0]!==a[0]&&p[1]!==a[1])throw Error('Waveform segments must be horizontal or vertical.');});
 for(const k of ['peach','leaf','wordmark','studios'])if(typeof c.artwork[k]!=='string')throw Error('Invalid asset name.');
 return c;
}

export const StaticPeachTimeline = { DEFAULTS, clamp, progress, waveProgress, stateAt, validate, disturbanceAt, parseDisturbanceTimes };
