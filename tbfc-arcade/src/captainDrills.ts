import type { Attribute } from './careerDevelopment.ts';
export type DrillId='finishing'|'passing'|'defending'|'dribbling'|'sprint'|'shuttle'|'combination'|'scrimmage';
export const drillCatalog:Record<DrillId,{name:string;attribute:Attribute;attempts:number;seconds:number;instruction:string}>={
 finishing:{name:'Finishing Clinic',attribute:'Finishing',attempts:8,seconds:10,instruction:'Pass to your teammate, take control on reception, and shoot. Eight chances from different angles.'},
 passing:{name:'Passing Gates',attribute:'Passing',attempts:10,seconds:8,instruction:'Pass through the orange gate, then return the ball through it. Control switches with the ball. Complete ten exchanges.'},
 defending:{name:'Defensive Duels',attribute:'Tackling',attempts:6,seconds:12,instruction:'Control the trainee. Win possession from the attacking partner or keep them away from the orange target until time runs out.'},
 dribbling:{name:'Dribbling Circuit',attribute:'Dribbling',attempts:3,seconds:22,instruction:'Control the trainee and carry the ball through each orange gate in order. Three runs; keep possession.'},
 sprint:{name:'Sprint Challenge',attribute:'Pace',attempts:3,seconds:12,instruction:'Wait for GO, then sprint through the finish gate. Three races, measured against your own pace.'},
 shuttle:{name:'Shuttle Challenge',attribute:'Stamina',attempts:3,seconds:18,instruction:'Sprint to the far gate, jog back to recover, then sprint out again. Take turns with each trainee.'},
 combination:{name:'Combination Play',attribute:'Passing',attempts:6,seconds:12,instruction:'Work around the triangle with every participant, then return the ball to the captain. Control follows each pass.'},
 scrimmage:{name:'Small-Sided Scrimmage',attribute:'Passing',attempts:1,seconds:90,instruction:'Ninety seconds of small-sided soccer. Switch players and play as the team. Each player develops from their own actions.'},
};
export const drillId=(o:{drill:string;attribute:Attribute;drillId?:DrillId}):DrillId=>o.drillId??(Object.entries(drillCatalog).find(([,d])=>d.name===o.drill)?.[0] as DrillId)??'finishing';
export type Point={x:number;z:number};
export type DrillFrame={actors:{name:string;x:number;z:number;sprinting:boolean;moving?:boolean}[];owner?:string;active:string;ball:Point};
export type DrillLayout={home:{name:string;point:Point}[];away:{name:string;point:Point}[];owner:string;active:string;gates:Point[]};
export function drillLayout(id:DrillId,captain:string,names:string[],attempt:number,fieldX:number):DrillLayout {
 const trainee=names[(attempt-1)%names.length],lane=[0,-5,5,-3,3,0,-4,4][(attempt-1)%8];
 const home=[{name:captain,point:{x:-8,z:0}},...names.map((name,i)=>({name,point:{x:3+i*3,z:i%2?5:-5}}))];
 const layout:DrillLayout={home,away:[],owner:captain,active:captain,gates:[]};
 if(id==='finishing'){home[0].point={x:fieldX-15,z:lane};home[1].point={x:fieldX-8,z:-lane*.4};}
 if(id==='passing'){home[0].point={x:-7,z:lane};home[1].point={x:7,z:lane};layout.gates=[{x:0,z:lane}];}
 if(id==='combination'){home.forEach((p,i)=>p.point={x:Math.cos(i/home.length*Math.PI*2)*7,z:Math.sin(i/home.length*Math.PI*2)*7});layout.gates=home.map(p=>p.point);}
 if(['dribbling','sprint','shuttle'].includes(id)){
  layout.owner=layout.active=trainee;home.find(p=>p.name===trainee)!.point={x:-12,z:0};
  layout.gates=id==='dribbling'?[{x:-6,z:-4},{x:0,z:4},{x:6,z:-4},{x:12,z:0}]:id==='shuttle'?[{x:10,z:0},{x:-12,z:0},{x:10,z:0}]:[{x:12,z:0}];
 }
 if(id==='defending'){
  layout.home=home.filter(p=>p.name!==captain);layout.home[0].point={x:3,z:0};
  layout.away=[{name:captain,point:{x:10,z:0}}];layout.owner=captain;layout.active=trainee;layout.gates=[{x:-4,z:0}];
 }
 if(id==='scrimmage'){
  const all=[captain,...names];const n=Math.ceil(all.length/2);
  layout.home=all.slice(0,n).map((name,i)=>({name,point:{x:-7,z:(i-1)*5}}));
  layout.away=all.slice(n).map((name,i)=>({name,point:{x:7,z:(i-1)*5}}));
 }
 return layout;
}
export function crossesGate(a:Point,b:Point,g:Point,radius=2.4){
 if((a.x-g.x)*(b.x-g.x)>=0)return false;
 const t=(g.x-a.x)/(b.x-a.x);return Math.abs(a.z+t*(b.z-a.z)-g.z)<=radius;
}
/** Only evaluates actual movement and ball events. No rewards or save mutations. */
export class DrillAttempt {
 gate=0;elapsed=0;sprint=0;recovery=0;visited=new Set<string>();passed=new Set<string>();
 readonly id:DrillId;readonly layout:DrillLayout;readonly trainee:string;readonly pace:number;
 constructor(id:DrillId,layout:DrillLayout,trainee:string,pace=70){this.id=id;this.layout=layout;this.trainee=trainee;this.pace=pace;}
 pass(sender:string,receiver:string,frame:DrillFrame){
  const a=frame.actors.find(p=>p.name===sender),b=frame.actors.find(p=>p.name===receiver);
  if(!a||!b||!this.layout.home.some(p=>p.name===sender)||!this.layout.home.some(p=>p.name===receiver))return false;
  if(this.id==='passing'){
   if(!crossesGate(a,b,this.layout.gates[0])||this.passed.has(sender))return false;
   this.passed.add(sender);return this.passed.size===2;
  }
  if(this.id==='combination'){
   if(Math.hypot(a.x-b.x,a.z-b.z)<4)return false;
   this.visited.add(sender);this.visited.add(receiver);
   return this.visited.size===this.layout.home.length&&receiver===this.layout.home[0].name;
  }
  return false;
 }
 tick(dt:number,f:DrillFrame):'success'|'failure'|undefined {
  this.elapsed+=dt;
  const p=f.actors.find(p=>p.name===this.trainee);if(!p)return;
  if(this.id==='defending'){
   if(f.owner===this.trainee&&this.elapsed>.5)return 'success';
   const g=this.layout.gates[0];if(f.owner===this.layout.owner&&f.ball.x<g.x+1)return 'failure';
   if(this.elapsed>=drillCatalog.defending.seconds)return 'success';
  }
  if(!['dribbling','sprint','shuttle'].includes(this.id))return;
  if(f.active!==this.trainee)return;
  if(p.sprinting)this.sprint+=dt;
  if(this.id==='shuttle'&&this.gate===1&&!p.sprinting)this.recovery+=dt;
  const g=this.layout.gates[this.gate];if(!g)return;
  if(Math.hypot(p.x-g.x,p.z-g.z)>2.1)return;
  if(this.id==='dribbling'&&f.owner!==this.trainee)return;
  if(this.id==='sprint'&&this.sprint<1)return;
  if(this.id==='sprint'&&this.elapsed>24/(4+this.pace/100*3)*1.5+2)return 'failure';
  if(this.id==='shuttle'&&(this.gate===1?this.recovery<1:this.sprint<1))return;
  this.gate++;
  if(this.gate===this.layout.gates.length)return 'success';
 }
}
