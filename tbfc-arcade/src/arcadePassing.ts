export type DeliveryKind = 'pass' | 'cross' | 'through';
export type Point = {x:number;z:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function selectDeliveryRecipient(from:Point, mates:readonly (Point & {index:number})[], aim:Point, kind:DeliveryKind, direction:number, lastSender=-1, called=-1) {
 const magnitude=Math.hypot(aim.x,aim.z), aimed=magnitude>.22;
 if(!aimed&&kind==='pass'&&mates.some(m=>m.index===called))return called;
 let target=-1,best=-Infinity;
 for(const mate of mates){
  const dx=mate.x-from.x,dz=mate.z-from.z,d=Math.max(.01,Math.hypot(dx,dz));
  const crossRun=kind==='cross'&&!aimed&&Math.abs(from.z)>6&&direction*from.x>6?direction*mate.x*.6-Math.abs(mate.z)*.6:0;
  const score=crossRun+(aimed?(dx*aim.x+dz*aim.z)/d/magnitude*8:mate.index===lastSender&&d<9?4:0)-d*.35;
  if(score>best){best=score;target=mate.index;}
 }
 return target;
}
export type DeliveryContext={kind:DeliveryKind;from:Point;target:Point;velocity:Point;direction:number;passing:number;stamina:number;pressure:number;ballSpeed:number;resistance:number;hangTime:number;halfWidth:number;halfLength:number};
// One execution error model. Vision/technique currently share the game's Passing
// rating rather than inventing extra ratings or stacking independent penalties.
export function planArcadeDelivery(c:DeliveryContext,random= Math.random){
 const ability=clamp(c.passing/100,0,1), fatigue=1-clamp(c.stamina/100,0,1);
 const speed=clamp((10+Math.sqrt(Math.hypot(c.target.x-c.from.x,c.target.z-c.from.z))*1.7)*Math.max(.3,c.ballSpeed),7,30);
 let duration=Math.max(.18,Math.hypot(c.target.x-c.from.x,c.target.z-c.from.z)/speed);
 if(c.kind==='cross')duration=Math.max(.6,duration*1.3)*c.hangTime;
 const lead=clamp(duration*(.6+.35*ability)+(c.kind==='through'?.65:0),0,2);
 const moving=Math.hypot(c.velocity.x,c.velocity.z)>.2;
 const intended={x:clamp(c.target.x+c.velocity.x*lead+(c.kind==='through'&&!moving?c.direction*2.5:0),-c.halfLength+.5,c.halfLength-.5),z:clamp(c.target.z+c.velocity.z*lead,-c.halfWidth+.5,c.halfWidth-.5)};
 const dx=intended.x-c.from.x,dz=intended.z-c.from.z,d=Math.max(.01,Math.hypot(dx,dz));
 const error=(.08+d*.045)*(1-ability*.9+fatigue*.35+clamp(c.pressure,0,1)*.5)*(c.kind==='cross'?1.25:1);
 const along=(random()*2-1)*error, across=(random()*2-1)*error;
 const target={x:intended.x+(dx*along-dz*across)/d,z:intended.z+(dz*along+dx*across)/d};
 const distance=Math.hypot(target.x-c.from.x,target.z-c.from.z);
 const deceleration=Math.max(.2,4*c.resistance);
 const arrivalSpeed=c.kind==='through'?2.5:4;
 const launchSpeed=Math.sqrt(arrivalSpeed**2+2*deceleration*distance);
 if(c.kind==='through')duration=(launchSpeed-arrivalSpeed)/deceleration;
 else duration=Math.max(c.kind==='cross'?.6:.18,distance/speed)*(c.kind==='cross'?1.3*c.hangTime:1);
 const lift=c.kind==='cross'?clamp(1.2+distance*.065,1.5,4.5):0;
 return {target,intended,duration,lift,launchSpeed,deceleration,power:clamp((c.kind==='through'?launchSpeed:speed)/30,0,1)};
}

// Keep a press consumed until its matching release, including across mode changes.
export class DeliveryButtonLatch {
 private held=new Set<string>();
 down(source:string){if(this.held.has(source))return false;this.held.add(source);return true;}
 up(source:string){this.held.delete(source);}
}
