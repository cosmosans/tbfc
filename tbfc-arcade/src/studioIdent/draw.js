import {StaticPeachTimeline} from './timeline.js';
import {StaticPeachRenderer} from './renderer.js';
import {StaticPeachRender} from './render-settings.js';
import {StaticPeachConfig} from './config.js';
// Drawing and interference preserved from the original ident playground.
export function createIdent(screen) {
const {stateAt, disturbanceAt} = StaticPeachTimeline;
const images={};
const config=StaticPeachConfig;
let time=0,reducedMotion=false,reducedNoise=false;
const out=screen.getContext('2d');
const composition=document.createElement('canvas'),picture=composition.getContext('2d');
const display=StaticPeachRenderer.create();
const damaged=document.createElement('canvas'),damage=damaged.getContext('2d');
const {modes:renderModes,controls:renderControls,effective:renderEffects}=StaticPeachRender;

const native=document.createElement('canvas');native.width=320;native.height=180;const ctx=native.getContext('2d');
const waveCanvas=document.createElement('canvas');waveCanvas.width=320;waveCanvas.height=180;const waveCtx=waveCanvas.getContext('2d');
const peach=new Path2D('M 153 40 L 145 36 L 133 36 L 133 40 L 125 40 L 125 45 L 119 45 L 119 53 L 115 53 L 115 75 L 119 75 L 119 86 L 125 86 L 125 94 L 135 94 L 135 100 L 146 100 L 146 105 L 160 105 L 160 108 L 169 108 L 169 104 L 180 104 L 180 99 L 189 99 L 189 92 L 197 92 L 197 82 L 202 82 L 202 56 L 198 56 L 198 47 L 190 47 L 190 41 L 180 41 L 180 37 L 168 37 L 168 40 Z');
const leaf=new Path2D('M 158 35 L 158 29 L 164 29 L 164 24 L 173 24 L 173 21 L 187 21 L 187 28 L 181 28 L 181 33 L 171 33 L 171 37 L 163 37 L 163 40 L 158 40 Z');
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
 const s=stateAt(time,config,reducedMotion),p=config.palette;

 const e=renderEffects(config.render,{enabled:true,noise:reducedNoise,motion:reducedMotion});
 const rect=screen.getBoundingClientRect();
 const width=Math.max(320,Math.min(2560,Math.round((rect.width||640)*(globalThis.devicePixelRatio||1))));
 const height=Math.round(width*9/16),ratio=width/(rect.width||640);
 if(screen.width!==width||screen.height!==height){screen.width=composition.width=width;screen.height=composition.height=height;}
 if(composition.width!==width||composition.height!==height){composition.width=width;composition.height=height;}
 const nativeHeight=e.resolution,nativeWidth=Math.round(nativeHeight*16/9);
 if(native.height!==nativeHeight||native.width!==nativeWidth){native.width=nativeWidth;native.height=nativeHeight;}
 ctx.setTransform(nativeWidth/320,0,0,nativeHeight/180,0,0);ctx.imageSmoothingEnabled=false;
 ctx.clearRect(0,0,320,180);ctx.fillStyle='#000';ctx.fillRect(0,0,320,180);
 if(time>0){ctx.save();if(s.power<1&&!reducedMotion){const height=Math.max(1,Math.floor(180*s.power*s.power));ctx.beginPath();ctx.rect(0,90-height/2,320,height);ctx.clip();}ctx.fillStyle=p.background;ctx.fillRect(0,0,320,180);
 if(s.power<1&&!reducedMotion){ctx.fillStyle=p.cream;ctx.globalAlpha=(1-s.power)*.7;ctx.fillRect(25,89,270,1);ctx.globalAlpha=1;}
 layer('peach',s.peach,()=>{ctx.fillStyle=p.peach;ctx.fill(peach)});layer('leaf',s.peach,()=>{ctx.fillStyle=p.leaf;ctx.fill(leaf)});
 if(s.wave>0){waveCtx.clearRect(0,0,320,180);waveCtx.save();waveCtx.strokeStyle=p.cream;waveCtx.lineWidth=3;waveCtx.lineJoin='miter';waveCtx.lineCap='butt';trace(config.artwork.wave,s.wave);waveCtx.globalCompositeOperation='destination-in';if(images.peach)waveCtx.drawImage(images.peach,0,0,320,180);else{waveCtx.fillStyle='#fff';waveCtx.fill(peach);}waveCtx.restore();ctx.save();ctx.globalAlpha=s.peach;ctx.drawImage(waveCanvas,0,0);ctx.restore();}
 if(!config.render.crispText)drawText(ctx,s,p);
 if(s.power<1&&e.mode!==0&&!reducedMotion&&!reducedMotion){let seed=Math.floor(time/32)+7;for(let i=0;i<130;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ctx.fillStyle=`rgba(244,227,188,${(1-s.power)*.18})`;ctx.fillRect(seed%320,(seed>>>12)%180,1+(seed%5),1);}}
 ctx.restore();}
 picture.setTransform(1,0,0,1,0,0);picture.clearRect(0,0,width,height);picture.imageSmoothingEnabled=false;picture.drawImage(native,0,0,width,height);
 if(config.render.crispText&&time>0){
  picture.save();picture.setTransform(width/320,0,0,height/180,0,0);picture.imageSmoothingEnabled=true;
  if(s.power<1&&!reducedMotion){const opening=Math.max(1,Math.floor(180*s.power*s.power));picture.beginPath();picture.rect(0,90-opening/2,320,opening);picture.clip();}
  drawText(picture,s,p);picture.restore();
 }
 out.clearRect(0,0,width,height);
 const hit=disturbanceAt(time,config,reducedMotion||reducedNoise);
 const gpu=display.draw(disturb(composition,hit),out,time===0?{...e,mode:0}:e,reducedMotion||reducedNoise?0:time,ratio);

}

return {
 duration:config.duration,
 draw(t,motion=false,noise=false){time=t;reducedMotion=motion;reducedNoise=noise;render();},
 destroy(){display.destroy();for(const canvas of [composition,damaged,native,waveCanvas])canvas.width=canvas.height=1;}
 };
}
