import * as T from 'three';
import {FlyControls} from 'three/addons/controls/FlyControls.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildGrounds} from './grounds';
import {createGoal} from './goal';
import {grounds,stadiumName,type StadiumId} from './stadiumSelect';
import {streetArena,streetGoal} from './streetArena';
import type {MatchSettings} from './matchSettings';

/** Environment-only capture uses the same assets, sky and lighting as matches. */
export function environmentCapture(host:HTMLElement,onCapture:(blob:Blob,name:string)=>Promise<void>,options:{width?:number;height?:number;label?:string;success?:string}={}){
 const width=options.width??3840,height=options.height??2160,resolution=width===2048?"2K":"4K";
 host.innerHTML=`<div class="capture-toolbar"><label>Environment<select data-env></select></label><label>Lighting<select data-time><option>Day</option><option>Evening</option><option selected>Night</option></select></label><label>Navigation<select data-navigation><option value="orbit">Orbit</option><option value="fly">Fly camera</option></select></label><label>Camera<select data-view><option value="wide">Wide sideline</option><option value="east">East pitch corner</option><option value="west">West pitch corner</option><option value="overview">Overview</option></select></label><button type="button" data-reset>Reset camera</button></div><canvas class="capture-canvas" aria-label="Environment capture preview"></canvas><p class="workshop-help">Drag to orbit · Right-drag to pan · Scroll to zoom. Captures include the sky and environment, without players, supporters, team banners, or controls.</p><div class="capture-toolbar"><label data-train-label>Train position<input data-train aria-label="Train position" type="range" min="0" max="100" value="50"></label><button type="button" data-add disabled>${options.label??`Add ${resolution} shot to library`}</button><button type="button" data-download disabled>Download ${resolution} PNG</button></div><p data-status role="status">Loading environment…</p>`;
 const env=host.querySelector<HTMLSelectElement>('[data-env]')!,time=host.querySelector<HTMLSelectElement>('[data-time]')!,view=host.querySelector<HTMLSelectElement>('[data-view]')!;
 for(const ground of [...grounds,{id:'gulch',name:'The Gulch'}]){const option=new Option(ground.name,ground.id);env.add(option)}
 env.value='westend';
 const canvas=host.querySelector<HTMLCanvasElement>('canvas')!,status=host.querySelector<HTMLElement>('[data-status]')!;
 const add=host.querySelector<HTMLButtonElement>('[data-add]')!,download=host.querySelector<HTMLButtonElement>('[data-download]')!;
 const train=host.querySelector<HTMLInputElement>('[data-train]')!;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(1280,720,false);
 const camera=new T.PerspectiveCamera(48,width/height,.1,400);
 canvas.tabIndex=0;
 function makeFly(){const controls=new FlyControls(camera,canvas);controls.dragToLook=true;controls.movementSpeed=12;controls.rollSpeed=.45;controls.enabled=false;return controls}
 let fly=makeFly();
 canvas.onfocus=()=>{fly.enabled=navigation.value==="fly"};
 canvas.onblur=()=>{fly.dispose();fly=makeFly()};
 const navigation=host.querySelector<HTMLSelectElement>("[data-navigation]")!;
 navigation.onchange=()=>{fly.enabled=navigation.value==="fly";orbit.enabled=!fly.enabled;if(orbit.enabled){const forward=new T.Vector3();camera.getWorldDirection(forward);orbit.target.copy(camera.position).addScaledVector(forward,20);orbit.update()}canvas.focus()};
 const help=host.querySelector<HTMLElement>(".workshop-help")!;help.textContent="Orbit: drag to orbit, right-drag to pan, scroll to zoom. Fly: click the view, use WASD to move, R/F to rise/lower, Q/E to roll, and drag to look. Click outside the view to stop flying.";
 const orbit=new OrbitControls(camera,canvas);orbit.maxDistance=110;orbit.minDistance=2;orbit.maxPolarAngle=Math.PI*.49;
 let scene:T.Scene|null=null,ground:Awaited<ReturnType<typeof buildGrounds>>|null=null,disposed=false,generation=0,ready=false;
 function release(s:T.Scene){
  const textures=new Set<T.Texture>(),materials=new Set<T.Material>(),geometries=new Set<T.BufferGeometry>();
  s.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments||o instanceof T.Points){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)}if(o instanceof T.Sprite)materials.add(o.material);if(o instanceof T.Light&&'shadow'in o)(o as T.DirectionalLight).shadow?.dispose()});
  for(const material of materials){for(const value of Object.values(material))if(value instanceof T.Texture)textures.add(value);material.dispose()}
  for(const geometry of geometries)geometry.dispose();for(const texture of textures)texture.dispose();s.environment?.dispose();s.clear();
 }
 function draw(){if(scene&&!disposed)renderer.render(scene,camera)}
 orbit.addEventListener('change',draw);
 let animation=0,last=performance.now();
 function tick(now:number){const dt=Math.min((now-last)/1000,.05);last=now;if(fly.enabled&&document.activeElement===canvas){fly.update(dt);draw()}animation=requestAnimationFrame(tick)}
 animation=requestAnimationFrame(tick);
 function frame(){
  const small=env.value==='gulch',indoor=env.value==='mill';
  const poses:Record<string,[number[],number[],number]>={wide:[[16,6,27],[0,4,-19],48],east:[[20,4.8,17],[-1,3.6,-17],44],west:[[-19,5,18],[2,3.5,-17],44],overview:[[32,27,35],[0,0,0],48]};
  const [position,target,fov]=poses[view.value];
  camera.position.fromArray(position);orbit.target.fromArray(target);camera.fov=fov;
  if(small){camera.position.multiplyScalar(.78);orbit.target.set(0,3,-8)}
  if(indoor){camera.position.set(18,4,10);orbit.target.set(0,2,-7)}
  camera.updateProjectionMatrix();orbit.update();draw();
 }
 function pitch(s:T.Scene,venue:StadiumId){
  if(!['topdeck','southside','gulch'].includes(venue)){
   const color=venue==='mill'?0xe7e3d7:0xb8d9b1;
   const box=(x:number,y:number,z:number,w:number,h:number,d:number,c=color)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));mesh.position.set(x,y,z);s.add(mesh)};
   for(const z of [-12,12])box(0,.01,z,42,.02,.07);
   for(const x of [-21,0,21])box(x,.01,0,.07,.02,24);
   for(const sign of [-1,1]){for(const z of [-4.6,4.6])box(sign*18.8,.02,z,4.4,.02,.07);box(sign*16.6,.02,0,.07,.02,9.2)}
   box(21,.025,0,.12,.02,4,0xffebad);
   const circle=new T.Mesh(new T.RingGeometry(2.9,2.97,64),new T.MeshBasicMaterial({color,side:T.DoubleSide}));circle.rotation.x=-Math.PI/2;circle.position.y=.035;s.add(circle);
  }
  for(const sign of [-1,1])createGoal(s,sign*(venue==='gulch'?streetArena.length/2:21),venue==='gulch'?streetGoal:undefined);
 }
 async function load(){
  const current=++generation;ready=false;add.disabled=download.disabled=true;status.textContent='Loading environment…';
  // Keep scene construction sequential: a shared renderer owns shadow and reflection state.
  env.disabled=time.disabled=true;
  const next=new T.Scene();
  try{
   const venue=env.value as StadiumId,settings:MatchSettings={difficulty:'beginnerLeague',speed:10,time:time.value as MatchSettings['time'],weather:'Sun'};
   const built=await buildGrounds(next,renderer,settings,null,venue,undefined,false,{environmentOnly:true});
   if(disposed||generation!==current){release(next);return}
   pitch(next,venue);built.updateTrain?.intro(Number(train.value)/100);
   for(let i=0;i<60;i++)built.updateWeather(1/60);
   if(scene)release(scene);scene=next;ground=built;
   host.querySelector<HTMLElement>('[data-train-label]')!.hidden=venue!=='westend';
   frame();ready=true;add.disabled=download.disabled=false;status.textContent=`${stadiumName(venue)} · ${settings.time} · Ready to capture`;
  }catch(error){release(next);status.textContent=`Unable to load: ${(error as Error).message}`}
  finally{if(!disposed)env.disabled=time.disabled=false;else renderer.dispose()}
 }
 env.onchange=time.onchange=()=>void load();view.onchange=frame;
 host.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=frame;
 train.oninput=()=>{ground?.updateTrain?.intro(Number(train.value)/100);draw()};
 async function capture(mime:string){
  if(!ready)throw Error('Wait for the environment to load.');
  renderer.setSize(width,height,false);draw();
  try{return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Unable to capture this frame.')),mime,.94))}
  finally{renderer.setSize(1280,720,false);draw()}
 }
 async function save(downloadOnly:boolean){
  add.disabled=download.disabled=true;
  try{
   const name=`${stadiumName(env.value as StadiumId)} · ${time.value}`;
   const blob=await capture(downloadOnly?'image/png':'image/jpeg');
   if(disposed)return;
   if(downloadOnly){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${env.value}-${time.value.toLowerCase()}-${resolution.toLowerCase()}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent=`${resolution} PNG downloaded.`}
   else{await onCapture(blob,name);status.textContent=options.success??'Shot added. Save changes in the library to include it in loading screens.'}
  }catch(error){status.textContent=(error as Error).message}
  finally{if(!disposed)add.disabled=download.disabled=!ready}
 }
 add.onclick=()=>void save(false);download.onclick=()=>void save(true);
 void load();
 return ()=>{disposed=true;generation++;cancelAnimationFrame(animation);fly.dispose();orbit.dispose();if(scene)release(scene);renderer.dispose()};
}
