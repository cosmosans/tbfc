const cache=new WeakMap<object,Map<string,number[][]>>()

/** Transparent pixels below the visible sprite in each sheet cell. */
export function spriteGroundPadding(image:CanvasImageSource&{width:number;height:number},columns:number,rows:number,row:number,column:number,baseline=false):number{
 if(!image||!columns||!rows)return 2
 let sheets=cache.get(image)
 if(!sheets){sheets=new Map();cache.set(image,sheets)}
 const key=`${columns}x${rows}`
 let pads=sheets.get(key)
 if(!pads){
  const width=image.width/columns,height=image.height/rows
  if(!Number.isInteger(width)||!Number.isInteger(height))return 2
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
  const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return 2
  try{context.drawImage(image,0,0);const pixels=context.getImageData(0,0,canvas.width,canvas.height).data
   pads=Array.from({length:rows},(_,r)=>Array.from({length:columns},(_,c)=>{
    for(let y=height-1;y>=0;y--)for(let x=0;x<width;x++)if(pixels[(((r*height+y)*canvas.width+c*width+x)*4)+3]>24)return height-y-1
    return 2
   }))
   sheets.set(key,pads)
  }catch{return 2}
 }
 return pads[Math.min(row,pads.length-1)]?.[baseline?0:Math.min(column,columns-1)]??2
}

type SheetImage = CanvasImageSource & {width:number;height:number}
const standingHeights = new WeakMap<SheetImage,number>()

// Read the first south-facing pose once. Measuring each animated frame would
// stretch crouches and shrink jumps, raised arms, and costume effects.
function standingHeight(image:SheetImage, cell:number):number {
  const cached=standingHeights.get(image)
  if(cached!==undefined)return cached
  let height=0
  if(Number.isInteger(cell) && cell>0 && cell<=image.width && cell<=image.height){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=cell
    const ctx=canvas.getContext('2d')
    if(ctx)try{
      ctx.drawImage(image,0,0,cell,cell,0,0,cell,cell)
      const data=ctx.getImageData(0,0,cell,cell).data
      let top=cell,bottom=-1
      for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
        if(data[(y*cell+x)*4+3]<=24)continue
        top=Math.min(top,y)
        bottom=y
        break
      }
      height=Math.max(0,bottom-top+1)
    }catch{ /* Unreadable textures use normal gameplay pixel scale. */ }
  }
  standingHeights.set(image,height)
  return height
}

export function celebrationSize(base:number,cell:number,idle:SheetImage,reference:SheetImage,referenceCell:number):number {
  const normal=standingHeight(idle,idle.height)
  const pose=standingHeight(reference,referenceCell)
  const ratio=normal && pose ? normal/pose : 1
  return base*cell/48*(ratio>=0.75 && ratio<=2 ? ratio : 1)
}
