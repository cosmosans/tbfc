import {StaticPeachRender} from './render-settings.js';
// Adapted from TBFC's display shader, with no Three.js or game dependency.
const fragment=`precision highp float;
uniform sampler2D sceneTexture;
uniform vec2 outputSize, sourceSize;
uniform float mode, strength, trackingLine, trackingPeriod, scanlines, scanSpacing, scanWidth, glow, curvature, vignette, mask, grain, bleed, softness, distortion, grid, colorBits, dithering, palette, warmth, time, pixelRatio;
varying vec2 vUv;
vec3 sampleScene(vec2 uv){return texture2D(sceneTexture,clamp(uv,0.,1.)).rgb;}
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float bayer(vec2 p){vec2 a=mod(floor(p),2.),b=mod(floor(p/2.),2.);return (4.*(2.*a.x+3.*a.y-4.*a.x*a.y)+(2.*b.x+3.*b.y-4.*b.x*b.y)+.5)/16.-.5;}
void main(){
 vec2 centered=vUv*2.-1.;
 vec2 uv=(centered*(1.+curvature*dot(centered,centered))/(1.+2.*curvature)+1.)*.5;
 uv.x+=sin(uv.y*130.+time*.7)*distortion*.0008;
 vec2 pixel=1./outputSize;
 vec3 c=sampleScene(uv);
 vec2 offset=vec2(pixel.x*(1.+bleed*6.)*pixelRatio,0.);
 vec3 left=sampleScene(uv-offset),right=sampleScene(uv+offset);
 c=mix(c,(left+2.*c+right)*.25,softness);
 vec3 chroma=vec3(left.r,c.g,right.b);float l=dot(c,vec3(.299,.587,.114));
 chroma+=l-dot(chroma,vec3(.299,.587,.114));c=mix(c,chroma,bleed*.35);
 vec2 radius=pixel*3.*pixelRatio;
 vec3 halo=(sampleScene(uv+vec2(radius.x,0.))+sampleScene(uv-vec2(radius.x,0.))+sampleScene(uv+vec2(0.,radius.y))+sampleScene(uv-vec2(0.,radius.y)))*.25;
 c+=max(halo-.4,0.)*glow;
 c*=vec3(1.+.06*warmth,1.,1.-.10*warmth);
 c+=(noise(floor(uv*outputSize)+floor(time*12.))-.5)*grain;
 if(mode==3.){float levels=exp2(colorBits)-1.;c=floor(clamp(c+bayer(uv*sourceSize)*dithering/levels,0.,1.)*levels+.5)/levels;}
 if(mode==5.){
  float tone=floor(clamp(dot(c,vec3(.2126,.7152,.0722))+bayer(uv*sourceSize)*dithering*.12,0.,.999)*4.);
  vec3 a=vec3(.0941,.1725,.1255),b=vec3(.2588,.3569,.2118),d=vec3(.5412,.6510,.3608),e=vec3(.8314,.8745,.6118);
  if(palette==1.){a=vec3(.12,.09,.06);b=vec3(.40,.26,.12);d=vec3(.73,.55,.27);e=vec3(1.,.89,.62);}
  if(palette==2.){a=vec3(.09,.12,.17);b=vec3(.29,.35,.43);d=vec3(.60,.68,.75);e=vec3(.89,.94,.96);}
  c=tone<1.?a:tone<2.?b:tone<3.?d:e;
 }
 vec2 cell=fract(uv*sourceSize);
 c*=1.-grid*(1.-smoothstep(.03,.15,min(cell.x,cell.y)));
 float stripe=step(1.-scanWidth,fract(gl_FragCoord.y/(scanSpacing*pixelRatio)));
 c*=1.-scanlines*stripe;
 float channel=mod(floor(gl_FragCoord.x/pixelRatio),3.);
 vec3 phosphor=channel<1.?vec3(1.,.86,.86):channel<2.?vec3(.86,1.,.86):vec3(.86,.86,1.);
 c*=mix(vec3(1.),phosphor,mask);
 float phase=mod(time,max(1.,trackingPeriod))/max(1.,trackingPeriod);
 float center=mix(-.04,1.04,phase);
 float band=1.-smoothstep(.008,.025,abs(vUv.y-center));c+=c*band*trackingLine*.35;
 c*=1.-vignette*smoothstep(.25,1.4,dot(centered,centered));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
function create(){
 const canvas=document.createElement('canvas');let gl,program,texture,locations;
 let failed=false;
 function initialize(){
  gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL unavailable');
  const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;};
  program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec2 position; varying vec2 vUv; void main(){vUv=(position+1.)*.5;gl_Position=vec4(position,0.,1.);}'));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);locations={};for(const key of [...Object.keys(StaticPeachRender.controls),'mode','strength','time','pixelRatio','outputSize','sourceSize'])locations[key]=gl.getUniformLocation(program,key==='precision'?'colorBits':key);
 }
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();failed=true;});
 canvas.addEventListener('webglcontextrestored',()=>{failed=false;program=null;});
 return {destroy(){gl?.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=canvas.height=1;},draw(source,target,e,time,ratio){
  const w=source.width,h=source.height;
  if(e.mode===0){target.drawImage(source,0,0);return true;}
  try{
   if(failed)throw Error('WebGL context unavailable');if(!program)initialize();
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.uniform2f(locations.outputSize,w,h);gl.uniform2f(locations.sourceSize,e.resolution*16/9,e.resolution);
   for(const key of Object.keys(StaticPeachRender.controls))gl.uniform1f(locations[key],e[key]);
   gl.uniform1f(locations.mode,e.mode);gl.uniform1f(locations.strength,e.strength);gl.uniform1f(locations.time,time/1000);gl.uniform1f(locations.pixelRatio,ratio);
   gl.drawArrays(gl.TRIANGLES,0,6);target.drawImage(canvas,0,0);return true;
  }catch(error){failed=true;target.drawImage(source,0,0);
   // Keep crisp text and scanlines available even without a GPU.
   target.save();target.fillStyle=`rgba(0,0,0,${Math.min(.8,e.scanlines)})`;for(let y=0;y<h;y+=e.scanSpacing*ratio)target.fillRect(0,y,w,e.scanSpacing*ratio*e.scanWidth);target.restore();return false;
  }
 }};
}
export const StaticPeachRenderer={create};
