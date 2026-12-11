import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise the actual menu handlers with a minimal DOM and controllable gamepads.
function menu({pads=[],initial,beat=false,locked=false}={}){
 class Element {
  children=[];queries=new Map();attrs={};hidden=false;style={setProperty(){}};dataset={};classList={remove(){},add(){}};
  append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
  setAttribute(k,v){this.attrs[k]=v} getAttribute(k){return this.attrs[k]}
  addEventListener(name,fn){this['on'+name]=fn}
  closest(){return null}
  querySelector(selector){
   if(['.side-control-mode','.side-remove-player'].includes(selector))return this.children.flatMap(n=>[n,...n.children]).find(n=>n.className===selector.slice(1));
   if(selector==='.achievement-eligibility')return null;
   if(!this.queries.has(selector))this.queries.set(selector,new Element());
   return this.queries.get(selector);
  }
 }
 const body=new Element(),listeners=new Map();let raf;
 const modes={readPlayerControlMode:()=> 'arcade',setPlayerControlMode(){},toggleControlMode:m=>m==='arcade'?'simulation':'arcade',controlModeLabel:m=>m,matchControlMode:(m,classic)=>classic?'simulation':m};
 const stubs={
  './achievements/eligibility':{contextForRules:()=>({})},'./achievements/ui':{indicatorElement:()=>new Element()},
  './matchRules':{classicRules:()=>({})},'./shootingMode':modes,'./templates/renderMarkup':{renderMarkup:()=>''},
  './screenUI':{padBadge:()=>''},'./beatTheClock':{challengeSide:seats=>seats.length&&new Set(seats.map(s=>s.side)).size===1?seats[0].side:null},
  './matchAudio':{audio:{menu(){}}}
 };
 const context={exports:{},require:name=>stubs[name]??{default:''},document:{createElement:()=>new Element(),body},navigator:{getGamepads:()=>pads},
  requestAnimationFrame:fn=>{raf=fn;return 1},cancelAnimationFrame(){raf=undefined},addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n)};
 const source=readFileSync(new URL('../src/sideSelect.ts',import.meta.url),'utf8');
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);
 const result=context.exports.selectSides({home:{name:'Home',crest:''},away:{name:'Away',crest:''}},0,beat,initial,false,{},locked);
 const root=body.children[0],wrap=root.querySelector('.ts-wrap');
 return {result,key:code=>listeners.get('keydown')?.({code,preventDefault(){},target:new Element()}),tick:()=>raf?.(),
  finish:()=>root.querySelector('.ts-next').onclick(),join:()=>wrap.children.find(n=>n.className==='ts-join-keyboard').onclick(),
  badges:()=>root.querySelector('.ts-match').children.at(-1).children,
  remove:number=>root.querySelector('.ts-match').children.at(-1).children.find(n=>n.attrs['aria-label'].startsWith('P'+number+' ')).querySelector('.side-remove-player')?.onclick({stopPropagation(){}}),
  pads:next=>{pads=next},root};
}
const pad=index=>({index,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))});
const seat=(number,device,side,sharedController)=>({number,device,side,sharedController,actor:-1,controlMode:'arcade'});

test('connected keyboard and controller start with one P1; both move the same token',async()=>{
 const p=pad(0),m=menu({pads:[p]});
 assert.equal(m.badges().length,1);assert.match(m.badges()[0].attrs['aria-label'],/P1 Keyboard \+ Controller/);
 m.key('ArrowLeft');p.axes[0]=1;m.tick();p.axes[0]=0;m.tick();p.axes[0]=1;m.tick();m.finish();
 const seats=await m.result;assert.equal(seats.length,1);assert.equal(seats[0].number,1);assert.equal(seats[0].side,1);assert.equal(seats[0].device,-1);assert.equal(seats[0].sharedController,true);
});
test('second controller must press Start to join, and joining does not start the match',async()=>{
 const a=pad(0),b=pad(1),m=menu({pads:[a,b]});
 b.axes[0]=1;m.tick();assert.equal(m.badges().length,1);
 b.axes[0]=0;b.buttons[9].pressed=true;m.tick();assert.equal(m.badges().length,2);
 b.buttons[9].pressed=false;m.tick();b.axes[0]=1;m.tick();m.key('ArrowLeft');m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device,s.side]),[[1,-1,-1],[2,1,1]]);
});
test('Join with keyboard keeps P1 on the controller and creates a separate P2',async()=>{
 const p=pad(0),m=menu({pads:[p]});m.key('ArrowLeft');m.join();m.key('ArrowRight');m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device,s.side,s.sharedController]),[[1,0,-1,false],[2,-1,1,false]]);
});
test('mid-match Side Select applies the new team without changing player identity',async()=>{
 const m=menu({pads:[pad(0)],initial:[seat(1,-1,-1,true)]});m.key('ArrowRight');m.key('ArrowRight');m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device,s.side]),[[1,-1,1]]);
});
test('disconnecting a dedicated controller keeps its player and team assignment',async()=>{
 const m=menu({pads:[pad(0)],initial:[seat(1,0,-1,false),seat(2,-1,1,false)]});m.pads([]);m.tick();m.finish();
 assert.equal((await m.result).length,2);
});
test('locked career sides cannot be moved or split',async()=>{
 const m=menu({pads:[pad(0)],initial:[seat(1,-1,-1,true)],locked:true});m.key('ArrowRight');m.join();m.finish();
 assert.equal((await m.result)[0].side,-1);
});
test('Beat the Clock rejects opposing human teams',async()=>{
 const a=pad(0),b=pad(1),m=menu({pads:[a,b],beat:true});m.key('ArrowLeft');b.buttons[9].pressed=true;m.tick();b.buttons[9].pressed=false;m.tick();b.axes[0]=1;m.tick();m.finish();
 assert.equal((await m.result).length,1);
});
test('connecting a controller after choosing a team does not create P2',async()=>{
 const m=menu();m.key('ArrowLeft');m.pads([pad(0)]);m.tick();assert.equal(m.badges().length,1);m.finish();
 assert.equal((await m.result)[0].sharedController,true);
});
test('keyboard-only P2 stays separate after P1 chooses to spectate',async()=>{
 const m=menu({pads:[pad(0)],initial:[seat(2,-1,1,false)]});m.finish();
 const seats=await m.result;assert.equal(seats[0].number,2);assert.equal(seats[0].sharedController,false);
});
function joinPad(m,p){p.buttons[9].pressed=true;m.tick();p.buttons[9].pressed=false;m.tick()}
function movePad(m,p,direction){p.axes[0]=direction;m.tick();p.axes[0]=0;m.tick()}

test('three controllers and a keyboard can join as four independent players',async()=>{
 const pads=[pad(0),pad(1),pad(2)],m=menu({pads});
 m.key('ArrowLeft');m.join();m.key('ArrowRight');
 joinPad(m,pads[1]);movePad(m,pads[1],-1);
 joinPad(m,pads[2]);movePad(m,pads[2],1);
 m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device,s.side]),[[1,0,-1],[2,-1,1],[3,1,-1],[4,2,1]]);
});
test('a fifth controller cannot join even if some joined players are spectating',()=>{
 const pads=[pad(0),pad(1),pad(2),pad(3),pad(4)],m=menu({pads});
 for(const p of pads.slice(1))joinPad(m,p);
 assert.equal(m.badges().length,4);
 assert.match(m.root.querySelector('.beat-side-error').textContent,/FOUR PLAYERS/);
 m.key('Escape');
});
test('splitting the keyboard cannot create a fifth player',()=>{
 const pads=[pad(0),pad(1),pad(2),pad(3)],m=menu({pads});
 for(const p of pads.slice(1))joinPad(m,p);
 m.join();assert.equal(m.badges().length,4);
 assert.match(m.badges()[0].attrs['aria-label'],/Keyboard \+ Controller/);
 m.key('Escape');
});
test('removing a disconnected player frees their number without renumbering others',async()=>{
 const pads=[pad(0),pad(2),pad(3)],m=menu({pads,initial:[seat(1,0,-1,false),seat(2,1,1,false),seat(3,2,-1,false),seat(4,-1,1,false)]});
 m.remove(2);assert.equal(m.badges().length,3);
 joinPad(m,pads[2]);movePad(m,pads[2],1);m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device]),[[1,0],[3,2],[4,-1],[2,3]]);
});
test('controller X leaves without going Back or automatically rejoining',()=>{
 const pads=[pad(0),pad(1)],m=menu({pads});joinPad(m,pads[1]);
 pads[1].buttons[2].pressed=true;m.tick();m.tick();assert.equal(m.badges().length,1);
 pads[1].buttons[2].pressed=false;m.tick();assert.equal(m.badges().length,1);
 joinPad(m,pads[1]);assert.equal(m.badges().length,2);m.key('Escape');
});
test('keyboard Delete removes only the keyboard player after a split',async()=>{
 const m=menu({pads:[pad(0)]});m.key('ArrowLeft');m.join();m.key('Backspace');m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device]),[[1,0]]);
});
test('removing shared P1 removes the whole slot and requires explicit rejoining',async()=>{
 const p=pad(0),m=menu({pads:[p]});m.key('Delete');m.tick();assert.equal(m.badges().length,0);
 joinPad(m,p);movePad(m,p,-1);m.finish();
 assert.deepEqual(Array.from(await m.result,s=>[s.number,s.device]),[[1,0]]);
});
test('career side locks prevent leave shortcuts and removal buttons',async()=>{
 const p=pad(0),m=menu({pads:[p],initial:[seat(1,-1,-1,true)],locked:true});
 m.key('Delete');p.buttons[2].pressed=true;m.tick();m.remove(1);m.finish();
 assert.equal((await m.result).length,1);
});
test('Beat the Clock also caps joining at two slots',()=>{
 const pads=[pad(0),pad(1),pad(2)],m=menu({pads,beat:true});
 joinPad(m,pads[1]);joinPad(m,pads[2]);m.join();
 assert.equal(m.badges().length,2);m.key('Escape');
});
