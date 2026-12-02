type Position={x:number;z:number};
// Direction points from the defending goal into the pitch. The same boundary
// applies at either end and after halftime; only opponents are excluded.
export function outsideKeeperBox(point:Position,direction:number,fieldX:number,depth=5.4,width=4.6,margin=.65):Position|null {
 const forward=direction*point.x,edge=-fieldX+depth+margin;
 if(forward>=edge||Math.abs(point.z)>=width+margin)return null;
 const front=edge-forward,side=width+margin-Math.abs(point.z);
 return front<=side?{x:direction*edge,z:point.z}:{x:point.x,z:(point.z<0?-1:1)*(width+margin)};
}
export function keeperMustRelease(age:number,ready:boolean){return age>=.85&&(ready||age>=2);}
export function keeperDeliveryLoft(distance:number,goalKick:boolean,pressured:boolean){return goalKick||pressured||distance>16?3.8:1.1;}
