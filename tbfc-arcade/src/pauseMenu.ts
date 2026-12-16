import {menuCursor} from './menuCursor'
import './pauseMenu.css'
import {pauseSettings} from './pauseSettings'
import type {MenuMusic} from './menuMusic'
import {cameraButton, type CameraControl} from './matchCamera'
import {renderMarkup} from './templates/renderMarkup'
import pauseScoreTemplate from './templates/street/pause-score.html?raw'
import pauseTemplate from './templates/street/pause.html?raw'
import {settingsOptions} from './matchSettings'
import type {WeatherPlayground} from './weatherPlayground'
import type {Club} from './opponentSquads'
import {menuDirection,menuPad} from './menuPad'
import {hint,reveal} from './screenUI'

type Choice='resume'|'squad'|'sides'|'simulate'|'watch'|'quit'|'sub-on'
export function pauseMenu(home:Club,away:Club,goals:number[],period:number,seconds:number,canSub:boolean,canSim:boolean,canQuit:boolean,practice=false,playground?:WeatherPlayground,formatLabel?:string,clockLabel?:string,rulesSummary?:string[],canSides=false,camera?:CameraControl,canRequestSub=false,canRequestOn=false,music?:MenuMusic,watchingCareer=false):Promise<Choice>{
 const dialog=document.createElement('dialog')
 dialog.className='career-whistle pause-menu';dialog.setAttribute('aria-label',practice?'Practice Paused':'Match Paused')
 const clock=clockLabel??Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0')
 const team=(c:Club)=>`<div><img src="${c.crest}" alt=""><b>${c.name}</b></div>`
 dialog.innerHTML='<div class="pause-panel">'+renderMarkup(pauseTemplate, {
  modeLabel: practice?'Practice':'Match',
  score: practice?'':renderMarkup(pauseScoreTemplate, {
  homeTeam: team(home),
  clock: clock,
  score: goals.join(' – '),
  formatLabel: formatLabel??((period===1?'First':'Second')+' Half'),
  awayTeam: team(away)
})
})+'</div>'
 dialog.querySelector('.pause-panel')!.insertAdjacentHTML('afterend','<div class="menu-legend controller-legend"></div>')
 document.body.append(dialog);dialog.showModal()
 const cursor=menuCursor(dialog)
 const section=dialog.querySelector('section')!
 const legend=dialog.querySelector<HTMLElement>('.controller-legend')!
 const legendScale=Number(getComputedStyle(legend).zoom)||1
 const fitLegend=()=>{
  legend.style.zoom=String(Math.min(legendScale,dialog.clientWidth/Math.max(1,legend.scrollWidth)))
  dialog.style.setProperty('--pause-footer-height',Math.ceil(legend.getBoundingClientRect().height+12)+'px')
 }
 const layoutObserver=new ResizeObserver(fitLegend)
 layoutObserver.observe(dialog)
 void document.fonts.ready.then(()=>{if(dialog.isConnected)fitLegend()})
 return new Promise(resolve=>{
  let confirming=false,requesting=false,quitting=false,frame=0,settingsOpen=false
  const done=(choice:Choice)=>{cancelAnimationFrame(frame);layoutObserver.disconnect();cursor.destroy();dialog.close();dialog.remove();resolve(choice)}
  const button=(choice:string,text:string)=>`<button data-choice="${choice}">${text}</button>`
  function draw(){
   section.innerHTML=quitting?
    `<h3>Quit ${practice?'Practice':'Match'}?</h3><p>Are you sure you want to quit ${practice?'practice':'this match'}?</p><div class="pause-confirm-actions">${button('back','Cancel')}${button('confirm-quit','Confirm')}</div>`:
    confirming?
    '<h3>Simulate Rest of Match?</h3><p>The AI will finish both teams’ remaining time. Your score and match events will count, and the final result will be saved before returning to Central.</p>'+button('simulate','Simulate Rest of Match'):
    requesting?'<h3>Watch From Sideline</h3><p>Your career player will stay on the bench, with an available teammate taking their place if they are on the field. Watch From Sideline switches you straight into Spectator while the AI plays on, or you can simulate the remaining time. While watching, Pause → Y cycles cameras, including Spectator (LS walk, RS look).</p>'+button('watch','Watch From Sideline')+button('ask','Simulate Rest of Match'):
    (canSides?button('sides','Side Select'):'')+(canSub?button('squad','Manage Subs'):'')+(canRequestSub?button('request-sub',canRequestOn?'Watch From Sideline':'Leave the Field'):'')+(watchingCareer&&canRequestOn?button('sub-on','Return to the Field'):'')
   if(!confirming&&!requesting&&!quitting){
    if(music)section.insertAdjacentHTML('beforeend',button('settings','Settings'))
    if(canSim)section.insertAdjacentHTML('beforeend',button('ask','Simulate Rest of Match'))
    if(canQuit)section.insertAdjacentHTML('beforeend',button('quit',practice?'Quit Practice':'Quit Match'))
   }
   if(playground && !confirming && !requesting && !quitting){
    const panel=document.createElement('fieldset')
    panel.className='weather-tuning'
    panel.innerHTML='<legend>Weather Playground</legend>'
    const cycle=document.createElement('button')
    cycle.type='button'
    const labelWeather=()=>{cycle.textContent='Weather · '+playground.settings.weather}
    labelWeather()
    cycle.onclick=()=>{
     const options=settingsOptions.weather
     playground.settings.weather=options[(options.indexOf(playground.settings.weather)+1)%options.length]
     playground.refresh();labelWeather()
    }
    panel.append(cycle)
    const controls=[
     ['wetSlowdown','Wet grass slowdown',0,60],
     ['puddleDrag','Speed lost per second in a puddle',0,90],
     ['puddleSize','Puddle size',50,180],
    ] as const
    for(const [key,title,min,max] of controls){
     const label=document.createElement('label')
     const output=document.createElement('output')
     const input=document.createElement('input')
     input.type='range';input.min=String(min);input.max=String(max);input.step='5'
     input.value=String(playground.tuning[key])
     output.value=input.value+'%'
     input.setAttribute('aria-label',title)
     input.oninput=()=>{
      playground.tuning[key]=Number(input.value)
      output.value=input.value+'%'
      playground.refresh()
     }
     label.append(title,output,input);panel.append(label)
    }
    section.prepend(panel)
   }
   if(rulesSummary && !confirming && !requesting && !quitting){
    const rules=document.createElement('section');rules.className='house-pause-summary';
    const title=document.createElement('h3');title.textContent='HOUSE RULES';rules.append(title);
    const text=document.createElement('p');text.className='house-rules-text';text.textContent=rulesSummary.slice(1).join(' • ');rules.append(text);section.prepend(rules);
   }
   const inConfirmation=confirming||requesting||quitting
   legend.innerHTML=`<button data-choice="back">${hint('Esc','B')} ${inConfirmation?'Cancel':'Back'}</button><span>${hint('Arrows','LS')} Cursor</span><span>${hint('Enter','A')} Select</span>${inConfirmation?'':`<button data-choice="resume">${hint('Esc','Menu')} Resume</button>`}`
   dialog.classList.toggle('pause-confirming', inConfirmation)
   if(confirming || requesting){
    const actions=document.createElement('div');actions.className='pause-confirm-actions'
    actions.innerHTML=button('back','Cancel')
    for(const button of Array.from(section.querySelectorAll<HTMLButtonElement>(':scope > button')))actions.append(button)
    section.append(actions)
   }
   if(camera && !inConfirmation) legend.insertBefore(cameraButton(camera,hint('Y','Y')),legend.querySelector('[data-choice=resume]'))
   fitLegend()
   dialog.querySelector<HTMLButtonElement>(quitting?'[data-choice=back]':requesting||confirming?'[data-choice=watch], [data-choice=simulate]':'[data-choice=resume]')!.focus()
  }
  function back(){if(quitting){quitting=false;draw()}else if(confirming){confirming=false;draw()}else if(requesting){requesting=false;draw()}else done('resume')}
  dialog.onclick=e=>{const action=(e.target as Element).closest('button')?.dataset.choice
   if(action==='settings'&&music){settingsOpen=true;void pauseSettings(music).finally(()=>{settingsOpen=false;previous=buttons();dir='';section.querySelector<HTMLButtonElement>('[data-choice=settings]')?.focus()});return}
   if(action==='quit'){quitting=true;draw()}else if(action==='confirm-quit')done('quit');else if(action==='request-sub'){requesting=true;draw()}else if(action==='ask'){confirming=true;draw()}else if(action==='back')back();else if(action)done(action as Choice)
  }
  dialog.oncancel=e=>{e.preventDefault();back()}
  function move(step:number){const buttons=Array.from(dialog.querySelectorAll<HTMLElement>('button,input'));buttons[(buttons.indexOf(document.activeElement as HTMLButtonElement)+step+buttons.length)%buttons.length].focus()}
  dialog.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Escape'){
    e.preventDefault()
    if(!e.repeat)back()
   }else if(e.code==='KeyY'){
    e.preventDefault()
    if(!e.repeat) legend.querySelector<HTMLButtonElement>('[data-camera]')?.click()
   }else if(e.key.startsWith('Arrow')){
    e.preventDefault()
    if(document.activeElement instanceof HTMLInputElement && (e.key==='ArrowLeft'||e.key==='ArrowRight'))adjust(e.key==='ArrowLeft'?-1:1)
    else move(e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1)
   }
  }
  function adjust(step:number){
   const input=document.activeElement as HTMLInputElement
   input.stepUp(step);input.dispatchEvent(new Event('input'))
  }
  const buttons=(pad=menuPad())=>[0,1,9,3].map(i=>!!pad?.buttons[i]?.pressed)
  let previous=buttons(),dir=''
  function poll(){
   if(!dialog.isConnected)return
   if(settingsOpen){frame=requestAnimationFrame(poll);return}
   const pad=menuPad(),pressed=buttons(pad),next=pad?menuDirection(pad):''
   cursor.update(pad,performance.now(),dialog)
   if(pressed[2]&&!previous[2]){if(requesting||confirming||quitting)back();else done('resume')}
   else if(pressed[1]&&!previous[1])back()
   else if(pressed[3]&&!previous[3])legend.querySelector<HTMLButtonElement>('[data-camera]')?.click()
   else if(pressed[0]&&!previous[0])cursor.click()
   previous=pressed;dir=next;if(dialog.isConnected)frame=requestAnimationFrame(poll)
  }
  draw();reveal(dialog,'h2,.pause-score,section');frame=requestAnimationFrame(poll)
 })
}
