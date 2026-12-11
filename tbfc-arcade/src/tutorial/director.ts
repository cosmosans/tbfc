import { drillCatalog, drillId, DrillAttempt, type DrillFrame, type DrillLayout } from '../captainDrills';
import type { Attribute } from '../careerDevelopment';
import type { PracticeEvent, PracticeProgress } from "../captainPractice";
import type { TrainingResult } from "../captainTraining";
import {menuCursor} from '../menuCursor'
import '../pauseMenu.css'
import chapters from './script.json'
import crest from '../art/ground/crest.png?url'
import { menuPad } from '../menuPad'
import { TutorialInput } from './input'
import { hint } from '../screenUI'
import { TutorialProgressTracker, readProgress, freshProgress, isChapterCompleted, type TutorialLaunch } from './progress'
import './tutorial.css'
import '../menuLegend.css'
import { template, element, bind, chapterCard } from './templates'

type ControlText = { arcade: string; simulation: string }
type Line = { speaker: string; text: string; textModes?: ControlText }
type Hooks = { complete?: () => void; controlMode: () => 'arcade' | 'simulation'; settings: () => Promise<void>; camera: () => HTMLButtonElement; pause: (on: boolean) => void; reset: () => void; exit: () => void; chapter: (index: number) => void; ready: () => boolean; practiceComplete?: (id: string) => TrainingResult | null; practiceEvent?: (id:string,event:PracticeEvent,actor?:string,attribute?:Attribute,partner?:string) => PracticeProgress|null; practiceReset?: (step:NonNullable<TutorialLaunch["practice"]>[number],attempt:number) => DrillLayout; practiceFrame?:()=>DrillFrame; practiceMarker?:(index:number)=>void }
const controls: Record<string, [string, string]> = {
 move: ['WASD', 'LS'], pass: ['J', 'A'], shot: ['Space', 'B'], cross: ['K', 'X'],
 through: ['U', 'Y'], sprint: ['Shift', 'RT'], switch: ['→', 'LB'], curve: ['H', 'RB'],
}
const escape = (text: string) => text.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
const markup = (text: string) => escape(text).replace(/\{(\w+)\}/g, (_, key: string) => controls[key] ? hint(...controls[key]) : key)

/** Owns narrative/UI only. It never moves an actor, ball, or camera. */
export class TutorialDirector {
 readonly tracker: TutorialProgressTracker
 readonly root = document.createElement('section')
 private lines: Line[] = []
 private instructional = false
 private optional = false
 private afterDialogue: (() => void) | undefined
 private revealed = false
 private revealAt = 0
 private settingsOpen = false
 private pauseCursor: ReturnType<typeof menuCursor> | undefined
 private menuOpen = false
 private menuPage: 'main' | 'chapters' = 'main'
 private ending = false
 private finished = false
 private drillAttempt:DrillAttempt|undefined
 private actionSecond=0
 private practiceIndex = 0
 private practiceElapsed = 0
 private practiceTransition = 0
 private practiceResult: TrainingResult | null = null
 private practiceError = false
 get practiceStep() { return this.launch.practice?.[this.practiceIndex] }
 private pendingSuccess = false
 private successShown = new Set<number>()
 private inputRouter: TutorialInput
 private idleTime = 0
 private chapterTime = 0
 private scrimmageTime = 0
 private announcedHint = false
 private status = ''
 private nextRequested = false
 private banter: Line | undefined
 private banterAt = 0
 constructor(readonly launch: TutorialLaunch, readonly portraits: Partial<Record<string, string>>, private hooks: Hooks) {
  this.tracker = new TutorialProgressTracker(launch, launch.practice ? freshProgress() : readProgress(), launch.practice ? () => true : undefined)
  this.inputRouter = new TutorialInput(menuPad())
  this.root.className = 'first-touch'
  this.root.setAttribute('aria-label', launch.practice?'Team Practice':'First Touch tutorial')
  document.querySelector('main')!.append(this.root)
  document.addEventListener('keydown', this.key, true)
  this.enter(this.tracker.chapter)
 }
 get chapter() { return this.tracker.chapter }
 get speaking() { return this.lines.length > 0 }
 get capturesInput() { return this.speaking || this.menuOpen || this.finished || !!this.practiceResult || this.practiceError || (!!this.practiceStep&&(!this.practiceStep.progress.open||this.practiceElapsed<1)) }
 get isComplete() { return this.finished }
 get isPaused() { return this.menuOpen || this.finished }
 private updatePractice(event:PracticeEvent,actor?:string,attribute?:Attribute,partner?:string) {
  const step=this.practiceStep;if(!step)return false;
  try {
   const progress=this.hooks.practiceEvent?.(step.id,event,actor,attribute,partner);
   if(!progress){this.practiceError=true;this.draw();return false;}
   step.progress=progress;this.practiceError=false;return true;
  } catch {this.practiceError=true;this.draw();return false;}
 }
 record(event: string, actor?:string, receiver?:string) {
  const step=this.practiceStep;
  if(step) {
   if(this.speaking||this.menuOpen||this.practiceResult||!step.progress.open)return;
   if(!['passCompleted','throughReceived','crossReceived','shot','regain','practice-goal','practice-save','practice-miss'].includes(event))return;
   const id=drillId(step),frame=this.hooks.practiceFrame?.();
   if(['passCompleted','throughReceived','crossReceived'].includes(event)&&actor&&receiver){
    if(id==='finishing'&&actor===step.captainName&&receiver===step.name&&!step.progress.delivered)this.updatePractice('delivery');
    if(step.names.includes(actor))this.updatePractice('action',actor,'Passing');
    if(step.names.includes(receiver))this.updatePractice('action',receiver,'Passing');
    if(id==='combination')this.updatePractice('pair',actor,undefined,receiver);
    if(frame&&this.drillAttempt?.pass(actor,receiver,frame))this.updatePractice('success');
   }
   if(event==='shot'&&actor){
    if(id==='finishing'&&actor===step.name&&step.progress.delivered&&!step.progress.shot)this.updatePractice('shot');
    if(id==='scrimmage'&&step.names.includes(actor))this.updatePractice('action',actor,'Finishing');
   }
   if(event==='regain'&&actor&&step.names.includes(actor))this.updatePractice('action',actor,'Tackling');
   if(id==='finishing'&&event.startsWith('practice-')&&step.progress.shot){
    this.updatePractice(event.slice(9) as PracticeEvent);this.practiceTransition=0;
   }
   this.draw();return;
  }
  if (this.capturesInput || this.settingsOpen) return
  this.tracker.record(event)
  if (chapters[this.chapter].events.includes(event) && !this.tracker.praiseShown()) this.pendingSuccess = true
  if (this.chapter === 11 && performance.now() > this.banterAt) {
   const reaction = chapters[11].ambient.find(line => line.event === event)
   if (reaction) { this.banter = reaction; this.banterAt = performance.now() + 30000 }
  }
 }
 private enter(index: number) {
  this.practiceElapsed=0;this.practiceTransition=0;this.practiceResult=null;this.practiceError=false; if(this.practiceStep) this.tracker.events.clear();
  this.nextRequested = false; this.banter = undefined
  this.tracker.go(index); this.chapterTime = 0; this.announcedHint = false; this.scrimmageTime = 0
  this.pendingSuccess = false
  this.idleTime = 0
  this.hooks.chapter(index)
  const chapter = chapters[index]
  if (this.practiceStep) {
   const step=this.practiceStep;
   this.updatePractice('resume');
   this.say([{speaker:step.name,text:drillCatalog[drillId(step)].instruction+' {pass} Pass · {shot} Shoot · {sprint} Sprint.'}], false, undefined, true);
   return;
  }
  this.say([...chapter.intro, { speaker: chapter.intro[0]?.speaker ?? 'Chris', text: chapter.prompt, textModes: chapter.promptModes }, ...(chapter.afterPrompt ?? [])], false, undefined, true)
 }
 private say(lines: Line[], optional = false, after?: () => void, instructional = false) {
  if (!lines.length) { after?.(); return }
  this.instructional = instructional
  this.lines = [...lines]; this.optional = optional; this.afterDialogue = after
  this.revealed = false; this.revealAt = performance.now() + 650; this.draw()
 }
 private get continueLabel() { return this.instructional && this.lines.length === 1 ? 'Try It' : 'Continue' }
 private finishReveal() {
  this.revealed = true
  // Keep the current panel mounted: rebuilding it restarts its pop-in animation.
  // The same path handles natural completion and A/Enter skipping the reveal.
  element(this.root, '[data-line]').classList.remove('ft-reveal')
  element(this.root, '[data-continue-label]').textContent = this.continueLabel
 }
 advance() {
  if(this.practiceResult){this.next();return;}
  if (this.finished) { this.hooks.exit(); return }
  if (!this.speaking) return
  if (!this.revealed) { this.finishReveal(); return }
  this.lines.shift(); this.revealed = false; this.revealAt = performance.now() + 650
  if (!this.speaking) {
   const after = this.afterDialogue; this.afterDialogue = undefined
   this.draw(); after?.()
  } else this.draw()
 }
 dismiss() { if (this.optional) { this.lines = []; this.afterDialogue = undefined; this.draw() } }
 next() {
  if (this.speaking || this.finished) return
  if (this.practiceStep) {
   if(!this.practiceResult)return;
   this.hooks.pause(false);
   this.practiceIndex++;
   if(!this.practiceStep){this.hooks.exit();return;}
   this.enter(this.practiceStep.chapter);return;
  }
  if (this.launch.mode === 'skill') { this.hooks.exit(); return }
  if (!this.hooks.ready()) { this.nextRequested = true; return }
  this.nextRequested = false
  if (this.chapter === chapters.length - 1) { this.end(); return }
  this.tracker.markCompleted()
  this.say(chapters[this.chapter].transition, false, () => this.enter(this.chapter + 1))
 }
 private end() {
  if (this.ending) return
  this.ending = true
  this.record('scrimmage')
  this.say(chapters[11].ending, false, () => {
   this.tracker.complete(); this.hooks.complete?.(); this.finished = true; this.hooks.pause(true); this.draw()
  })
 }
 options() {
  if (this.finished) return
  this.menuPage = 'main'; this.menuOpen = !this.menuOpen; this.hooks.pause(this.menuOpen); this.draw()
 }
 private async openSettings() {
  if (this.settingsOpen) return
  this.settingsOpen = true
  try { await this.hooks.settings() }
  finally {
   this.inputRouter = new TutorialInput(menuPad())
   this.inputRouter.read(menuPad(), true, true)
   this.settingsOpen = false
   this.draw()
   this.root.querySelector<HTMLButtonElement>('[data-settings]')?.focus()
  }
 }
 private menuBack() {
  if (this.menuPage === 'chapters') { this.menuPage = 'main'; this.draw(); this.root.querySelector<HTMLButtonElement>('[data-open-chapters]')?.focus() }
  else this.resume()
 }
 private resume() { this.menuPage = 'main'; this.menuOpen = false; this.hooks.pause(false); this.draw() }
 private draw() {
  this.pauseCursor?.destroy(); this.pauseCursor = undefined
  this.root.replaceChildren()
  if (this.finished) {
   const view = template('completion'); element<HTMLImageElement>(view, '[data-crest]').src = crest; bind(view, '[data-exit]', () => this.hooks.exit()); this.root.append(view); return
  }
  const chapter = chapters[this.chapter], card = template('lesson')
  element(card, '[data-title]').textContent = this.practiceStep ? `Led Drill ${this.practiceIndex+1} / ${this.launch.practice!.length} · ${this.practiceStep.name} · ${this.practiceStep.attribute}` : chapter.title
  const prompt = element(card, '[data-prompt]')
  if (chapter.promptModes) {
   const mode = this.hooks.controlMode()
   prompt.innerHTML = `<span class="ft-control-instruction"><b>${mode === 'arcade' ? 'Arcade' : 'Classic'} Controls:</b> ${markup(chapter.promptModes[mode])}</span>`
  } else if (chapter.instructions) {
   for (const text of chapter.instructions) {
    const instruction = template('instruction')
    element(instruction, '[data-instruction]').innerHTML = markup(text)
    prompt.append(instruction, document.createTextNode(' '))
   }
  } else prompt.innerHTML = markup(chapter.prompt)
  element(card, '[data-demonstrated]').hidden = this.practiceStep ? !this.practiceResult : !this.tracker.demonstrated(chapter.events)
  element(card, '[data-storage]').hidden = this.tracker.storageAvailable
  element(card, '[data-next]').hidden = this.speaking
  element(card, '[data-next-label]').textContent = this.practiceStep ? this.practiceResult ? 'Continue' : 'Complete all eight attempts' : this.launch.mode === 'skill' ? 'Return to drills' : this.chapter === 11 ? 'Finish when ready' : 'Next Chapter'
  if(this.practiceStep){
   const step=this.practiceStep,m=step.progress.metrics,def=drillCatalog[drillId(step)];
   element(card,'[data-next]').hidden=!this.practiceResult;
   prompt.innerHTML=this.practiceError?'Could not save practice. Exit and reopen your career to continue safely.':this.practiceResult?`<strong>${this.practiceResult.valid===false?'No credit · no qualifying activity':this.practiceResult.tier} · ${def.name}</strong><br>${m.attempts} rounds · ${drillId(step)==='finishing'?`${m.deliveries} services · ${m.shots} shots · ${m.goals} goals`:`${m.successes??0} successful rounds`}<br>`:`<strong>${def.name} · ${this.practiceElapsed<1&&step.progress.open?'READY…':'GO'}</strong><br>Round ${Math.min(def.attempts,m.attempts||1)} / ${def.attempts} · ${drillId(step)==='finishing'?`Service ${m.deliveries} · Goals ${m.goals}`:`Completed ${m.successes??0} · Gate ${(this.drillAttempt?.gate??0)+1}`}<br>${escape(def.instruction)}<br><span data-practice-clock>${Math.max(0,Math.ceil(def.seconds-this.practiceElapsed))}s</span>`;

  }
  bind(card, '[data-next]', () => this.next()); this.root.append(card)

  if (this.speaking) {
   const line = this.lines[0], panel = template('dialogue'), portrait = element(panel, '[data-portrait]')
   portrait.setAttribute('aria-label', line.speaker)
   if (this.portraits[line.speaker]) portrait.style.backgroundImage = `url("${this.portraits[line.speaker]}")`
   else portrait.textContent = line.speaker.slice(0, 1)
   element(panel, '[data-speaker]').textContent = line.speaker
   element(panel, '[data-line]').innerHTML = markup(line.textModes?.[this.hooks.controlMode()] ?? line.text)
   element(panel, '[data-line]').classList.toggle('ft-reveal', !this.revealed)
   element(panel, '[data-continue-label]').textContent = this.revealed ? this.continueLabel : 'Reveal'
   bind(panel, '[data-continue]', () => this.advance())
   element(panel, '[data-dismiss]').hidden = !this.optional
   bind(panel, '[data-dismiss]', () => this.dismiss()); this.root.append(panel)
  }
  if (this.menuOpen) {
   const panel = template(this.menuPage === 'chapters' ? 'options-chapters' : 'options')
   if(this.practiceStep){const heading=panel.querySelector('h2');if(heading)heading.textContent='TEAM PRACTICE · PAUSED';}
   if (this.menuPage === 'chapters') {
    const list = element(panel, '[data-chapters]')
    for (const c of chapters) list.append(chapterCard(c, isChapterCompleted(this.tracker.progress, c.id), () => {
     this.resume(); this.enter(c.id)
    }))
   } else {
    bind(panel, '[data-hint]', () => { this.resume(); if(this.practiceStep){this.say([{speaker:this.practiceStep.name,text:drillCatalog[drillId(this.practiceStep)].instruction}],true);return;} this.say(chapter.hint.length ? chapter.hint : [{ speaker: 'Jeremy', text: chapter.prompt }], true) })
    element(panel, '[data-open-chapters]').hidden = !!this.launch.practice
    bind(panel, '[data-open-chapters]', () => { this.menuPage = 'chapters'; this.draw() })
    bind(panel, '[data-settings]', () => { void this.openSettings() })
    if(this.practiceStep)element(panel,'[data-exit]').textContent='Leave practice · unfinished drills earn nothing'
    bind(panel, '[data-exit]', () => this.hooks.exit())
   }
   if (this.menuPage === 'main') element(panel, '.controller-legend').append(this.hooks.camera())
   this.root.append(panel); this.pauseCursor = menuCursor(this.root.querySelector<HTMLElement>(".ft-pause-page")!); this.root.querySelector<HTMLButtonElement>('.ft-options button:enabled')?.focus()
  }

  this.status = `${this.tracker.demonstrated(chapter.events)}:${this.tracker.storageAvailable}`
 }
 private key = (event: KeyboardEvent) => {
  if (this.settingsOpen) return
  const code = event.code
  if (code === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); if (!event.repeat) { if (this.menuOpen) this.menuBack(); else this.options() } return }
  if (this.menuOpen) {
   const direction = ({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'} as Record<string, 'up' | 'down' | 'left' | 'right'>)[code]
   if (direction) { event.preventDefault(); this.navigate(direction) }
   if (code === 'KeyY') { event.preventDefault(); if (!event.repeat) this.root.querySelector<HTMLButtonElement>('[data-camera]')?.click() }
   if (code === 'Enter') { event.preventDefault(); if (!event.repeat) (document.activeElement as HTMLButtonElement)?.click() }
   event.stopImmediatePropagation(); return
  }
  if (this.capturesInput && ['KeyJ','KeyE','Enter','Space','KeyK','KeyB','KeyX','KeyY','ArrowRight'].includes(code)) {
   event.preventDefault(); event.stopImmediatePropagation()
   if (!event.repeat) { if (['KeyK','KeyB'].includes(code)) this.dismiss(); else if (['KeyJ','KeyE','Enter','Space'].includes(code)) this.advance() }
  } else if (code === 'KeyN') { event.preventDefault(); event.stopImmediatePropagation(); if (!event.repeat) this.next() }
 }
 private navigate(direction: 'up' | 'down' | 'left' | 'right') {
  const choices = [...this.root.querySelectorAll<HTMLButtonElement>('.ft-options button:enabled,.ft-pause-page .controller-legend button:enabled')].filter(b => b.getClientRects().length)
  const current = document.activeElement as HTMLButtonElement
  if (!choices.includes(current)) { choices[0]?.focus(); return }
  const rect = current.getBoundingClientRect()
  const dx = direction === 'right' ? 1 : direction === 'left' ? -1 : 0
  const dy = direction === 'down' ? 1 : direction === 'up' ? -1 : 0
  let best = Infinity, target = current
  for (const button of choices) {
   const r = button.getBoundingClientRect(), x = r.x + r.width / 2 - rect.x - rect.width / 2, y = r.y + r.height / 2 - rect.y - rect.height / 2
   const forward = x * dx + y * dy, cost = forward + 3 * Math.abs(x * dy - y * dx)
   if (forward > 2 && cost < best) { best = cost; target = button }
  }
  target.focus()
 }
 /** Called before gameplay input. Return true for the whole frame that consumes A/B. */
 input(pad: Gamepad | undefined) {
  if (this.settingsOpen) return true
  if (this.menuOpen) this.pauseCursor?.update(pad, performance.now())
  const captured = this.capturesInput
  for (const command of this.inputRouter.read(pad, this.menuOpen, this.capturesInput)) {
   if (command === 'options') this.options()
   else if (command === 'camera') this.root.querySelector<HTMLButtonElement>('[data-camera]')?.click()
   else if (command === 'select') this.pauseCursor?.click()
   else if (command === 'resume') this.menuBack()
   else if (command === 'advance') this.advance()
   else if (command === 'dismiss') this.dismiss()
   else if (command === 'next') this.next()
   else if (!this.menuOpen) this.navigate(command)
  }
  return captured || this.capturesInput
 }
 update(dt: number, naturalLull: boolean, playing: boolean) {
  if (this.menuOpen || this.finished) return
  if (this.speaking && !this.revealed && performance.now() >= this.revealAt) this.finishReveal()
  if (this.speaking) return
  if (this.nextRequested && naturalLull) { this.next(); return }
  this.chapterTime += dt
  this.idleTime = naturalLull ? this.idleTime + dt : 0
  if(this.practiceStep){
   if(this.speaking||this.menuOpen||this.practiceResult||this.practiceError||!playing)return;
   const step=this.practiceStep,def=drillCatalog[drillId(step)];
   if(!step.progress.open){
    this.practiceTransition+=dt;if(this.practiceTransition<.8)return;
    if(step.progress.metrics.attempts>=def.attempts){
     try {this.practiceResult=this.hooks.practiceComplete?.(step.id)??null;this.practiceError=!this.practiceResult;}catch{this.practiceError=true;}
     if(this.practiceResult){this.next();return;}
     this.draw();return;
    }
    if(this.updatePractice('begin')){this.practiceElapsed=0;this.actionSecond=0;const layout=this.hooks.practiceReset?.(step,step.progress.metrics.attempts);this.drillAttempt=layout?new DrillAttempt(drillId(step),layout,layout.active,step.pace):undefined;this.draw();}
   }else{
    this.practiceElapsed+=dt;
    const frame=this.hooks.practiceFrame?.();
    if(frame&&this.practiceElapsed>=1){
     const previousGate=this.drillAttempt?.gate??0;
     const result=this.drillAttempt?.tick(dt,frame);
     if(previousGate!==this.drillAttempt?.gate){this.hooks.practiceMarker?.(this.drillAttempt?.gate??0);this.draw();}
     if(Math.floor(this.practiceElapsed)>this.actionSecond){
      this.actionSecond=Math.floor(this.practiceElapsed);
      for(const p of frame.actors){
       if(!step.names.includes(p.name))continue;
       if(p.sprinting)this.updatePractice('action',p.name,'Pace');
       if(p.moving&&p.name===frame.owner)this.updatePractice('action',p.name,'Dribbling');
       if(p.moving)this.updatePractice('action',p.name,'Stamina');
      }
     }
     if(result){if(result==='success'&&drillId(step)!=='scrimmage')this.updatePractice('action',frame.active,step.attribute);this.updatePractice(result==='success'?'success':'timeout');this.practiceTransition=0;this.draw();}
    }
    const title=this.root.querySelector('[data-prompt] strong');if(title)title.textContent=`${def.name} · ${this.practiceElapsed<1?'READY…':'GO'}`;
    const clock=this.root.querySelector('[data-practice-clock]');if(clock)clock.textContent=`${Math.max(0,Math.ceil(def.seconds-this.practiceElapsed))}s`;
    if(step.progress.open&&this.practiceElapsed>=def.seconds+1){this.updatePractice(drillId(step)==='scrimmage'?'success':'timeout');this.practiceTransition=0;this.draw();}

   }
   return;
  }
  if (this.chapter === 11 && playing) this.scrimmageTime += dt
  if (this.chapter === 11 && this.scrimmageTime >= 180 && this.idleTime > 1 && this.launch.mode === 'story') { this.end(); return }
  if (this.pendingSuccess && this.idleTime > 1.2 && !this.successShown.has(this.chapter)) {
   this.pendingSuccess = false; this.successShown.add(this.chapter); this.tracker.markPraised()
   this.say(chapters[this.chapter].success.length ? chapters[this.chapter].success : [{ speaker: 'Jeremy', text: 'You’ve already got the hang of that. Nice!' }], true)
  } else if (this.banter && this.idleTime > 1.2) {
   const line = this.banter; this.banter = undefined; this.say([line], true)
  } else if (this.chapterTime > 60 && !this.announcedHint && !this.tracker.demonstrated(chapters[this.chapter].events)) {
   this.announcedHint = true // Hint stays opt-in; no timed interruption.
   this.root.querySelector('.ft-lesson small')!.textContent += ' · Coaching available in options'
  }
  const status = `${this.tracker.demonstrated(chapters[this.chapter].events)}:${this.tracker.storageAvailable}`
  if (status !== this.status) this.draw()
 }
}
