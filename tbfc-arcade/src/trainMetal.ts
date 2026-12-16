import * as T from 'three'

/** Favor brushed-metal sheen over mirror-like reflections of the pitch and sky. */
export function trainMetal(material:T.MeshStandardMaterial){
 if(material.name!=='Brushed Aluminum')return
 // A diffuse contribution keeps the authored silver visible on every face.
 // Preserve the source color, brushed normal, and roughness maps for detail.
 material.metalness=.45
 material.envMapIntensity=.12
 // A small neutral fill keeps shaded roof panels reading as silver at night.
 material.emissive.setHex(0xb8babe)
 material.emissiveIntensity=.12
}
