import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
function load(path){const code=buildSync({entryPoints:[path],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;const module={exports:{}};new Function('module','exports',code)(module,module.exports);return module.exports}
const {encodeSpriteGif}=load('tbfc-arcade/src/spriteGifExport.ts');
const {decodeSpriteGif}=load('tbfc-arcade/src/spriteGifImport.ts');
test('GIF export roundtrips exact pixels, transparency and opaque black without trails',()=>{const frames=[new Uint8ClampedArray([0,0,0,255,255,255,255,0]),new Uint8ClampedArray([0,0,0,0,243,87,22,255])];const bytes=encodeSpriteGif(frames,2,1,10);const result=decodeSpriteGif(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));assert.equal(result.frames.length,2);assert.deepEqual([...result.frames[0]],[0,0,0,255,0,0,0,0]);assert.deepEqual([...result.frames[1]],[...frames[1]]);assert.deepEqual(result.delays,[100,100])});
test('export keeps fully transparent frames and rejects incorrect dimensions',()=>{const bytes=encodeSpriteGif([new Uint8ClampedArray(16)],2,2,12);const result=decodeSpriteGif(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));assert.ok(result.frames[0].every(v=>v===0));assert.throws(()=>encodeSpriteGif([new Uint8ClampedArray(4)],2,2,12),/dimensions/) });

test('rotation GIF includes all eight distinct views while animation export keeps the chosen direction',()=>{
 const {gifExportRects}=load('tbfc-arcade/src/spriteGifExport.ts');
 const entry={frames:1,directions:8,rotation:true,reaction:false,dimensions:{cell:1,columns:8}};
 const rects=gifExportRects(entry,5);
 assert.deepEqual(rects.map(r=>[r.x,r.y]),Array.from({length:8},(_,i)=>[i,0]));
 const pixels=rects.map(r=>new Uint8ClampedArray([r.x*30,100,200,255]));
 const bytes=encodeSpriteGif(pixels,1,1,12);
 const decoded=decodeSpriteGif(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 assert.equal(decoded.frames.length,8);
 assert.deepEqual(decoded.frames.map(p=>p[0]),[0,30,60,90,120,150,180,210]);
 assert.deepEqual(gifExportRects({...entry,rotation:false,frames:3},5).map(r=>[r.x,r.y]),[[0,5],[1,5],[2,5]]);
 assert.deepEqual(gifExportRects({...entry,rotation:false,reaction:true,frames:10},0).at(-1),{x:1,y:1,w:1,h:1});
});
