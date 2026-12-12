declare module 'gifenc' {
 export function GIFEncoder():{writeFrame(pixels:Uint8Array,width:number,height:number,options:{palette:number[][];transparent:boolean;transparentIndex:number;delay:number;repeat:number;dispose:number}):void;finish():void;bytes():Uint8Array};
 export function quantize(pixels:Uint8Array|Uint8ClampedArray,maxColors:number):number[][];
 export function applyPalette(pixels:Uint8Array|Uint8ClampedArray,palette:number[][]):Uint8Array;
}
