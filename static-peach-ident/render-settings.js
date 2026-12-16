(() => {
const base={resolution:360,precision:5,dithering:0,trackingLine:0,trackingPeriod:6,scanlines:0,scanSpacing:3,scanWidth:.4,glow:0,curvature:0,vignette:0,mask:0,grain:0,bleed:0,softness:0,distortion:0,grid:0,palette:0,warmth:0};
const modes=[
 {id:'clean',name:'Clean',description:'Sharp lettering and unfiltered studio colors.',defaults:{...base}},
 {id:'arcade-crt',name:'Arcade CRT',description:'Warm phosphor, subtle curved glass, and fine RGB texture.',defaults:{...base,scanlines:.22,glow:.2,curvature:.055,vignette:.16,mask:.3,warmth:.35}},
 {id:'scanlines',name:'Scanlines',description:'Crisp typography beneath fine horizontal scanlines. The starting point.',defaults:{...base,scanlines:.22}},
 {id:'console-16bit',name:'16-bit Console',description:'Reduced color depth and ordered dithering, with adjustable pixel resolution.',defaults:{...base,resolution:180,precision:5,dithering:1}},
 {id:'vhs',name:'VHS',description:'Tape grain, color bleed, softness, and gentle signal drift.',defaults:{...base,grain:.035,bleed:.5,softness:.3,distortion:.15,vignette:.1,warmth:.2}},
 {id:'pocket-retro',name:'Pocket Retro',description:'Four-tone handheld palettes and a fine LCD grid.',defaults:{...base,resolution:180,dithering:1,grid:.12}}
];
// Label, lower bound, upper bound, step, display unit.
const controls={
 resolution:['Pixel resolution',180,720,90,'p'],precision:['Color depth',2,8,1,' bits / RGB'],
 dithering:['Ordered dithering',0,1,.01,'percent'],scanlines:['Scanline strength',0,.6,.01,'percent'],
 scanSpacing:['Scanline spacing',2,8,.25,' px'],scanWidth:['Scanline thickness',.1,.8,.01,'percent'],
 glow:['Phosphor glow',0,.6,.01,'percent'],curvature:['Curved glass',0,.12,.001,'percent'],
 vignette:['Edge shading',0,.5,.01,'percent'],mask:['RGB phosphor mask',0,1,.01,'percent'],
 warmth:['Display warmth',0,1,.01,'percent'],softness:['Image softness',0,1,.01,'percent'],
 bleed:['Color bleed',0,1,.01,'percent'],grain:['Tape grain',0,.1,.001,'percent'],
 distortion:['Signal drift',0,1,.01,'percent'],trackingLine:['Tracking line strength',0,1,.01,'percent'],
 trackingPeriod:['Tracking cycle',1,30,.5,' s'],grid:['LCD pixel grid',0,.4,.01,'percent'],palette:['Pocket palette',0,2,1,'palette']
};
function defaults(){return {mode:'scanlines',intensity:.7,crispText:true,overrides:{}};}
function normalize(value){
 const result=defaults();if(!value||typeof value!=='object')return result;
 if(modes.some(m=>m.id===value.mode))result.mode=value.mode;
 if(Number.isFinite(value.intensity))result.intensity=Math.min(1,Math.max(0,value.intensity));
 if(typeof value.crispText==='boolean')result.crispText=value.crispText;
 for(const mode of modes){const input=value.overrides?.[mode.id];if(!input||typeof input!=='object')continue;const saved={};for(const [key,[,min,max,step]]of Object.entries(controls)){const v=input[key];if(Number.isFinite(v))saved[key]=Number((min+Math.round((Math.max(min,Math.min(max,v))-min)/step)*step).toFixed(4));}result.overrides[mode.id]=saved;}
 return result;
}
function effective(value,{enabled=true,noise=false,motion=false}={}){
 const p=normalize(value),mode=modes.find(m=>m.id===p.mode),e={...mode.defaults,...p.overrides[p.mode]};
 e.mode=modes.indexOf(mode);e.crispText=p.crispText;e.strength=p.intensity/.7;
 for(const key of ['trackingLine','scanlines','glow','curvature','vignette','mask','grain','bleed','softness','distortion','grid','warmth'])e[key]*=e.strength;
 if(motion)e.distortion=e.trackingLine=0;
 if(noise){e.grain=e.trackingLine=e.mask=e.scanlines=e.grid=0;}
 if(!enabled||p.mode==='clean'){Object.assign(e,base,{mode:0,crispText:p.crispText,strength:0});}
 return e;
}
globalThis.StaticPeachRender={modes,controls,defaults,normalize,effective};
})();
