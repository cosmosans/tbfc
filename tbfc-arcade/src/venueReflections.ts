import * as T from 'three'

/** Refresh a stationary reflection probe only when the venue lighting changes. */
export function venueReflections(scene:T.Scene,renderer:T.WebGLRenderer){
 let target:T.WebGLRenderTarget|undefined
 return ()=>{
  const previous=scene.environment
  scene.environment=null
  const normals=new Map<T.MeshStandardMaterial,T.Texture>()
  scene.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   for(const material of Array.isArray(node.material)?node.material:[node.material]){
    if(!(material instanceof T.MeshStandardMaterial)||!material.normalMap)continue
    // Tiny probe faces can produce invalid derivatives for fine normal maps.
    // Capture geometric normals and restore surface detail for the main view.
    normals.set(material,material.normalMap);material.normalMap=null;material.needsUpdate=true
   }
  })
  const generator=new T.PMREMGenerator(renderer)
  try{
   const next=generator.fromScene(scene,0,.1,200,{size:256,position:new T.Vector3(0,4,0)})
   // Venue cleanup disposes scene.environment; release its framebuffer too.
   next.texture.addEventListener('dispose',()=>next.dispose())
   target?.dispose();target=next;scene.environment=next.texture
  }catch(error){scene.environment=previous;throw error}
  finally{
   for(const [material,map] of normals){material.normalMap=map;material.needsUpdate=true}
   generator.dispose()
  }
 }
}
