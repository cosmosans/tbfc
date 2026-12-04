// Ordered preference tiers transcribed from the supplied December 3 roster table.
// A tier can contain equally preferred positions (Jeremy LB/RB, Nelson CAM/CDM).
export const burnerPositionPreferences: Record<string, readonly (readonly string[])[]> = {
  Sean: [['GK']], Jeremy: [['CDM'], ['LB','RB'], ['CAM']],
  Jan: [['RB'], ['LB'], ['CDM']], Meghan: [['LW'], ['LB'], ['RW']],
  Nelson: [['ST'], ['CAM','CDM'], ['RW']], Pam: [['LW'], ['LB'], ['RW']],
  Chris: [['LB'], ['LW'], ['CDM']], Steven: [['RW'], ['CAM'], ['ST']],
  Bjorn: [['CDM'], ['LB'], ['CAM']], Stubbs: [['RW'], ['LW'], ['CAM']],
  Daniel: [['CAM'], ['ST'], ['LW']], Nadia: [['LW'], ['LB'], ['RW']],
  Spencer: [['ST'], ['CAM'], ['GK']], José: [['CAM'], ['ST'], ['GK']],
  Mandy: [['RB'], ['LW'], ['GK']],
};
// Reserved data only: no roster entry, attendance, ratings or artwork yet.
export const pendingBurnerPositions = {Felipe: {number:18, preferences:[['CAM'],['ST'],['RW']]}} as const;
export const careerKeeperOrder = ['Sean','José','Spencer','Mandy'] as const;

// Same pitch areas as the management app, in the arcade's front-to-back slot order.
export const burnerFormationRoles: Record<string, readonly string[]> = {
  '1-3-3':['LW','CAM','RW','LB','CDM','RB'],
  '1-3-1-2':['LW','RW','CAM','LB','CDM','RB'],
  '1-2-1-3':['LW','ST','RW','CM','LB','RB'],
  '1-2-3-1':['ST','LW','CM','RW','LB','RB'],
};
const aliases:Record<string,string>={LCB:'LB',RCB:'RB',LM:'LW',RM:'RW'};
export function positionPreferenceCost(name:string, role:string):number {
  role=aliases[role]??role;
  const preferences=burnerPositionPreferences[name]??[];
  let best=100;
  preferences.forEach((tier,index)=>{
    if(tier.includes(role))best=Math.min(best,index*10);
    // CM is the central midfield label shared by attacking/holding baselines.
    if(role==='CM'&&tier.some(p=>p==='CAM'||p==='CDM'))best=Math.min(best,index*10+1);
  });
  if(best<100)return best;
  if(role==='GK'||preferences[0]?.includes('GK'))return 1000;
  // Emergency outfield coverage only, after all explicitly listed preferences.
  const family=(p:string)=>['LB','RB','CB'].includes(p)?'defence':['CM','CAM','CDM'].includes(p)?'midfield':'attack';
  return preferences.some(tier=>tier.some(p=>p!=='GK'&&family(aliases[p]??p)===family(role)))?60:100;
}

// Global minimum-cost assignment avoids a greedy pick consuming another slot's only cover.
// Input order breaks ties, so seeded attendance still provides deterministic variation.
export function assignBurnerField(available:readonly string[], roles:readonly string[], eligible:ReadonlySet<string>, minimum=2, required?:string):string[] {
  const names=[...new Set(available)];
  const memo=new Map<string,{cost:number;players:string[]}|null>();
  function solve(slot:number,mask:number,qualifying:number):{cost:number;players:string[]}|null {
    if(slot===roles.length)return qualifying>=minimum&&(!required||names.some((name,i)=>name===required&&(mask&(1<<i))))?{cost:0,players:[]}:null;
    const key=`${slot}:${mask}:${qualifying}`;
    if(memo.has(key))return memo.get(key)!;
    let best:{cost:number;players:string[]}|null=null;
    names.forEach((name,i)=>{
      if(mask&(1<<i))return;
      const tail=solve(slot+1,mask|(1<<i),Math.min(minimum,qualifying+Number(eligible.has(name))));
      if(!tail)return;
      const cost=positionPreferenceCost(name,roles[slot])+tail.cost;
      if(!best||cost<best.cost)best={cost,players:[name,...tail.players]};
    });
    memo.set(key,best);return best;
  }
  return solve(0,0,0)?.players??[];
}
