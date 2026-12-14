import test from 'node:test';
import assert from 'node:assert/strict';
import {celebrationSize} from '../src/spriteGround.ts';

test('celebrations keep the gameplay height across padding, smaller costumes and different run cells',t=>{
  let reads=0;
  t.after(()=>{delete globalThis.document});
  globalThis.document={createElement:()=>({getContext(){
    let sheet;
    return {drawImage(image){sheet=image},getImageData(x,y,w,h){
      reads++;
      const data=new Uint8ClampedArray(w*h*4);
      for(let row=1;row<1+sheet.visible;row++)data[4*(row*w+3)+3]=255;
      return {data};
    }};
  }})};
  for(const [idleCell,normal,cell,pose] of [[80,45,80,45],[48,47,60,42],[60,48,68,27],[56,47,72,47]]){
    const idle={width:idleCell*8,height:idleCell,visible:normal};
    const stand={width:cell*9,height:cell*8,visible:pose};
    const size=celebrationSize(2.5,cell,idle,stand,cell);
    assert.ok(Math.abs(size*pose/cell-2.5*normal/48)<1e-8);
    const run=celebrationSize(2.5,64,idle,stand,cell);
    assert.ok(Math.abs(run/64-size/cell)<1e-8);
  }
  assert.equal(reads,8);
});
