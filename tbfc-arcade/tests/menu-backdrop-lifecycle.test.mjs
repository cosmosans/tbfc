import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMenuBroadcast} from '../src/menuBackdropLifecycle.ts';

test('failed background startup releases the loading gate without restarting forever', async () => {
 let notify, tick, frame;
 const previous = Object.fromEntries(['document','window','location','matchMedia','MutationObserver'].map(k=>[k,globalThis[k]]));
 try {
  globalThis.location={href:'https://example.com/tbfc-arcade/play'};
  globalThis.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  globalThis.MutationObserver=class {constructor(fn){notify=fn} observe(){} disconnect(){}};
  globalThis.window={setInterval(fn){tick=fn;return 0}};
  globalThis.document={hidden:false,addEventListener(){},removeEventListener(){},body:{append(el){frame=el}},createElement(){return {dataset:{},classList:{contains(){return false}},setAttribute(){},remove(){this.removed=true}}}};
  const dispose=mountMenuBroadcast();
  let ready=false;dispose.ready.then(()=>ready=true);
  await Promise.resolve();assert.equal(ready,false);
  frame.dataset.broadcastError='startup';notify();
  await dispose.ready;assert.equal(ready,true);assert.equal(frame.removed,true);
  const failedFrame=frame;tick();assert.equal(frame,failedFrame);
  dispose();
 } finally {for(const [k,v] of Object.entries(previous)) if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});
