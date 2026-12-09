(() => {
const {DEFAULTS,clamp,stateAt,validate,disturbanceAt,parseDisturbanceTimes} = globalThis.StaticPeachTimeline;
const $=id=>document.getElementById(id);
let config=structuredClone(DEFAULTS),time=0,playing=false,epoch=0,origin=0,context,revision=0;
const storageKey='static-peach-ident-settings-v1';
let activeSettingsTab='picture',storageReady=false;
function saveSettings(){
 if(!storageReady)return;
 try{
  const ui={tab:activeSettingsTab};for(const id of ['sound','effects','motion','noise'])ui[id]=$(id).checked;
  localStorage.setItem(storageKey,JSON.stringify({version:1,config,ui}));
  $('save-status').textContent='Settings saved automatically in this browser.';
 }catch{
  $('save-status').textContent='Browser storage unavailable — copy JSON to keep your settings.';
 }
}
function restoreSettings(){
 try{
  const raw=localStorage.getItem(storageKey);if(!raw)return;
  const saved=JSON.parse(raw);
  if(saved?.version!==1||!saved.config)throw Error('Unsupported saved settings');
  const restored=validate(saved.config);
  config=restored;
  for(const id of ['sound','effects','motion','noise'])if(typeof saved.ui?.[id]==='boolean')$(id).checked=saved.ui[id];
  if(['timing','audio','picture','config'].includes(saved.ui?.tab))activeSettingsTab=saved.ui.tab;
  announce('Restored your most recent settings. Reattach any audio or artwork files to use them.');
 }catch{
  announce('Could not restore saved settings. Defaults loaded; the playground is ready to use.');
 }
}
const buffers={},images={},sources=[];
const screen=$('screen'),out=screen.getContext('2d');
const composition=document.createElement('canvas'),picture=composition.getContext('2d');
const display=StaticPeachRenderer.create();
const damaged=document.createElement('canvas'),damage=damaged.getContext('2d');
const {modes:renderModes,controls:renderControls,effective:renderEffects}=StaticPeachRender;
let compareClean=false;
const native=document.createElement('canvas');native.width=320;native.height=180;const ctx=native.getContext('2d');
const waveCanvas=document.createElement('canvas');waveCanvas.width=320;waveCanvas.height=180;const waveCtx=waveCanvas.getContext('2d');
const peach=new Path2D('M 153 40 L 145 36 L 133 36 L 133 40 L 125 40 L 125 45 L 119 45 L 119 53 L 115 53 L 115 75 L 119 75 L 119 86 L 125 86 L 125 94 L 135 94 L 135 100 L 146 100 L 146 105 L 160 105 L 160 108 L 169 108 L 169 104 L 180 104 L 180 99 L 189 99 L 189 92 L 197 92 L 197 82 L 202 82 L 202 56 L 198 56 L 198 47 L 190 47 L 190 41 L 180 41 L 180 37 L 168 37 L 168 40 Z');
const leaf=new Path2D('M 158 35 L 158 29 L 164 29 L 164 24 L 173 24 L 173 21 L 187 21 L 187 28 L 181 28 L 181 33 L 171 33 L 171 37 L 163 37 L 163 40 L 158 40 Z');
const announce=message=>$('status').textContent=message;
const now=()=>context?context.currentTime*1000:performance.now();
function currentTime(){return playing?Math.min(config.duration,origin+(now()-epoch)*config.speed):time;}
function stopAudio(){for(const s of sources){try{s.stop();}catch{}s.disconnect();}sources.length=0;}
function scheduleAudio(){stopAudio();if(!$('sound').checked||!context)return;
 const names=config.audioMode==='mixed'?['mixed']:['click','static','moog','rhodes','accent'];
 for(const name of names){const buffer=buffers[name],cue=config.cues[name];if(!buffer)continue;
 const offset=Math.max(0,(time-cue.start)/1000);if(offset>=buffer.duration)continue;
 const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.playbackRate.value=config.speed;gain.gain.value=cue.volume;source.connect(gain);gain.connect(context.destination);
 source.onended=()=>gain.disconnect();source.start(Math.max(context.currentTime,epoch/1000+(cue.start-origin)/1000/config.speed),offset);sources.push(source);}
}
async function play(){const token=++revision;try{context??=new AudioContext();await context.resume();if(token!==revision)return;if(time>=config.duration)time=0;origin=time;epoch=now();playing=true;scheduleAudio();$('play').textContent='Pause';announce(!$('sound').checked?'Playing with sound muted — enable Sound to hear the recording.':config.audioMode==='mixed'?(buffers.mixed?`Playing mastered soundtrack: ${config.cues.mixed.file}`:'Playing silently — load a mastered soundtrack below.'):'Playing individual audio cues.');}catch(e){announce(`Playback unavailable: ${e.message}`);}}
function pause(){++revision;time=currentTime();playing=false;stopAudio();$('play').textContent='Play ident';render();}
function seek(value){pause();time=clamp(value,0,config.duration);render();}
function layer(name,alpha,draw){if(alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;if(images[name])ctx.drawImage(images[name],0,0,320,180);else draw();ctx.restore();}
function trace(path,fraction){waveCtx.beginPath();waveCtx.moveTo(...path[0]);const distances=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1]));let remaining=distances.reduce((a,b)=>a+b,0)*fraction;for(let i=0;i<distances.length&&remaining>0;i++){const a=path[i],b=path[i+1],f=Math.min(1,remaining/(distances[i]||1));waveCtx.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);remaining-=distances[i];}waveCtx.stroke();}
function drawText(target,s,p){
 function textLayer(name,alpha,draw){if(alpha<=0)return;target.save();target.globalAlpha=alpha;if(images[name])target.drawImage(images[name],0,0,320,180);else draw();target.restore();}
 textLayer('wordmark',s.word,()=>{target.fillStyle=p.cream;target.font='900 32px "Helvetica Neue", Helvetica, Arial, sans-serif';target.textAlign='center';target.letterSpacing='-1.4px';target.fillText('static peach',160,143);target.letterSpacing='0px';});
 textLayer('studios',s.studios,()=>{target.fillStyle=p.cream;target.font='bold 8px Helvetica, Arial, sans-serif';target.textAlign='center';const text='STUDIOS';for(let i=0;i<text.length;i++)target.fillText(text[i],124+i*12,162);});
}
// Pure timestamp-driven interference; no accumulated state or random frame history.
function disturb(source,hit){
 if(!hit.amount)return source;
 const w=source.width,h=source.height;
 if(damaged.width!==w||damaged.height!==h){damaged.width=w;damaged.height=h;}
 let seed=hit.seed>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const a=hit.amount,scale=w/640;
 damage.setTransform(1,0,0,1,0,0);damage.clearRect(0,0,w,h);
 const roll=hit.big?Math.round(Math.sin(hit.phase*28)*h*.018*a):0;
 const shake=Math.round((random()-.5)*w*.012*a);
 damage.drawImage(source,shake,roll); // A brief dark edge as the picture loses lock.
 const count=hit.big?9:3;
 for(let i=0;i<count;i++){
  const y=Math.floor(random()*h),height=Math.min(h-y,Math.max(1,Math.floor((3+random()*(hit.big?30:10))*scale)));
  const shift=Math.round((random()-.5)*w*(hit.big?.14:.045)*a);
  damage.drawImage(source,0,y,w,height,shift,y,w,height);
  if(shift>0)damage.drawImage(source,w-shift,y,shift,height,0,y,shift,height);
  if(shift<0)damage.drawImage(source,0,y,-shift,height,w+shift,y,-shift,height);
 }
 // Offset ghost signal and narrow tape dropouts, with no full-screen flash.
 damage.save();damage.globalAlpha=.18*a;damage.drawImage(source,Math.round(12*scale*a),0);damage.restore();
 const bandY=Math.floor(random()*h),bandHeight=Math.max(2,Math.round(h*(hit.big?.18:.06)));
 for(let i=0;i<(hit.big?850:220);i++){
  const x=Math.floor(random()*w),y=(bandY+Math.floor(random()*bandHeight))%h;
  const light=random()>.45;damage.fillStyle=light?`rgba(244,227,188,${random()*.6*a})`:`rgba(0,0,0,${random()*.8*a})`;
  damage.fillRect(x,y,Math.max(1,Math.round((1+random()*10)*scale)),Math.max(1,Math.round(scale)));
 }
 for(let i=0;i<3;i++){damage.fillStyle=`rgba(0,0,0,${.35*a})`;damage.fillRect(0,Math.floor(random()*h),w,Math.max(1,Math.round(scale)));}
 return damaged;
}
function render(){
 const s=stateAt(time,config,$('motion').checked),p=config.palette;
 const reducedMotion=$('motion').checked;
 const e=renderEffects(config.render,{enabled:$('effects').checked&&!compareClean,noise:$('noise').checked,motion:reducedMotion});
 const rect=screen.getBoundingClientRect();
 const width=Math.max(320,Math.min(2560,Math.round((rect.width||640)*(globalThis.devicePixelRatio||1))));
 const height=Math.round(width*9/16),ratio=width/(rect.width||640);
 if(screen.width!==width||screen.height!==height){screen.width=composition.width=width;screen.height=composition.height=height;}
 if(composition.width!==width||composition.height!==height){composition.width=width;composition.height=height;}
 const nativeHeight=e.resolution,nativeWidth=Math.round(nativeHeight*16/9);
 if(native.height!==nativeHeight||native.width!==nativeWidth){native.width=nativeWidth;native.height=nativeHeight;}
 ctx.setTransform(nativeWidth/320,0,0,nativeHeight/180,0,0);ctx.imageSmoothingEnabled=false;
 ctx.clearRect(0,0,320,180);ctx.fillStyle='#000';ctx.fillRect(0,0,320,180);
 if(time>0){ctx.save();if(s.power<1&&!$('motion').checked){const height=Math.max(1,Math.floor(180*s.power*s.power));ctx.beginPath();ctx.rect(0,90-height/2,320,height);ctx.clip();}ctx.fillStyle=p.background;ctx.fillRect(0,0,320,180);
 if(s.power<1&&!$('motion').checked){ctx.fillStyle=p.cream;ctx.globalAlpha=(1-s.power)*.7;ctx.fillRect(25,89,270,1);ctx.globalAlpha=1;}
 layer('peach',s.peach,()=>{ctx.fillStyle=p.peach;ctx.fill(peach)});layer('leaf',s.peach,()=>{ctx.fillStyle=p.leaf;ctx.fill(leaf)});
 if(s.wave>0){waveCtx.clearRect(0,0,320,180);waveCtx.save();waveCtx.strokeStyle=p.cream;waveCtx.lineWidth=3;waveCtx.lineJoin='miter';waveCtx.lineCap='butt';trace(config.artwork.wave,s.wave);waveCtx.globalCompositeOperation='destination-in';if(images.peach)waveCtx.drawImage(images.peach,0,0,320,180);else{waveCtx.fillStyle='#fff';waveCtx.fill(peach);}waveCtx.restore();ctx.save();ctx.globalAlpha=s.peach;ctx.drawImage(waveCanvas,0,0);ctx.restore();}
 if(!config.render.crispText)drawText(ctx,s,p);
 if(s.power<1&&e.mode!==0&&!$('noise').checked&&!reducedMotion){let seed=Math.floor(time/32)+7;for(let i=0;i<130;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ctx.fillStyle=`rgba(244,227,188,${(1-s.power)*.18})`;ctx.fillRect(seed%320,(seed>>>12)%180,1+(seed%5),1);}}
 ctx.restore();}
 picture.setTransform(1,0,0,1,0,0);picture.clearRect(0,0,width,height);picture.imageSmoothingEnabled=false;picture.drawImage(native,0,0,width,height);
 if(config.render.crispText&&time>0){
  picture.save();picture.setTransform(width/320,0,0,height/180,0,0);picture.imageSmoothingEnabled=true;
  if(s.power<1&&!reducedMotion){const opening=Math.max(1,Math.floor(180*s.power*s.power));picture.beginPath();picture.rect(0,90-opening/2,320,opening);picture.clip();}
  drawText(picture,s,p);picture.restore();
 }
 out.clearRect(0,0,width,height);
 const hit=disturbanceAt(time,config,!$('effects').checked||compareClean||reducedMotion||$('noise').checked);
 const gpu=display.draw(disturb(composition,hit),out,time===0?{...e,mode:0}:e,reducedMotion||$('noise').checked?0:time,ratio);
 $('render-status').textContent=hit.amount>0?'Channel interference · timed disturbance active':e.mode===0?'Clean preview · display effects bypassed':gpu?'Live adjustments · saved in configuration JSON':'GPU effects unavailable — showing crisp artwork with scanlines only.';
 $('crt').hidden=true;
 $('scrub').value=String(time);$('time').value=`${(time/1000).toFixed(3)} / ${(config.duration/1000).toFixed(3)} s`;
}
function frame(){if(playing){time=currentTime();if(time>=config.duration){pause();announce('Final frame held. Replay to begin again.');}else render();}requestAnimationFrame(frame);}
function updateJson(){$('config').value=JSON.stringify(config,null,2);$('scrub').max=String(config.duration);saveSettings();}
function commit(next,extend=false){pause();if(extend){const end=Math.max(next.powerDuration,next.peachStart+next.peachDuration,next.waveStart+next.waveDuration,next.wordStart+next.wordDuration,next.studiosStart+next.studiosDuration);next.duration=Math.max(next.duration,end+next.holdDuration);}validate(next);config=next;time=Math.min(time,config.duration);updateJson();render();}
function field(parent,label,value,options,onchange){const wrap=document.createElement('label');wrap.className='field';const name=document.createElement('span');name.textContent=label;const input=document.createElement('input');Object.assign(input,{type:'number',min:'0',step:'.01',value:String(value),...options});wrap.append(name,input);parent.append(wrap);input.addEventListener('change',()=>{try{onchange(input.type==='color'?input.value:Number(input.value));}catch(e){announce(e.message);buildControls();}});return input;}
const timingLabels={duration:'Total duration',powerDuration:'CRT power-on',peachStart:'Peach start',peachDuration:'Peach duration',waveStart:'Waveform start',waveDuration:'Waveform duration',wordStart:'Wordmark start',wordDuration:'Wordmark duration',studiosStart:'STUDIOS start',studiosDuration:'STUDIOS duration',holdDuration:'Minimum final hold',speed:'Playback speed ×'};
function buildControls(){
 buildRenderControls();
 buildDisturbanceControls();
 $('timings').replaceChildren();for(const [key,label]of Object.entries(timingLabels))field($('timings'),label,key==='speed'?config[key]:config[key]/1000,{min:key==='speed'?'.1':'0',max:key==='speed'?'4':'120'},v=>{const next=structuredClone(config);next[key]=key==='speed'?v:Math.round(v*1000);commit(next,key!=='duration');buildControls();});
 $('markers').replaceChildren();config.waveMarkers.forEach((m,i)=>{if(i===0||i===config.waveMarkers.length-1)return;field($('markers'),`Path ${Math.round(m.progress*100)}%`,m.at/1000*config.waveDuration/1000,{},v=>{const next=structuredClone(config);next.waveMarkers[i].at=v*1000000/Math.max(1,config.waveDuration);commit(next);});});
 $('palette').replaceChildren();for(const [key,value] of Object.entries(config.palette))field($('palette'),key,value,{type:'color'},v=>{const next=structuredClone(config);next.palette[key]=v;commit(next);});
 $('audio-mode').value=config.audioMode;$('audio-slots').replaceChildren();
 const names={click:'Mechanical power switch',static:'CRT static / electrical noise',moog:'Moog melodic phrase',rhodes:'Rhodes resolution',accent:'Final musical accent',mixed:'Mastered soundtrack'};
 for(const [key,label]of Object.entries(names)){const slot=document.createElement('div');slot.className='slot';const title=document.createElement('strong');title.textContent=label;const file=document.createElement('input');file.type='file';file.accept='audio/*';file.setAttribute('aria-label',`Load ${label}`);const info=document.createElement('p');info.textContent=buffers[key]?`${config.cues[key].file} · ${buffers[key].duration.toFixed(2)} s`:(config.cues[key].file?`Reattach: ${config.cues[key].file}`:'No recording loaded');slot.append(title,file,info);const fields=document.createElement('div');fields.className='fields';slot.append(fields);
 if(key!=='mixed')field(fields,'Start (s)',config.cues[key].start/1000,{},v=>{const next=structuredClone(config);next.cues[key].start=Math.round(v*1000);commit(next);});field(fields,'Volume',config.cues[key].volume,{max:'1',step:'.05'},v=>{const next=structuredClone(config);next.cues[key].volume=v;commit(next);});
 file.addEventListener('change',async()=>{
  const selected=file.files[0];if(!selected)return;
  pause();announce(`Loading ${selected.name}…`);
  try {
   context??=new AudioContext();
   // Resume during the file-picker gesture, before asynchronous decoding.
   await context.resume();
   const decoded=await context.decodeAudioData(await selected.arrayBuffer());
   pause();
   buffers[key]=decoded;loadedFiles[key]=selected.name;config.cues[key].file=selected.name;
   if(key==='mixed'){config.audioMode='mixed';time=0;}
   updateJson();buildControls();render();
   const source=key==='mixed'?'Mastered soundtrack selected. ':'';
   const muted=$('sound').checked?'':'Sound is muted; enable Sound to hear it. ';
   announce(`${source}Loaded ${selected.name}. ${muted}Press Play or Replay to listen.`);
  }catch(e){announce(`Could not decode audio: ${e.message}`);}
 });
 if(buffers[key]){const clear=document.createElement('button');clear.textContent='Remove recording';clear.onclick=()=>{pause();delete buffers[key];config.cues[key].file='';updateJson();buildControls();};slot.append(clear);}$('audio-slots').append(slot);}
 $('assets').replaceChildren();for(const key of ['peach','leaf','wordmark','studios']){const label=document.createElement('label');label.textContent=key;const input=document.createElement('input');input.type='file';input.accept='image/png,image/webp,image/svg+xml';label.append(input);$('assets').append(label);input.onchange=async()=>{const file=input.files[0];if(!file)return;pause();const url=URL.createObjectURL(file),img=new Image();try{img.src=url;await img.decode();images[key]=img;config.artwork[key]=file.name;updateJson();render();announce(`Replaced ${key} with ${file.name}.`);}catch(e){announce(`Could not load image: ${e.message}`);}finally{URL.revokeObjectURL(url);}};if(images[key]){const clear=document.createElement('button');clear.textContent=`Reset ${key}`;clear.onclick=()=>{delete images[key];config.artwork[key]='';updateJson();buildControls();render();};$('assets').append(clear);}}
}
function buildDisturbanceControls(){
 const container=$('disturbance-controls');container.replaceChildren();
 function save(next){
  for(const cue of Object.values(next.disturbances))for(const t of cue.times)next.duration=Math.max(next.duration,t+cue.duration);
  commit(next);buildControls();
 }
 for(const kind of ['big','little']){
  const cue=config.disturbances[kind],card=document.createElement('div');card.className='disturbance-card';
  const title=document.createElement('h3');title.textContent=kind==='big'?'Big hit — smack the TV':'Little hit — signal hiccup';
  const label=document.createElement('label');label.textContent='Times (seconds, separated by commas)';
  const input=document.createElement('input');input.type='text';input.value=cue.times.map(t=>(t/1000).toFixed(3)).join(', ');input.placeholder='e.g. 1.20, 2.75';input.setAttribute('aria-label',`${kind} disturbance times`);label.append(input);
  input.addEventListener('change',()=>{try{const next=structuredClone(config);next.disturbances[kind].times=parseDisturbanceTimes(input.value);save(next);announce(`${kind==='big'?'Big':'Little'} hit times saved.`);}catch(error){announce(error.message);input.value=config.disturbances[kind].times.map(t=>(t/1000).toFixed(3)).join(', ');}});
  const fields=document.createElement('div');fields.className='fields';
  field(fields,'Duration (s)',cue.duration/1000,{min:'.03',max:'1.5',step:'.01'},v=>{const next=structuredClone(config);next.disturbances[kind].duration=Math.round(v*1000);save(next);});
  field(fields,'Strength',cue.strength,{min:'0',max:'1',step:'.05'},v=>{const next=structuredClone(config);next.disturbances[kind].strength=v;save(next);});
  const actions=document.createElement('div');actions.className='disturbance-actions';
  const add=document.createElement('button');add.textContent='Add at playhead';add.onclick=()=>{try{const next=structuredClone(config);next.disturbances[kind].times=[...new Set([...cue.times,Math.round(currentTime())])].sort((a,b)=>a-b);save(next);}catch(error){announce(error.message);}};
  const preview=document.createElement('button');preview.textContent='Preview first hit';preview.disabled=!cue.times.length;preview.onclick=()=>{seek(Math.max(0,cue.times[0]-150));play();};
  const clear=document.createElement('button');clear.textContent='Clear';clear.onclick=()=>{const next=structuredClone(config);next.disturbances[kind].times=[];save(next);};
  actions.append(add,preview,clear);card.append(title,label,fields,actions);container.append(card);
 }
}
function buildRenderControls(){
 const select=$('render-mode');select.replaceChildren();
 for(const mode of renderModes){const option=document.createElement('option');option.value=mode.id;option.textContent=mode.name;select.append(option);}
 select.value=config.render.mode;$('crisp-text').checked=config.render.crispText;
 const mode=renderModes.find(m=>m.id===config.render.mode);
 $('render-description').textContent=mode.description;
 const settings={...mode.defaults,...config.render.overrides[mode.id]};
 const container=$('render-sliders');container.replaceChildren();
 function slider(key,label,value,min,max,step,unit,change){
  const row=document.createElement('label');row.className='render-slider';
  const title=document.createElement('span');title.textContent=label;
  const output=document.createElement('output');
  const format=v=>unit==='percent'?`${Math.round(v*1000)/10}%`:unit==='palette'?['Green','Amber','Silver'][v]:`${v}${unit}`;
  output.value=format(value);
  const input=document.createElement('input');Object.assign(input,{type:'range',min:String(min),max:String(max),step:String(step),value:String(value)});input.setAttribute('aria-label',label);
  row.append(title,output,input);container.append(row);
  input.addEventListener('input',()=>{const v=Number(input.value);output.value=format(v);change(v);updateJson();render();});
 }
 if(mode.id!=='clean')slider('intensity','Overall effect intensity',config.render.intensity,0,1,.01,'percent',v=>config.render.intensity=v);
 for(const [key,[label,min,max,step,unit]]of Object.entries(renderControls)){
  if(['precision','dithering'].includes(key)&&!['console-16bit','pocket-retro'].includes(mode.id))continue;
  if(key==='precision'&&mode.id==='pocket-retro')continue;
  if(key==='palette'&&mode.id!=='pocket-retro')continue;
  if(mode.id==='clean')continue;
  slider(key,label,settings[key],min,max,step,unit,v=>{config.render.overrides[mode.id]??={};config.render.overrides[mode.id][key]=v;});
 }
}
$('render-mode').onchange=()=>{compareClean=false;$('compare-render').textContent='Compare clean';$('compare-render').setAttribute('aria-pressed','false');config.render.mode=$('render-mode').value;$('effects').checked=true;updateJson();buildRenderControls();render();};
$('crisp-text').onchange=()=>{config.render.crispText=$('crisp-text').checked;updateJson();render();};
$('reset-render').onclick=()=>{delete config.render.overrides[config.render.mode];config.render.intensity=.7;buildRenderControls();updateJson();render();};
$('compare-render').onclick=()=>{compareClean=!compareClean;$('compare-render').textContent=compareClean?'Return to effects':'Compare clean';$('compare-render').setAttribute('aria-pressed',String(compareClean));render();};
globalThis.addEventListener('resize',render);
$('play').onclick=()=>playing?pause():play();$('replay').onclick=()=>{seek(0);play();};$('scrub').oninput=()=>seek(Number($('scrub').value));
for(const key of ['effects','motion','noise'])$(key).onchange=()=>{saveSettings();render();};
$('motion').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;$('noise').checked=$('motion').checked;
$('sound').onchange=()=>{saveSettings();if(playing){time=currentTime();scheduleAudio();}};
$('audio-mode').onchange=()=>{const next=structuredClone(config);next.audioMode=$('audio-mode').value;commit(next);};
$('reset').onclick=()=>{const next=structuredClone(config);for(const key of Object.keys(timingLabels))next[key]=DEFAULTS[key];next.waveMarkers=structuredClone(DEFAULTS.waveMarkers);for(const key of Object.keys(next.cues)){next.cues[key].start=DEFAULTS.cues[key].start;next.cues[key].volume=DEFAULTS.cues[key].volume;}commit(next);buildControls();announce('Default timings and cue levels restored.');};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('config').value);announce('Configuration copied.');}catch{$('config').select();announce('Select and copy the JSON with your keyboard.');}};
$('apply').onclick=()=>{try{const next=validate(JSON.parse($('config').value));for(const k of Object.keys(images))if(next.artwork[k]!==config.artwork[k])delete images[k];commit(next);for(const k of Object.keys(buffers))if(next.cues[k].file!==loadedFiles[k])delete buffers[k];buildControls();announce('Configuration applied. Reattach any referenced files that are not loaded.');}catch(e){announce(`Configuration not applied: ${e.message}`);}};
const loadedFiles={}; // Track loaded media identity independently of imported configuration.

$('fullscreen').onclick=async()=>{try{await $('viewport').requestFullscreen();}catch{announce('Fullscreen unavailable in this browser.');}};
document.addEventListener('keydown',event=>{if(event.code==='Space'&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName)){event.preventDefault();playing?pause():play();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
// Tabs only change panel visibility, preserving loaded media and playback.
const settingsTabs=['timing','audio','picture','config'];
function selectSettingsTab(name,focus=false){
 activeSettingsTab=name;saveSettings();
 for(const id of settingsTabs){const active=id===name;const tab=$(`tab-${id}`);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;$(`panel-${id}`).hidden=!active;}
 if(focus)$(`tab-${name}`).focus();
}
for(const [index,name]of settingsTabs.entries()){
 const tab=$(`tab-${name}`);
 tab.onclick=()=>selectSettingsTab(name);
 tab.addEventListener('keydown',event=>{
  let next=index;
  if(event.key==='ArrowRight')next=(index+1)%settingsTabs.length;
  else if(event.key==='ArrowLeft')next=(index+settingsTabs.length-1)%settingsTabs.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=settingsTabs.length-1;
  else return;
  event.preventDefault();selectSettingsTab(settingsTabs[next],true);
 });
}
restoreSettings();selectSettingsTab(activeSettingsTab);storageReady=true;
buildControls();updateJson();render();requestAnimationFrame(frame);

})();
