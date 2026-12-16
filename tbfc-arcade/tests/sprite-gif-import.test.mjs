import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const code=buildSync({entryPoints:['tbfc-arcade/src/spriteGifImport.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
const module={exports:{}};new Function('module','exports',code)(module,module.exports);
const {compositeGif,gifFrameIndices,decodeSpriteGif}=module.exports;
const red=[255,0,0,255],blue=[0,0,255,255],clear=[0,0,0,0];
function patch(left,pixels,disposalType=1){return {dims:{left,top:0,width:pixels.length,height:1},patch:new Uint8ClampedArray(pixels.flat()),disposalType,delay:100}}
test('partial frames preserve transparency and obey restore-background disposal',()=>{const g=compositeGif(2,1,[patch(0,[red,clear]),patch(1,[blue],2),patch(0,[clear])]);assert.deepEqual([...g.frames[1]],[...red,...blue]);assert.deepEqual([...g.frames[2]],[...red,...clear])});
test('restore-previous disposal does not leak temporary pixels',()=>{const g=compositeGif(2,1,[patch(0,[red,clear]),patch(0,[blue],3),patch(1,[red])]);assert.deepEqual([...g.frames[2]],[...red,...red]);assert.deepEqual([...g.frames[0]],[...red,...clear])});
test('frame conversion requires opt-in and samples GIF timing',()=>{const g=compositeGif(1,1,[patch(0,[red]),patch(0,[blue])]);g.delays=[100,300];assert.throws(()=>gifFrameIndices(g,4,false),/Enable frame-count conversion/);assert.deepEqual(gifFrameIndices(g,4,true),[0,1,1,1]);assert.deepEqual(gifFrameIndices(g,2,false),[0,1])});
test('decodes real GIF bytes and rejects non-GIF input',()=>{const bytes=Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64');const g=decodeSpriteGif(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));assert.equal(g.frames.length,1);assert.equal(g.width,1);assert.equal(g.frames[0][3],0);assert.throws(()=>decodeSpriteGif(new ArrayBuffer(12)),/valid GIF/)});
