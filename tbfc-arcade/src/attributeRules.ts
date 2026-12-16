// Shared ability curves. Temporary match modifiers are applied by callers afterwards.
const bound=(n:number)=>Math.max(0,Math.min(99,n))
export const attributeRules={reference:80,tackleBase:.78,tackleSlope:.006,tackleMin:.25,tackleMax:.96}
export function abilityFactor(rating:number){return .75+bound(rating)/320}
export function sprintBonus(rating:number){return 1+bound(rating)/80}
export function perfectPassWindow(rating:number){return 1100+bound(rating)*5}
export function tackleProbability(tackling:number,dribbling:number){
 return Math.max(attributeRules.tackleMin,Math.min(attributeRules.tackleMax,attributeRules.tackleBase+(bound(tackling)-bound(dribbling))*attributeRules.tackleSlope))
}
