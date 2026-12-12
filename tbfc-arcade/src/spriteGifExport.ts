/// <reference path="./gifenc.d.ts" />
import {GIFEncoder,quantize,applyPalette} from 'gifenc';
/** Rotation sheets store their sequence across views, rather than animation columns. */
export function gifExportRects(entry:{frames:number;directions:number;rotation:boolean;reaction:boolean;dimensions:{cell:number;columns:number}},direction:number){
 const {cell,columns}=entry.dimensions;
 return Array.from({length:entry.rotation?entry.directions:entry.frames},(_,i)=>({
  x:(entry.reaction?i%columns:i)*cell,
  y:(entry.reaction?Math.floor(i/columns):entry.rotation?0:direction)*cell,
  w:cell,h:cell,
 }));
}
/** Preserve exact sprite colors whenever they fit GIF's per-frame palette. */
export function encodeSpriteGif(frames:Uint8ClampedArray[],width:number,height:number,fps:number):Uint8Array{
 if(!frames.length||!width||!height||!Number.isFinite(fps)||fps<1||fps>60)throw Error('Invalid animation export settings.');
 const gif=GIFEncoder();
 frames.forEach((pixels,frame)=>{
  if(pixels.length!==width*height*4)throw Error('Frame dimensions do not match.');
  const colors=new Map<number,number>();const palette:number[][]=[[0,0,0]],indices=new Uint8Array(width*height);
  for(let i=0;i<indices.length;i++){const p=i*4;if(pixels[p+3]<128)continue;const key=(pixels[p]<<16)|(pixels[p+1]<<8)|pixels[p+2];let index=colors.get(key);if(index===undefined){index=palette.length;colors.set(key,index);palette.push([pixels[p],pixels[p+1],pixels[p+2]])}if(index<256)indices[i]=index}
  let table=palette;
  if(palette.length>256){const reduced=quantize(pixels,255),mapped=applyPalette(pixels,reduced);table=[[0,0,0],...reduced];for(let i=0;i<indices.length;i++)indices[i]=pixels[i*4+3]<128?0:mapped[i]+1}
  if(table.length===1)table.push([0,0,0]);
  const delay=10*(Math.round((frame+1)*100/fps)-Math.round(frame*100/fps));
  gif.writeFrame(indices,width,height,{palette:table,transparent:true,transparentIndex:0,delay,repeat:0,dispose:2});
 });
 gif.finish();return gif.bytes();
}
