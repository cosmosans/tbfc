export const takeOnRules = {range:4, width:2.5, clearance:1.5, travel:3, window:3, retention:.4, cooldown:60};
type Point = {x:number;z:number};
type Defender = Point & {id:string};
/** Tracks a forward sprint past one nearby defender, followed by retained possession. */
export class CareerTakeOns {
 private attempt?: {id:string;origin:number;age:number;retained:number;passed:boolean};
 private last = -Infinity;
 private defenders = new Map<string,number>();
 reset() { this.attempt=undefined; }
 clear() { this.reset();this.last=-Infinity;this.defenders.clear(); }
 cooldown(clock:number){this.reset();this.last=clock;}
 update(p:Point, defenders:Defender[], sprinting:boolean, eligible:boolean, dt:number, clock:number):string|undefined {
  if(!eligible || dt<=0 || dt>.25){this.reset();return;}
  const a=this.attempt;
  if(a){
   a.age+=dt;
   const d=defenders.find(d=>d.id===a.id);
   if(!d||a.age>takeOnRules.window||Math.abs(p.z-d.z)>takeOnRules.range){this.reset();return;}
   const clear=p.x-d.x>=takeOnRules.clearance && p.x-a.origin>=takeOnRules.travel;
   if(!a.passed && clear && sprinting)a.passed=true;
   if(a.passed){
    if(!clear){this.reset();return;}
    a.retained+=dt;
    if(a.retained>=takeOnRules.retention){
     this.last=clock;this.defenders.set(a.id,clock);this.reset();return a.id;
    }
   }
   return;
  }
  if(!sprinting||clock-this.last<takeOnRules.cooldown)return;
  const d=defenders.filter(d=>d.x-p.x>=.5 && d.x-p.x<=takeOnRules.range && Math.abs(d.z-p.z)<=takeOnRules.width && clock-(this.defenders.get(d.id)??-Infinity)>=takeOnRules.cooldown)
   .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
  if(d)this.attempt={id:d.id,origin:p.x,age:0,retained:0,passed:false};
 }
}

export const tackleEscapeRules = {retention:.5, sprint:.2, travel:2, separationGain:1.5, window:3, cooldown:60};
/** A verified tackle followed by sprinting into space while continuously keeping the ball. */
export class CareerTackleEscapes {
 private attempt?: {origin:Point;defender:Defender;distance:number;age:number;sprint:number};
 private last=-Infinity;
 get pending(){return !!this.attempt;}
 reset(){this.attempt=undefined;}
 clear(){this.reset();this.last=-Infinity;}
 cooldown(clock:number){this.reset();this.last=clock;}
 begin(p:Point,defender:Defender,clock:number){
  this.reset();
  if(clock-this.last<tackleEscapeRules.cooldown)return;
  this.attempt={origin:{...p},defender:{...defender},distance:Math.hypot(p.x-defender.x,p.z-defender.z),age:0,sprint:0};
 }
 update(p:Point,defenders:Defender[],sprinting:boolean,eligible:boolean,dt:number,clock:number):string|undefined{
  if(!eligible||dt<=0||dt>.25){this.reset();return;}
  const a=this.attempt;if(!a)return;
  const d=defenders.find(d=>d.id===a.defender.id);
  a.age+=dt;if(sprinting)a.sprint+=dt;
  if(!d||a.age>tackleEscapeRules.window){this.reset();return;}
  if(a.age>=tackleEscapeRules.retention && a.sprint>=tackleEscapeRules.sprint && sprinting &&
    Math.hypot(p.x-a.origin.x,p.z-a.origin.z)>=tackleEscapeRules.travel &&
    Math.hypot(p.x-d.x,p.z-d.z)>=a.distance+tackleEscapeRules.separationGain){
    this.cooldown(clock);return d.id;
  }
 }
}
