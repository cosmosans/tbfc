import {readPlayerControlMode} from "./shootingMode"
import {hint as control} from './screenUI'
export const drills=[
 {name:'Passing triangle',get hint(){return readPlayerControlMode(1)==='arcade' ? `Point ${control('WASD','LS')} toward {target}. Tap ${control('J','A')} to pass to the highlighted teammate. Power is automatic.` : `Aim at {target} with ${control('WASD','LS')}. Tap ${control('J','A')} to pass, or hold for a firmer ball.`}},
 {name:'Angle finishing',get hint(){return readPlayerControlMode(1)==='arcade' ? `Move into range. Tap ${control('Space','B')} to shoot. ${control('H + Space','RB + B')} adds curve.` : `Move into range. Hold ${control('Space','B')} to build shot power. Sweep a quarter circle while charging for a Curler, then release.`}},
 {name:'Cross & volley',get hint(){return readPlayerControlMode(1)==='arcade' ? `Cross with ${control('K','X')}, then tap ${control('Space','B')} before contact to queue a finish.` : `Aim toward {target} and press ${control('K','X')} to cross. Hold ${control('Space','B')} before the ball arrives.`}},
 {name:'Chip the bins',get hint(){return readPlayerControlMode(1)==='arcade' ? `Tap ${control('K','X')} to chip toward the gold rim. Power is automatic; your Passing rating affects delivery.` : `Aim at the gold rim. Hold ${control('K','X')} for distance and release to chip. A clean drop through the center earns more.`}},
 {name:'Free practice',hint:`Pass ${control('J','A')}　Shoot ${control('Space','B')}　Cross ${control('K','X')}　Through Ball ${control('U','Y')}`}
]
export const freeDrill=4
export const aerialDrill=drills.length
drills.push({name:'Aerial duel',get hint(){return readPlayerControlMode(1)==='arcade' ? `Meet the descending goal kick at the gold ring. Tap ${control('Space','B')} before contact for a header or volley.` : `Meet the descending goal kick at the gold ring. Charge ${control('Space','B')} before contact for a header or volley.`}})
export function practicePanel(parent:HTMLElement,select:(i:number)=>void,exit:()=>void){
 const panel=document.createElement('section');panel.className='training-panel'
 panel.innerHTML=`<div><strong></strong><span aria-live="polite"></span></div><p></p><nav><button data-again>Retry ${control('R','View')}</button><button data-start>Drills ${control('Enter','Menu')}</button></nav>`
 parent.append(panel)
 let drill=0,points:number[]=[],last=''
 const hint=panel.querySelector('p')!
 function render(name:string){
  if(drill===freeDrill&&!panel.querySelector('.movement-hints')){
   const movement=document.createElement('p')
   movement.className='movement-hints'
   movement.innerHTML=`Move ${control('WASD','LS')}　Sprint ${control('Shift','RT')}`
   panel.querySelector('nav')!.prepend(movement)
  }
  panel.querySelector('strong')!.textContent=drills[drill].name
  hint.innerHTML=drills[drill].hint.replace('{target}',name)
  panel.querySelector('span')!.textContent=drill===4?'':(points.length===5?'Final':('Try '+(points.length+1)+'/5'))+' · '+points.reduce((a,b)=>a+b,0)+'/100'+(last?' · '+last:'')
 }
 panel.querySelector('[data-start]')!.addEventListener('click',exit)
 panel.querySelector('[data-again]')!.addEventListener('click',()=>select(drill))
 return {panel,render,get drill(){return drill},get count(){return points.length},
 choose(i:number){drill=i;points=[];last=''},
 award(score:number,reason:string){if(points.length>=5)return;points.push(score);last=reason+' +'+score}}
}
export function shotPoints(result:string,distance:number,angle:number,power:number,firstTime:boolean){
 const outcome=({Goal:10,Save:6,Post:5,Crossbar:5} as Record<string,number>)[result]??0
 if(!outcome)return 0
 const difficulty=Math.min(5,Math.round(distance/3+angle*2))
 const ideal=Math.min(.9,.25+distance*.047)
 const technique=Math.max(0,Math.round(5-10*Math.abs(power-ideal)))
 return Math.min(20,outcome+difficulty+technique+(firstTime?2:0))
}
