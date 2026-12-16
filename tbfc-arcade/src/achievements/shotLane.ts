type Point = {x:number;z:number};
/** A forgiving, goal-width corridor, padded 1.5 units on either side. */
export function defenderBetweenShooterAndGoal(origin:Point, goal:Point, halfWidth:number, defenders:readonly Point[]):boolean {
  const dx=goal.x-origin.x,dz=goal.z-origin.z,length=Math.hypot(dx,dz);
  if(!Number.isFinite(length) || length<=0.25)return false;
  return defenders.some(p=>{
    const x=p.x-origin.x,z=p.z-origin.z;
    const along=(x*dx+z*dz)/length,across=Math.abs(x*dz-z*dx)/length;
    return along>0.25 && along<length && across<=halfWidth+1.5;
  });
}
