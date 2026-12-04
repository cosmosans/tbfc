import {bios} from './lineupRoles.ts'
const authored:Record<string,{archetype:string;text:string;tags:string[]}>= {
 'tbfc:27':{archetype:'All-Rounder',text:'Composed on the ball and relentless in a challenge, José combines creative passing with the versatility to contribute across the pitch.',tags:['Versatile','Creative','Competitive']},
 'tbfc:6':{archetype:'Engine',text:'Meghan brings energy and persistence, finding dangerous positions and keeping the attack moving.',tags:['Energetic','Persistent','Attacking']},
 'tbfc:9':{archetype:'Overlapping Fullback',text:'An adventurous defender who occasionally remembers defending, Chris offers an outlet up the flank and a willingness to support the team.',tags:['Adventurous','Versatile','Team-minded']},
 'tbfc:3':{archetype:'Engine Room',text:'A dependable midfield presence, Jeremy works tirelessly to bring a little order to the chaos.',tags:['Dependable','Hard-working','Composed']},
 'tbfc:10':{archetype:'Live Wire',text:'Quick and direct, Steven looks for space, a defender to beat and a route to goal.',tags:['Quick','Direct','Dangerous']},
 'tbfc:15':{archetype:'Craftsman',text:'Daniel Lee brings technical quality, creative ideas and intelligent attacking play.',tags:['Technical','Creative','Inventive']},
}
export function careerBiography(name:string){
 const number=bios[name]?.[0];
 const role=bios[name]?.[1]??'Midfielder';
 const id=`tbfc:${number}`;
 return {id,draft:!authored[id],...(authored[id]??{
 archetype:role==='Defender'?'Defensive Presence':role==='Forward'?'Attacking Option':'Team Player',
 text:role==='Defender'?`${name} offers a defensive option, looking to win possession and find the next pass.`:role==='Forward'?`${name} offers an attacking option, looking for space and chances around goal.`:`${name} offers a link between defence and attack.`,
 tags:role==='Defender'?['Defensive','Supportive']:role==='Forward'?['Attacking','Direct']:['Versatile','Supportive']})};
}
