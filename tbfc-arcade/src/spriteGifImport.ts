import {parseGIF,decompressFrames} from 'gifuct-js';
import type {ParsedFrame} from 'gifuct-js';
export type GifAnimation={width:number;height:number;frames:Uint8ClampedArray[];delays:number[]};
/** Composite partial GIF frames before exposing full transparent sprite frames. */
export function compositeGif(width:number,height:number,patches:ParsedFrame[],background:number[]=[0,0,0,0]):GifAnimation{
 let pixels=new Uint8ClampedArray(width*height*4);const frames:Uint8ClampedArray[]=[],delays:number[]=[];
 const fill=(left:number,top:number,w:number,h:number,color:number[])=>{for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++)pixels.set(color,(y*width+x)*4)};
 fill(0,0,width,height,background);
 for(const patch of patches){const {left,top,width:w,height:h}=patch.dims;
 if(left<0||top<0||left+w>width||top+h>height||patch.patch.length!==w*h*4)throw Error('GIF frame extends outside its canvas.');
 const before=pixels.slice();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const source=(y*w+x)*4,target=((top+y)*width+left+x)*4;if(patch.patch[source+3])pixels.set(patch.patch.subarray(source,source+4),target)}
 frames.push(pixels.slice());delays.push(patch.delay||100);
 if(patch.disposalType===2)fill(left,top,w,h,background);
 else if(patch.disposalType===3)pixels=before;
 }
 return {width,height,frames,delays};
}
export function decodeSpriteGif(buffer:ArrayBuffer):GifAnimation{
 if(buffer.byteLength>16*1024*1024)throw Error('Choose a GIF under 16 MB.');
 const signature=new TextDecoder().decode(buffer.slice(0,6));if(!['GIF87a','GIF89a'].includes(signature))throw Error('Choose a valid GIF file.');
 const gif=parseGIF(buffer),{width,height}=gif.lsd,images=gif.frames.filter(f=>'image' in f);
 if(!width||!height||width>1024||height>1024||!images.length||images.length>256||width*height*images.length>16*1024*1024)throw Error('GIF is too large. Use up to 256 sprite frames within a 1024px canvas.');
 for(const image of images){if('image' in image){const d=image.image.descriptor;if(d.width*d.height>width*height)throw Error('Invalid GIF frame dimensions.')}}
 const transparent=images.some(f=>'gce' in f&&f.gce?.extras.transparentColorGiven);
 const rgb=gif.gct?.[gif.lsd.backgroundColorIndex]??[0,0,0];
 return compositeGif(width,height,decompressFrames(gif,true),transparent?[0,0,0,0]:[...rgb,255]);
}
/** Keep game sheet layout unchanged; frame-count conversion is explicit in the UI. */
export function gifFrameIndices(gif:GifAnimation,count:number,resample:boolean):number[]{
 if(gif.frames.length===count)return Array.from({length:count},(_,i)=>i);
 if(!resample)throw Error(`This animation needs ${count} frames; the GIF has ${gif.frames.length}. Enable frame-count conversion or choose a matching GIF.`);
 const duration=gif.delays.reduce((sum,d)=>sum+d,0);
 return Array.from({length:count},(_,i)=>{let time=i*duration/count,index=0;while(index<gif.frames.length-1&&time>=gif.delays[index])time-=gif.delays[index++];return index});
}
