/** Shared, presentation-only atmospheres. Scores always come from persisted Vibe events. */
type Preset = { density: number; colors: string[]; interval: [number, number]; velocity: [number, number]; direction: number; opacity: number; lifetime: [number, number]; stars: number; glow: number; rays: boolean; twinkle: boolean };
export const vibeAtmospheres: Preset[] = [
  { density: 48, colors: ['#797980','#a6a2ae','#525257'], interval: [.16,.46], velocity: [9,19], direction: 1, opacity: .3, lifetime: [5,9], stars: 0, glow: 0, rays: false, twinkle: false },
  { density: 42, colors: ['#b36b42','#cc743e','#e6612e'], interval: [.23,.5], velocity: [8,17], direction: -1, opacity: .32, lifetime: [4,8], stars: 0, glow: .045, rays: false, twinkle: false },
  { density: 27, colors: ['#e5a638','#f5ce62','#d99139'], interval: [.04,.26], velocity: [28,65], direction: -1, opacity: .75, lifetime: [.3,.85], stars: 0, glow: 0, rays: false, twinkle: false },
  { density: 28, colors: ['#e5a638','#ffe4a8','#fff1d3'], interval: [.15,.4], velocity: [12,25], direction: -1, opacity: .7, lifetime: [4,7], stars: .4, glow: .13, rays: false, twinkle: true },
  { density: 72, colors: ['#e6612e','#ff8b51','#ffe4a8','#fff1d3'], interval: [.03,.1], velocity: [25,60], direction: -1, opacity: 1, lifetime: [3.5,7], stars: .42, glow: .25, rays: true, twinkle: true },
];
export const atmosphereTier = (score: number) => Math.floor((Math.max(1,Math.min(15,Number.isFinite(score) ? score : 1))-1)/3);
type Particle = { x:number; y:number; size:number; life:number; born:number; vx:number; vy:number; phase:number; star:boolean; color:string };
type Field = { tier:number; born:number; retired?:number; next:number; particles:Particle[]; burst:Particle[] };
const random = (min:number,max:number) => min+Math.random()*(max-min);
export function mountVibeFanfare(host: HTMLElement, options: { reduced?: boolean; reducedFlashing?: boolean; rays?: boolean } = {}) {
  const canvas=document.createElement('canvas');
  canvas.className='vibe-fanfare'; canvas.width=canvas.height=1024; canvas.setAttribute('aria-hidden','true'); host.prepend(canvas);
  const ctx=canvas.getContext('2d')!;
  const quiet=!!(options.reduced||options.reducedFlashing);
  let fields:Field[]=[], current=-1, frame=0, disposed=false;
  function particle(p:Preset,now:number):Particle {
    return {x:random(-420,420),y:random(-340,340),size:random(3,7),life:random(...p.lifetime),born:now,vx:random(-9,9),vy:random(...p.velocity)*p.direction,phase:random(0,Math.PI*2),star:Math.random()<p.stars,color:p.colors[Math.floor(Math.random()*p.colors.length)]};
  }
  function pixel(p:Particle,x:number,y:number,alpha:number) {
    ctx.globalAlpha=Math.max(0,alpha);ctx.fillStyle=p.color;
    const s=Math.round(p.size),px=Math.round(x),py=Math.round(y);
    if(p.star){ctx.fillRect(px-s*2,py-Math.floor(s/2),s*4,s);ctx.fillRect(px-Math.floor(s/2),py-s*2,s,s*4);}
    else ctx.fillRect(px,py,s,s);
  }
  function draw(nowMs:number) {
    frame=0;if(disposed)return;
    const now=nowMs/1000;
    ctx.clearRect(0,0,1024,1024);ctx.save();ctx.translate(512,512);
    fields=fields.filter(f=>f.retired===undefined||now-f.retired<1);
    for(const f of fields){
      const p={...vibeAtmospheres[f.tier], ...(options.rays ? {rays:true} : {})},t=now-f.born;
      const weight=quiet?1:Math.min(1,t/.7)*(f.retired===undefined?1:Math.max(0,1-(now-f.retired)));
      ctx.globalAlpha=weight;
      if(p.glow){
        const glow=ctx.createRadialGradient(0,0,15,0,0,440);
        glow.addColorStop(0,`rgba(230,97,46,${p.glow})`);glow.addColorStop(1,'rgba(230,97,46,0)');
        ctx.fillStyle=glow;ctx.fillRect(-512,-512,1024,1024);
      }
      if(p.rays){
        ctx.save();ctx.rotate(quiet?0:now*Math.PI*2/36);
        for(let i=0;i<16;i++){
          const a=i*Math.PI*2/16,ray=ctx.createRadialGradient(0,0,0,0,0,510),rgb=i%2?'255,101,37':'255,139,81';
          ray.addColorStop(0,`rgba(${rgb},.15)`);ray.addColorStop(.4,`rgba(${rgb},1)`);ray.addColorStop(.86,`rgba(${rgb},.6)`);ray.addColorStop(1,`rgba(${rgb},0)`);
          ctx.fillStyle=ray;ctx.globalAlpha=weight*(quiet?.1:.52);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a-.075)*510,Math.sin(a-.075)*510);ctx.lineTo(Math.cos(a+.075)*510,Math.sin(a+.075)*510);ctx.closePath();ctx.fill();
        }ctx.restore();
      }
      if(quiet)continue;
      if(p.rays&&t<.8){const progress=t/.8;ctx.globalAlpha=weight*(1-progress)*.8;ctx.strokeStyle='#e6612e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,25+470*(1-Math.pow(1-progress,3)),0,Math.PI*2);ctx.stroke();}
      for(const b of f.burst){const age=t/b.life;if(age<1){const ease=1-Math.pow(1-age,3);pixel(b,b.vx*ease,b.vy*ease,weight*Math.pow(1-age,1.4));}}
      f.particles=f.particles.filter(s=>now-s.born<s.life);
      if(f.retired===undefined&&now>=f.next){
        if(f.particles.length<p.density)f.particles.push(particle(p,now));
        f.next=now+random(...p.interval);
      }
      for(const s of f.particles){
        const age=now-s.born,progress=age/s.life;
        const envelope=Math.sin(progress*Math.PI),twinkle=p.twinkle?.3+.7*Math.pow((Math.sin(age*(2+s.phase/2)+s.phase)+1)/2,2):1;
        pixel(s,s.x+s.vx*age+Math.sin(age+s.phase)*5,s.y+s.vy*age,weight*p.opacity*envelope*twinkle);
      }
    }
    ctx.restore();if(!quiet)frame=requestAnimationFrame(draw);
  }
  return {
    update(score:number){
      if(disposed)return;const next=atmosphereTier(score);if(next===current)return;
      const now=performance.now()/1000;
      for(const f of fields)if(f.retired===undefined)f.retired=now;
      current=next;canvas.dataset.tier=['taking-break','disengaging','frustrated','settled','thriving'][next];
      const p={...vibeAtmospheres[next], ...(options.rays ? {rays:true} : {})},f:Field={tier:next,born:now,next:now,particles:[],burst:[]};
      if(!quiet){
        // Sparks start sparsely and ignite at irregular intervals; other fields enter at mixed ages.
        f.particles=Array.from({length:next===2?6:p.density},()=>{const s=particle(p,now);s.born-=random(0,s.life);return s;});
        if(p.rays)f.burst=Array.from({length:36},()=>{const b=particle(p,now),a=random(0,Math.PI*2),d=random(220,490);return {...b,star:false,life:random(1,1.5),vx:Math.cos(a)*d,vy:Math.sin(a)*d};});
      }
      if(quiet)fields=[];fields.push(f);
      cancelAnimationFrame(frame);draw(now*1000);
    },
    dispose(){disposed=true;cancelAnimationFrame(frame);fields=[];canvas.remove();},
  };
}
