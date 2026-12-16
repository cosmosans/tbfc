import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMenuBroadcast} from '../src/menuBackdropLifecycle.ts';

test('slow startup waits for a rendered frame; stalled feeds recover and cleanup stops recovery', async () => {
 const saved = new Map(['document','window','location','matchMedia','MutationObserver','clearInterval'].map(k=>[k,globalThis[k]]));
 const originalNow=Date.now;let now=0, tick, observer, active, created=0, ready=false;
 const motion=new EventTarget();motion.matches=false;
 const doc=new EventTarget();doc.hidden=false;
 doc.body={append(f){active=f;created++;}};
 doc.createElement=()=>({dataset:{},classList:{contains(){return this.live??false;}},setAttribute(){},remove(){if(active===this)active=undefined;}});
 globalThis.document=doc;globalThis.window={setInterval(fn){tick=fn;return 1;}};
 globalThis.clearInterval=()=>{tick=undefined;};globalThis.location={href:'http://localhost/arcade'};
 globalThis.matchMedia=()=>motion;
 globalThis.MutationObserver=class {constructor(fn){observer=fn;}observe(){}disconnect(){}};
 Date.now=()=>now;
 try {
  const remove=mountMenuBroadcast();remove.ready.then(()=>ready=true);
  now=16000;tick();await Promise.resolve();assert.equal(ready,false);assert.equal(created,1);assert.ok(active);
  active.classList.live=true;active.dataset.broadcastFrame='16';observer();tick();await Promise.resolve();assert.equal(ready,true);
  now=47000;tick();assert.equal(created,2);
  doc.hidden=true;now=200000;tick();assert.equal(created,2);
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(created,2);
  active.classList.live=true;active.dataset.broadcastFrame='200';tick();
  now=220000;active.dataset.broadcastFrame='220';tick();assert.equal(created,2);
  remove();assert.equal(active,undefined);assert.equal(tick,undefined);
 } finally {Date.now=originalNow;for(const [k,v]of saved){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
