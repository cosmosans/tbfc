import {syncCareerChallenges} from './achievements/career.ts'
import { initializeSquadDevelopment } from './squadDevelopment.ts'
import { protectCaptainAvailability } from './captainCareer.ts'
import { divisionSaveReviver } from "./difficulty.ts"
import {varyMessages} from './careerPhrases.ts'
import {scheduleKickoffs,matchConditions,careerConditions,restoreOtherLeagues,trimWeeklyChat,type Career} from './careerSeason.ts'
import {startingClubDivisions} from './careerLeague.ts'
const prefix='tbfc.arcade.career.v1.'
function syncChallenges(c:Career){
 if(typeof localStorage.setItem!=='function')return
 const result=syncCareerChallenges(localStorage,c)
 if(typeof window!=='undefined'&&(result.unlocked.length||result.error))
  window.dispatchEvent(new CustomEvent('tbfc:career-challenges',{detail:result}))
}
export function loadSlot(slot:number, sync=true):Career|null{
 const raw=localStorage.getItem(prefix+slot)
 if(!raw)return null
 const value=JSON.parse(raw.replaceAll('Peachy Puffs','Trash Pandas FC'),divisionSaveReviver) as Career
 if(value.version!==1||!Array.isArray(value.schedule)||!value.week||!value.id)throw Error('Unreadable career save')
 delete (value as Career & {simulate?:boolean}).simulate
 value.clubDivisions={...startingClubDivisions,...value.clubDivisions} as Career['clubDivisions']
 // D4 was removed. Keep the season playable and preserve its results in TERMINUS PREMIER.
 if((value.division as string)==='d4')value.division='terminusPremier'
 for(const [name,tier] of Object.entries(value.clubDivisions??{}))if((tier as string)==='d4')value.clubDivisions![name]='terminusPremier'
 for(const season of value.history)if((season.division as string)==='d4')season.division='terminusPremier'
 if(!value.week.conditions){
  value.week.conditions=matchConditions(value.seed)
  const updateLine=(line:string)=>line.replaceAll('Saturday','Thursday').replace('this weekend','Thursday night').replace('My weekend','My Thursday night')
  for(const event of value.week.events)event.message=updateLine(event.message)
  for(const message of value.chat)message.text=updateLine(message.text)
 }
 // Upgrade upcoming weather without changing an already played match.
 if(!value.seasonConditions){
  const conditions=careerConditions(value)
  if(!value.reports[value.round])value.week.conditions=conditions
 }
 if(value.careerType==='player'){
  const events=value.week.events.filter(event=>event.name===value.player)
  if(!events.length)value.week.events.push({name:value.player,day:0,answer:'Yes',message:''})
  else for(const event of events)if(event.answer!=='Yes'){event.answer='Yes';event.message=''}
 }
 if(!value.chatClearedForMatch)varyMessages(value.week.events,value.seed,true)
 initializeSquadDevelopment(value)
 // Retire partial notches; keep completed notches and all earned attribute ratings.
 for(const state of [value.development,...Object.values(value.captain?.development??{}).map(p=>p.development)])
  if(state)for(const key of Object.keys(state.progress) as (keyof typeof state.progress)[])state.progress[key]=Math.floor(state.progress[key])
 protectCaptainAvailability(value)
 scheduleKickoffs(value)
 restoreOtherLeagues(value)
 trimWeeklyChat(value)
 // Compact only feed fields in the stored record; preserve its revision and all gameplay data.
 const stored=JSON.parse(raw,divisionSaveReviver) as Career
 if(trimWeeklyChat(stored)&&typeof localStorage.setItem==='function'){
  const compact=JSON.stringify(stored)
  if(compact.length<raw.length)localStorage.setItem(prefix+slot,compact)
 }
 if(sync)syncChallenges(value)
 return value
}
export function saveSlot(slot:number,c:Career){
 const current=loadSlot(slot,false)
 if((!current&&c.revision!==0)||(current&&(current.id!==c.id||current.revision!==c.revision)))throw Error('This save changed in another tab. Reopen Career Mode.')
 trimWeeklyChat(c)
 localStorage.setItem(prefix+slot,JSON.stringify({...c,revision:c.revision+1}))
 c.revision++
 syncChallenges(c)
}

export function deleteSlot(slot:number,c:Career){
 const current=loadSlot(slot,false)
 if(current?.id!==c.id||current.revision!==c.revision)throw Error('This save changed. Reopen Career Mode.')
 localStorage.removeItem(prefix+slot)
}
