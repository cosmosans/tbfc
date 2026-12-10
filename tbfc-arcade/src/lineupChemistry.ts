import {burnerFormationRoles,positionPreferenceCost,burnerPositionPreferences} from './burnerPositions.ts'
import {isStreetShape,streetFormations} from './matchRules.ts'
import burnerRatings from './burnerChemistry.json' with {type:'json'}
import {formations,outOfPosition,type Shape} from './lineupRoles.ts'

// Slots run from the front row back to the keeper, left to right within each row.
const neighbors:Partial<Record<Shape,[number,number][]>>={
 '1-3-3':[[0,1],[1,2],[0,3],[0,4],[1,4],[2,4],[2,5],[3,4],[4,5],[3,6],[4,6],[5,6]],
 '1-3-1-2':[[0,1],[0,2],[1,2],[2,3],[2,4],[2,5],[3,4],[4,5],[3,6],[4,6],[5,6]],
 '1-2-1-3':[[0,1],[1,2],[0,3],[1,3],[2,3],[3,4],[3,5],[4,5],[4,6],[5,6]],
 '1-2-3-1':[[0,1],[0,2],[0,3],[1,2],[2,3],[1,4],[2,4],[2,5],[3,5],[4,5],[4,6],[5,6]]
}

export function pairRating(club:string,a:string,b:string,bonds:Record<string,number>={}){
 if(club==='Turf Burners FC'){
  const key=[a,b].sort().join('|')
  const override=(burnerRatings as Record<string,number>)[key]
  const base=typeof override==='number' ? override : 75
  return Math.min(100,base+(bonds[key]??0))
 }
 // A seeded roll per unordered pair keeps experiments repeatable across visits.
 let seed=2166136261
 for(const c of [club,...[a,b].sort()].join('|'))seed=Math.imul(seed^c.charCodeAt(0),16777619)
 seed=Math.imul(seed^(seed>>>16),0x85ebca6b)
 const roll=((seed^(seed>>>13))>>>0)%101
 // Keep the new LIGA 404 side near the cohesion of its four-star peers, with stable pair variation.
 return club==='Goal Diggers'?Math.max(0,Math.min(100,56+Math.round((roll-50)*.5))):club==='Crossbar Cowboys'?Math.max(0,Math.min(100,72+Math.round((roll-50)*.35))):club==='Net Six & Chill'?Math.max(0,Math.min(100,57+Math.round((roll-50)*.55))):club==='Grass Assassins'?Math.max(0,Math.min(100,60+Math.round((roll-50)*.6))):roll
}

/** Fraction deducted from every adjacent link for this player's assigned position. */
export function positionChemistryPenalty(club:string,name:string,role:string){
 if(club!=='Turf Burners FC'||!burnerPositionPreferences[name])return 0
 const cost=positionPreferenceCost(name,role)
 return cost<10?0:cost<20?.05:.10
}

export function lineupChemistry(club:string,shape:Shape,slots:(string|null)[],bonds:Record<string,number>={}){
 const count=isStreetShape(shape)?streetFormations[shape].size:7
 const pairs=isStreetShape(shape)?Array.from({length:count},(_,a)=>Array.from({length:count-a-1},(_,i)=>[a,a+i+1] as [number,number])).flat():neighbors[shape]!
 const roles=[...(club==='Turf Burners FC' ? burnerFormationRoles[shape]??formations[shape].flat() : formations[shape].flat()),'GK']
 const links=pairs.filter(([a,b])=>slots[a]&&slots[b]).map(([a,b])=>{
  const penalty=positionChemistryPenalty(club,slots[a]!,roles[a])+positionChemistryPenalty(club,slots[b]!,roles[b])
  return {a,b,rating:pairRating(club,slots[a]!,slots[b]!,bonds)*(1-penalty)}
 })
 const strong=new Set(links.filter(l=>l.rating>=70).map(l=>l.a*7+l.b))
 let trios=0
 for(const {a,b} of links){
  if(!strong.has(a*7+b))continue
  for(let c=b+1;c<count;c++)if(strong.has(a*7+c)&&strong.has(b*7+c))trios++
 }
 const average=links.length ? links.reduce((sum,l)=>sum+l.rating,0)/links.length : 0
 const misplaced=slots.slice(0,count).filter((name,i):name is string=>outOfPosition(club,name,roles[i]))
 const positionPenalty=isStreetShape(shape)?0:2*misplaced.length
 return {links,trios,misplaced,positionPenalty,score:Math.max(0,Math.min(100,Math.round(average+trios))-positionPenalty)}
}
