import lineupDrop from "./audio/explosion-1.mp3?url"
import lineupPickup from "./audio/notch-impact.mp3?url"
import tableImpact from "./audio/table-impact.mp3?url"
import xpBrick from "./audio/xp-brick.wav?url"
import xpLevelUp from "./audio/xp-level-up.mp3?url"
import xpRollover from "./audio/xp-level-rollover.mp3?url"
import {audioLevel,onMixerChange} from './audioMixer'
import {parkBeatAt} from './candlerParkIntro'
import {millBeatAt,millSwitchTimes} from './cabbagetownIntro'
import blast from './audio/burner-blast.wav?url'
import burnReady from './audio/burn-mode-ready.mp3?url'
import challengeUnlock from './audio/challenge-unlock.mp3?url'
import keeperSave from './audio/keeper-save.wav?url'
import post from './audio/post-hit.mp3?url'
import cheer from './audio/goal-crowd-immediate.mp3?url'
import stadium from './audio/stadium.mp3?url'
import nearGoal1 from './audio/near-goal.mp3?url'
import nearGoal2 from './audio/near-goal-2.mp3?url'
import goal from './audio/tbfc-goal.mp3?url'
import whistle from './audio/whistle.mp3?url'
import foul from './audio/foul.mp3?url'
import yellowCard from './audio/yellow-card.mp3?url'
import kick1 from './audio/soccer-ball-kick.mp3?url'
import kick2 from './audio/soccer-ball-kick-2.mp3?url'
import kick3 from './audio/soccer-ball-kick-3.mp3?url'
import kick4 from './audio/soccer-ball-kick-4.mp3?url'
import tackle from './audio/tackle.wav?url'

// Notch audition: PowerUpShield is the current favorite; ClassicGamePositive is active.
import notchImpact from './audio/notch-ClassicGamePositive.mp3?url'
import nav from './audio/01_UI_Nav_Standard.wav?url'
import success from './audio/13_UI_Success_Bloop.wav?url'
import vibePositive from './audio/vibe-positive.mp3?url'
import open from './audio/06_UI_Menu_Open.wav?url'
import close from './audio/07_UI_Menu_Close.wav?url'

type MenuCue='nav'|'success'|'open'|'close'
const recordings={vibePositive,lineupDrop,lineupPickup,tableImpact,xpBrick,xpLevelUp,xpRollover,notchImpact,nearGoal1,nearGoal2,blast,burnReady,challengeUnlock,keeperSave,post,nav,success,open,close,stadium,goal,cheer,whistle,foul,yellowCard,kick1,kick2,kick3,kick4,tackle}
type Impact='post'|'bar'|'board'|'bounce'|'net'
export type IntroVenue='oldFourthWard'|'midtown'|'candlerPark'|'cabbagetown'|'grantPark'|'westend'|'generic'
type IntroCue='diamondMix'|'midtownMix'|'parkAmbience'|'parkSong'|'millCity'|'millBeat'|'train'|'introBeat'|'introTraffic'|'grantPark'|'kachunk'
type Sound=keyof typeof recordings|Impact|IntroCue

export class MatchAudio {
 private ctx?:AudioContext
 private master?:GainNode
 private menuBus?:GainNode
 private effectsBus?:GainNode
 private celebrationBus?:GainNode
 private challengeBus?:GainNode
 private introBus?:GainNode
 private menuVoice?:AudioBufferSourceNode
 private bed?:GainNode
 private buffers=new Map<Sound,AudioBuffer>()
 private voices=new Set<AudioBufferSourceNode>()
 private introPaused=false
 private stopped=false
 private finalWhistle=false
 private quiet=false
 private recordingLoads=new Map<string,Promise<void>>()
 private crowdEnabled=true
 private nearGoalIndex=0
 private kickIndex=0
 muted=false

 constructor(){
  onMixerChange(()=>this.sync())
  try{this.muted=localStorage.getItem('tbfc.arcade.muted')==='yes'}catch{}
 }
 unlock(){
  if(!window.AudioContext)return
  if(!this.ctx){
   const ctx=this.ctx=new AudioContext()
   this.menuBus=ctx.createGain();this.menuBus.connect(ctx.destination)
   this.master=ctx.createGain();this.master.connect(ctx.destination)
   this.bed=ctx.createGain();this.bed.connect(this.master)
   this.effectsBus=ctx.createGain();this.effectsBus.connect(this.master)
   this.celebrationBus=ctx.createGain();this.celebrationBus.connect(this.master)
   this.introBus=ctx.createGain();this.introBus.connect(this.master)
   this.challengeBus=ctx.createGain();this.challengeBus.connect(ctx.destination)
   this.sync()
   for(const [key,url] of Object.entries(recordings)){
    const loading=fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
     this.buffers.set(key as Sound,buffer)
     if(key==='post')this.buffers.set('bar',buffer)
     if(key==='stadium'){
      const crowd=ctx.createBufferSource()
      crowd.buffer=buffer;crowd.loop=true;crowd.connect(this.bed!);crowd.start()
     }
    }).catch(()=>{})
    this.recordingLoads.set(key,loading)
   }
   for(const kind of ['post','bar','board','bounce','net'] as Impact[]){
    const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.42),ctx.sampleRate)
    const data=buffer.getChannelData(0)
    let seed=1843,smooth=0
    for(let i=0;i<data.length;i++){
     const t=i/ctx.sampleRate
     seed=(Math.imul(seed,1664525)+1013904223)>>>0
     const noise=seed/2147483648-1
     smooth=.65*smooth+.35*noise
     const f=kind==='post'?910:kind==='bar'?625:kind==='board'?142:195
     const metal=kind==='post'||kind==='bar'
     const sound=kind==='net'?smooth*(1+.5*Math.sin(190*t)):Math.sin(2*Math.PI*f*t)*.54+
      (metal?Math.sin(2*Math.PI*f*2.72*t)*.28:smooth*.5)
     data[i]=sound*Math.min(1,t/.002)*Math.exp(-t*(metal?13:kind==='bounce'?45:27))
    }
    this.buffers.set(kind,buffer)
   }
  }
  if(!this.introPaused&&this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
 }
 setIntroPaused(paused:boolean){
  if(this.introPaused===paused)return
  this.introPaused=paused
  const clock=this.ctx
  if(clock)void (paused?clock.suspend():clock.resume()).catch(()=>{})
 }
 async prepareCue(key:IntroCue,url:string){
  this.unlock()
  const ctx=this.ctx
  if(!ctx||this.buffers.has(key))return
  try{
   const response=await fetch(url)
   if(response.ok)this.buffers.set(key,await ctx.decodeAudioData(await response.arrayBuffer()))
  }catch{ /* The match can still start without this recording. */ }
 }
 introSoundtrack(venue:IntroVenue){
  const ctx=this.ctx,master=this.master
  if(!ctx||!master)return undefined
  const mix=ctx.createGain()
  mix.connect(this.introBus!)
  const sources=new Set<AudioBufferSourceNode>()
  let fading=false
  const cue=(key:IntroCue,volume:number,when=ctx.currentTime)=>{
   const buffer=this.buffers.get(key)
   if(!buffer)return
   const source=ctx.createBufferSource(),level=ctx.createGain()
   source.buffer=buffer
   level.gain.value=volume
   source.connect(level).connect(mix)
   sources.add(source)
   source.onended=()=>{
    source.disconnect();level.disconnect();sources.delete(source)
    if(fading&&!sources.size)mix.disconnect()
   }
   source.start(when)
   return {source,level}
  }
  const startedAt=ctx.currentTime
  if(venue==='cabbagetown'){
   const city=cue('millCity',.23,startedAt)
   for(const offset of millSwitchTimes)cue('kachunk',.78,startedAt+offset)
   const beat=cue('millBeat',.48,startedAt+millBeatAt)
   if(city && beat){
    const end=startedAt+millBeatAt+beat.source.buffer!.duration
    city.level.gain.setValueAtTime(.23,end-.65)
    city.level.gain.linearRampToValueAtTime(0,end)
    city.source.stop(end)
   }
  }
  if(venue==='candlerPark'){
   const opening=cue('parkAmbience',.32,startedAt)
   const drop=startedAt+parkBeatAt
   cue('parkSong',.44,drop)
   if(opening){
    const fadeEnd=drop+6
    opening.level.gain.setValueAtTime(.32,drop)
    opening.level.gain.linearRampToValueAtTime(0,fadeEnd)
    opening.source.stop(fadeEnd)
   }
  }
  if(venue==='oldFourthWard')cue('diamondMix',.54,startedAt)
  if(venue==='midtown')cue('midtownMix',.54,startedAt)
  const schoolTrack=venue==='grantPark'?cue('grantPark',.54):undefined
  const westEnd=venue==='westend'
  const traffic=westEnd?cue('introTraffic',.16):undefined
  if(westEnd)cue('train',.74)
  return { switchLamp:()=>cue('kachunk',.78), elapsed:()=>schoolTrack||venue==='cabbagetown'||venue==='candlerPark'||venue==='midtown'||venue==='oldFourthWard'?ctx.currentTime-startedAt:undefined, startBeat:()=>{
   if(venue==='grantPark')return
   const beat=cue('introBeat',.44)
   if(traffic){
    const now=ctx.currentTime
    const end=now+(beat?.source.buffer?.duration??.65)
    traffic.level.gain.setValueAtTime(traffic.level.gain.value,Math.max(now,end-.65))
    traffic.level.gain.linearRampToValueAtTime(0,end)
    traffic.source.stop(end)
   }
  }, fade:()=>{
   fading=true
   const now=ctx.currentTime,end=now+.65
   mix.gain.setValueAtTime(1,now)
   mix.gain.linearRampToValueAtTime(0,end)
   for(const source of sources)source.stop(end)
   if(!sources.size)mix.disconnect()
  }}
 }
 private sync(){
  if(!this.ctx)return
  const gain=this.master!.gain,now=this.ctx.currentTime
  this.menuBus!.gain.setValueAtTime(this.muted?0:.48*audioLevel('menuVolume'),now)
  this.effectsBus!.gain.setValueAtTime(audioLevel('gameplayVolume'),now)
  this.celebrationBus!.gain.setValueAtTime(audioLevel('celebrationVolume'),now)
  this.introBus!.gain.setValueAtTime(audioLevel('ambienceVolume'),now)
  this.challengeBus!.gain.setValueAtTime(this.muted?0:.48*audioLevel('challengeVolume'),now)
  gain.cancelScheduledValues(now)
  if(this.stopped||this.muted)gain.setValueAtTime(0,now)
  else gain.setTargetAtTime(.83,now,.012)
  this.bed!.gain.setTargetAtTime((!this.crowdEnabled||this.finalWhistle?0:this.quiet?.09:.23)*audioLevel('ambienceVolume'),this.ctx.currentTime,.2)
 }
 setCrowdEnabled(enabled:boolean){this.crowdEnabled=enabled;this.sync()}
 finishMatch(){this.finalWhistle=true;this.sync()}
 restartMatch(){this.finalWhistle=false;this.sync()}
 setMuted(muted:boolean){
  this.muted=muted
  try{localStorage.setItem('tbfc.arcade.muted',this.muted?'yes':'no')}catch{}
  if(!muted)this.unlock()
  this.sync()
 }
 state(stopped:boolean,quiet:boolean){
  if(this.stopped===stopped&&this.quiet===quiet)return
  this.stopped=stopped;this.quiet=quiet;this.sync()
  if(stopped)this.clear()
 }
 clear(){for(const s of this.voices)s.stop();this.voices.clear()}
 play(key:Sound,gain=.6,rate=1){
  if(!this.crowdEnabled&&['stadium','cheer','goal','nearGoal1','nearGoal2'].includes(key))return
  const ctx=this.ctx,buffer=this.buffers.get(key)
  if(!ctx||!buffer||ctx.state!=='running'||this.muted||this.stopped||this.voices.size>=12)return
  const src=ctx.createBufferSource(),level=ctx.createGain()
  src.buffer=buffer;src.playbackRate.value=rate;level.gain.value=gain
  src.connect(level).connect(key==='goal'||key==='cheer'?this.celebrationBus!:this.effectsBus!);this.voices.add(src)
  src.onended=()=>{this.voices.delete(src);src.disconnect();level.disconnect()}
  src.start()
 }
 menu(key:MenuCue){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get(key)
  if(!ctx||!buffer)return
  this.menuVoice?.stop()
  const source=ctx.createBufferSource()
  source.buffer=buffer;source.connect(this.menuBus!)
  source.onended=()=>{source.disconnect();if(this.menuVoice===source)this.menuVoice=undefined}
  this.menuVoice=source;source.start()
 }
 xpFlame(kind: 'brick' | 'levelUp' | 'rollover'){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get(kind==='brick'?'xpBrick':kind==='rollover'?'xpRollover':'xpLevelUp')
  if(!ctx||!buffer||ctx.state!=='running')return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;level.gain.value=kind==='brick'?.3:.65
  source.connect(level).connect(this.menuBus!)
  source.onended=()=>{source.disconnect();level.disconnect()}
  source.start()
  return () => { try { source.stop() } catch {} }
 }
 tableImpact(){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get('tableImpact')
  if(!ctx||!buffer||ctx.state!=='running')return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;level.gain.value=.65
  source.connect(level).connect(this.menuBus!)
  source.onended=()=>{source.disconnect();level.disconnect()}
  source.start()
 }
 lineupDrop(){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get('lineupDrop')
  if(!ctx||!buffer||ctx.state!=='running')return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;level.gain.value=.65
  source.connect(level).connect(this.menuBus!)
  source.onended=()=>{source.disconnect();level.disconnect()}
  source.start()
  return () => { try { source.stop() } catch {} }
 }
 async prepareXpRollover(){
  this.unlock()
  await this.recordingLoads.get('xpRollover')
 }
 async prepareVibePositive(){
  this.unlock()
  await this.recordingLoads.get('vibePositive')
 }
 vibePositive(){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get('vibePositive')
  if(!ctx||!buffer||ctx.state!=='running')return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;level.gain.value=.65
  source.connect(level).connect(this.menuBus!)
  source.onended=()=>{source.disconnect();level.disconnect()}
  source.start()
  return () => { try { source.stop() } catch {} }
 }
 notchImpact(){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get('notchImpact')
  if(!ctx||!buffer||ctx.state!=='running')return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;level.gain.value=.45
  // Independent UI voice: simultaneous bars do not interrupt each other or navigation.
  source.connect(level).connect(this.menuBus!)
  source.onended=()=>{source.disconnect();level.disconnect()}
  source.start()
  return () => { try { source.stop() } catch {} }
 }
 lineupPickup(){
  if(this.muted||document.hidden)return
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get('lineupPickup')
  if(!ctx||!buffer||ctx.state!=='running')return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffer;level.gain.value=.45
  source.connect(level).connect(this.menuBus!)
  source.onended=()=>{source.disconnect();level.disconnect()}
  source.start()
 }
 challengeUnlock(){
  const silent=()=>{}
  if(this.muted||document.hidden)return silent
  this.unlock()
  const ctx=this.ctx,buffer=this.buffers.get('challengeUnlock')
  if(!ctx||!buffer||ctx.state!=='running')return silent
  const source=ctx.createBufferSource()
  source.buffer=buffer
  // UI bus stays audible over paused/full-time screens and follows SFX mute.
  // Keep it separate from menuVoice so navigating does not cut off the fanfare.
  source.connect(this.challengeBus!)
  let ended=false
  source.onended=()=>{ended=true;source.disconnect()}
  source.start()
  return ()=>{if(!ended){ended=true;source.stop();source.disconnect()}}
 }
 /** Goal celebration for menu reveals, independent of the paused match bus. */
 menuGoalCelebration(){
  let cancelled=false
  const sources:AudioBufferSourceNode[]=[]
  if(this.muted||document.hidden)return ()=>{}
  this.unlock()
  const ctx=this.ctx
  if(!ctx)return ()=>{}
  const ready=ctx.state==='suspended'?ctx.resume().catch(()=>{}):Promise.resolve()
  void Promise.all([ready,this.recordingLoads.get('goal'),this.recordingLoads.get('cheer')]).then(()=>{
   if(cancelled||this.muted||document.hidden||ctx.state!=='running')return
   const start=ctx.currentTime
   for(const [key,gain] of [['goal',.14],['cheer',.25]] as const){
    const buffer=this.buffers.get(key)
    if(!buffer)continue
    const source=ctx.createBufferSource(),level=ctx.createGain()
    source.buffer=buffer
    level.gain.value=.83*gain*audioLevel('celebrationVolume')
    source.connect(level).connect(ctx.destination)
    source.onended=()=>{source.disconnect();level.disconnect()}
    sources.push(source);source.start(start)
   }
  })
  return ()=>{cancelled=true;for(const source of sources){try{source.stop()}catch{}}}
 }
 goalFire(){
  this.play('goal',.14)
  this.play('cheer',.25)
 }
 nearGoal(){
  if(this.nearGoalIndex++%2===0)this.play('nearGoal1',.065)
  else this.play('nearGoal2',.10)
 }
 kick(power=.4){
  const keys=['kick1','kick2','kick3','kick4'] as const
  this.play(keys[this.kickIndex++%4],.32+.55*power,1.12-.19*power)
 }
}

export const audio=new MatchAudio()
