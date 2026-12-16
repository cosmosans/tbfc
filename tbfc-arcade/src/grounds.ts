import {homeBoard} from './homeBoard'
import {stadiumBranding} from './stadiumBranding'
import type {Club} from './opponentSquads'
import {schoolLighting} from './schoolLighting'
import {matchSky} from './matchSky'
import type {MatchSettings} from './matchSettings'
import { boardX, boardZ, boardHeight, boardThickness } from './perimeter'
import * as T from 'three'
import millUrl from '../art/stadiums/cotton-mill-lofts.glb?url'
import topDeckUrl from '../art/stadiums/the-top-deck.glb?url'
import {topDeckBallFloor} from './topDeckSurface'
import {trainMetal} from './trainMetal'
import westEndPart1 from '../art/stadiums/deploy-parts/stationsoccer-west-end.1.part?url'
import westEndPart2 from '../art/stadiums/deploy-parts/stationsoccer-west-end.2.part?url'
import westEndPart3 from '../art/stadiums/deploy-parts/stationsoccer-west-end.3.part?url'
import westEndPart4 from '../art/stadiums/deploy-parts/stationsoccer-west-end.4.part?url'
import westEndPart5 from '../art/stadiums/deploy-parts/stationsoccer-west-end.5.part?url'
import {loadSplitGlb} from './loadSplitGlb'
import diamondUrl from '../art/stadiums/southside-diamond.glb?url'
import parkPart1 from '../art/stadiums/deploy-parts/candler-park.1.part?url'
import parkPart2 from '../art/stadiums/deploy-parts/candler-park.2.part?url'
import parkPart3 from '../art/stadiums/deploy-parts/candler-park.3.part?url'
import parkPart4 from '../art/stadiums/deploy-parts/candler-park.4.part?url'
import schoolGroundUrl from '../art/stadiums/high-school-track.glb?url'
import turfUrl from './art/ground/grass.jpg?url'

export async function buildGrounds(scene:T.Scene, renderer:T.WebGLRenderer,settings:MatchSettings,homeClub:Club|null,venue:'standard'|'school'|'eastside'|'southside'|'westend'|'topdeck'|'mill'|'gulch'='standard',awayClub?:Club,trainSound=true,options:{environmentOnly?:boolean}={}) {
  if(options.environmentOnly){homeClub=null;awayClub=undefined}
  const schoolGround=venue!=='standard',eastside=venue==='eastside'
  const night=settings.time==='Night',evening=settings.time==='Evening'
  const overcast=settings.weather!=='Sun'
  const fill=new T.HemisphereLight(night?0xadcaff:evening?0xffd9b9:0xfff9e8,0x899478,night?.75:1.65)
  scene.add(fill)
  const sun=new T.DirectionalLight(night?0xccddff:evening?0xffac70:0xffe5b1,(night?.7:1.9)*(overcast?.48:1))
  sun.position.set(27,evening?5:night?11:24,-16)
  const {updateWeather:updateSky,setSkyTime}=matchSky(scene,settings,sun,venue==='topdeck',venue==='mill')
  let updateFlags:((dt:number)=>void)|void
  const updateWeather=(dt:number)=>{updateSky(dt);if(typeof updateFlags === "function")updateFlags(dt)}
  if(!schoolGround&&(night||evening)){
   for(const x of [-22,22]){
    const lamp=new T.PointLight(0xe8f3ff,night?230:100,90,1.4)
    lamp.position.set(x,8.6,-19.4);scene.add(lamp)
    const glow=new T.Mesh(new T.PlaneGeometry(1.5,.26),new T.MeshBasicMaterial({color:0xfffce0,side:T.DoubleSide}))
    glow.position.set(x,8.58,-19.43);scene.add(glow)
   }
  }
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:32,bottom:-32,near:1,far:108})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.025
  scene.add(sun)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  // Only the permanent structures cast these shadows.
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true

  if(venue==='gulch'){
    const gulch=await (await import('./gulch')).buildGulch(scene,renderer,settings,fill,sun,setSkyTime,homeClub,awayClub)
    return {updateTrain:null,updateWeather:(dt:number)=>{updateWeather(dt);gulch.update(dt)},setSchoolNight:gulch.setNight,advanceStadiumBall:null}
  }

  if(schoolGround){
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
    const school=venue==='westend'
      ? await loadSplitGlb([westEndPart1,westEndPart2,westEndPart3,westEndPart4,westEndPart5])
      : eastside ? await loadSplitGlb([parkPart1,parkPart2,parkPart3,parkPart4])
      : await new GLTFLoader().loadAsync(venue==='mill'?millUrl:venue==='topdeck'?topDeckUrl:venue==='southside'?diamondUrl:schoolGroundUrl)
    school.scene.traverse(object=>{
      if(!(object instanceof T.Mesh))return
      object.receiveShadow=true
      object.castShadow=true
      if(eastside){
        for(const material of Array.isArray(object.material)?object.material:[object.material]){
          if(!(material instanceof T.MeshStandardMaterial))continue
          // Keep authored textures and a restrained environmental sheen.
          material.envMapIntensity=.2
          if(material.name==='Silver'||material.name.startsWith('Hardware • galvanized')){
            material.metalness=.45
            material.roughness=Math.max(.32,material.roughness)
          }
          for(const texture of [material.map,material.normalMap,material.roughnessMap,material.metalnessMap]){
            if(texture)texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
          }
        }
      }
      if(venue==='westend'){
        for(const material of Array.isArray(object.material)?object.material:[object.material]){
          if(!(material instanceof T.MeshStandardMaterial))continue
          trainMetal(material)
          for(const texture of [material.map,material.normalMap,material.roughnessMap,material.metalnessMap]){
            if(texture)texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
          }
        }
      }
      if(options.environmentOnly){
        // Authored team banners also exist inside the environment models.
        // Hide their material slots without hiding adjacent fences or buildings.
        for(const material of Array.isArray(object.material)?object.material:[object.material]){
          if(material.name.startsWith('Supporters print')||material.name==='Goal Dancers scarlet')material.visible=false
        }
      }
      if(venue==='mill' && object.material instanceof T.MeshStandardMaterial && object.material.name==='Mill floor • polished concrete'){
        const {map,roughnessMap}=object.material
        for(const texture of [map,roughnessMap]){
          if(!texture)continue
          // The slab UVs span the whole building. Mirror the bake at each tile edge.
          texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
          texture.repeat.set(4,4)
          texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
          texture.needsUpdate=true
        }
      }
      if(venue==='southside' && object.material instanceof T.MeshStandardMaterial){
        const material=object.material
        // The ballpark uses direct and hemisphere light. Brushed metal keeps a
        // diffuse silver body in shade and catches highlights without a reflection pass.
        if(material.name==='Polished Chrome Metal' || material.name.startsWith('Polished Chrome Metal_')){
          material.color.setHex(0xc1c8cc)
          material.map=null
          material.normalMap=null
          material.metalnessMap=null
          material.roughnessMap=null
          material.metalness=.32
          material.roughness=.32
        }else if(material.name.startsWith('Hardware • galvanized')){
          material.color.setHex(0xb5bfc2)
          material.metalness=.22
          material.roughness=.43
        }
      }
    })
    scene.add(school.scene)
    if(venue==='topdeck'||venue==='westend')(await import('./urbanTrees')).urbanTrees(scene,venue)
    if(homeClub)updateFlags=await stadiumBranding(scene,homeClub,venue,school.scene)
    if(venue==='mill'){
      if(homeClub&&awayClub)await stadiumBranding(scene,awayClub,venue,school.scene,'away')
      const mill=(await import('./cottonMill')).cottonMill(scene,school.scene,settings,fill,sun,setSkyTime)
      return {millLights:mill.lightBays,updateTrain:null,setSchoolNight:mill.setSchoolNight,advanceStadiumBall:null,
        updateWeather:(dt:number)=>{updateWeather(dt);mill.update(dt)}}
    }
    const {stadiumBallPhysics}=await import('./stadiumCollision')
    const street=venue==='topdeck'?(await import('./topDeckTraffic')).topDeckTraffic(scene,settings.time):null
    const setLighting=schoolLighting(scene,school.scene,renderer,fill,sun,setSkyTime,venue)
    if(night||venue==='topdeck'&&evening)setLighting.setNight(night)
    const refreshReflections=(venue==='westend'||eastside)?(await import('./venueReflections')).venueReflections(scene,renderer):null
    refreshReflections?.()
    const setSchoolNight=(on:boolean)=>{setLighting.setNight(on);street?.setTime(on?'Night':'Evening');refreshReflections?.()}
    const neighborhood=eastside?await (await import('./eastsideCrowd')).eastsideStreetLife(scene,school.scene,homeClub,!options.environmentOnly):null
    const traffic=neighborhood?.update??street?.update
    const updateTrain=venue==='westend'?await (await import('./westEndTrain')).westEndTrain(scene,school.scene,trainSound):null
    return {updateTrain,introCar:neighborhood?.introCar,schoolLights:venue==='school'?setLighting:undefined,updateWeather:traffic?(dt:number)=>{updateWeather(dt);traffic(dt)}:updateWeather,setSchoolNight,advanceStadiumBall:stadiumBallPhysics(school.scene,venue==='topdeck'?topDeckBallFloor:undefined)}
  }

  const loader=new T.TextureLoader()
  const [grass,opponentMap]=await Promise.all([loader.loadAsync(turfUrl),homeClub?homeBoard(loader,homeClub):Promise.resolve(null)])
  if(homeClub)updateFlags=await stadiumBranding(scene,homeClub,venue)
  grass.colorSpace=T.SRGBColorSpace
  grass.wrapS=grass.wrapT=T.MirroredRepeatWrapping
  grass.repeat.set(7,6)
  grass.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const surface=(w:number,h:number,x:number,y:number,z:number,mat:T.Material)=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat)
    mesh.rotation.x=-Math.PI/2
    mesh.position.set(x,y,z)
    mesh.receiveShadow=true
    scene.add(mesh)
    return mesh
  }
  const lawn=grass.clone()
  lawn.repeat.set(28,21)
  surface(160,100,0,-.055,0,new T.MeshStandardMaterial({map:lawn,color:0x99aa8b,roughness:1}))
  surface(42,24,0,0,0,new T.MeshStandardMaterial({map:grass,color:settings.weather==='Snow'?0xe0ece0:0xc4e0b0,roughness:settings.weather==='Rain'?.90:1,bumpMap:settings.weather==='Rain'?grass:null,bumpScale:.018}))
  const beams:T.Matrix4[]=[], colors:T.Color[]=[]
  const place=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,rx=0)=>{
    const obj=new T.Object3D()
    obj.position.set(x,y,z);obj.rotation.x=rx;obj.scale.set(w,h,d);obj.updateMatrix()
    beams.push(obj.matrix);colors.push(new T.Color(color))
  }
  // Service walk and galvanized grandstands. Gaps between sections are access aisles.
  place(0,0,-17,66,.08,5.9,0xa29c8b)
  for(const x of [-26,-17,-8,8,17,26]){
    for(let row=0;row<4;row++){
      const z=-15.7-row*.8,y=.52+row*.39
      place(x,y,z,7.7,.11,.42,0xb9c3bd)
      place(x,y-.20,z+.36,7.7,.075,.47,0x919a94)
      for(const dx of [-3.5,0,3.5])place(x+dx,y/2,z,.085,y,.09,0x586561)
    }
    for(const dx of [-3.65,0,3.65])place(x+dx,1.55,-18.4,.065,3.05,.065,0x66716a)
    for(const y of [2.28,2.97])place(x,y,-18.4,7.5,.065,.065,0xaab2a9)
  }
  if(opponentMap){
    opponentMap.colorSpace=T.SRGBColorSpace
    opponentMap.anisotropy=grass.anisotropy
  }
  const boardMaterial=new T.MeshBasicMaterial({map:opponentMap,color:opponentMap?0xffffff:0x302d25})
  for(const end of [false,true]){
    const halfLength=end?boardZ:boardX
    const count=Math.ceil(2*halfLength/6.8),width=2*halfLength/count
    const panel=new T.PlaneGeometry(width-.045,boardHeight-.07)
    for(const sign of [-1,1]){
      const wall=(end?boardX:boardZ)+boardThickness/2
      for(let i=0;i<count;i++){
        const along=-halfLength+(i+.5)*width
        const x=end?sign*wall:along,z=end?along:sign*wall
        place(x,boardHeight/2,z,end?boardThickness:width,boardHeight,end?width:boardThickness,0xb9b7a8)
        // Print each side so both the sideline and end cameras see a readable board.
        for(const normal of [-1,1]){
          const face=new T.Mesh(panel,boardMaterial)
          const offset=normal*(boardThickness/2+.004)
          face.position.set(x+(end?offset:0),boardHeight/2,z+(end?0:offset))
          face.rotation.y=end?normal*Math.PI/2:normal<0?Math.PI:0
          scene.add(face)
        }
      }
    }
  }
  for(const x of [-22,22]){
    place(x,4.2,-19.6,.14,8.4,.14,0x858c80)
    place(x,8.4,-19.6,1.7,.09,.13,0x6d766e)
    for(const dx of [-.55,0,.55]){
      place(x+dx,8.58,-19.62,.47,.32,.25,0x495450)
      place(x+dx,8.57,-19.48,.40,.24,.035,0xffefcd)
    }
  }
  const structures=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.76,metalness:.23}),beams.length)
  beams.forEach((m,i)=>{structures.setMatrixAt(i,m);structures.setColorAt(i,colors[i])})
  structures.castShadow=structures.receiveShadow=true
  scene.add(structures)
  return {updateTrain:null,updateWeather,setSchoolNight:null,advanceStadiumBall:null}
}
