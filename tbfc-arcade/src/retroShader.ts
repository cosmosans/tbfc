/** Original display-space effects. Scene sampling performs the output conversion exactly once. */
export const retroFragmentShader = /* glsl */`
  uniform sampler2D sceneTexture;
  uniform vec2 sourceSize, outputSize;
  uniform float mode, strength, trackingLine, scanlines, glow, curvature, vignette, mask, grain, bleed, softness, distortion, grid, precisionBits, dithering, palette, time;
  varying vec2 vUv;
  vec3 sampleScene(vec2 uv) {
    vec3 c = texture2D(sceneTexture, clamp(uv, 0.0, 1.0)).rgb;
    #ifdef TONE_MAPPING
      c = toneMapping(c);
    #endif
    return linearToOutputTexel(vec4(c, 1.0)).rgb;
  }
  float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float bayer(vec2 p) {
    vec2 a = mod(floor(p), 2.0), b = mod(floor(p / 2.0), 2.0);
    return (4.0 * (2.0*a.x + 3.0*a.y - 4.0*a.x*a.y) + (2.0*b.x + 3.0*b.y - 4.0*b.x*b.y) + .5) / 16.0 - .5;
  }
  void main() {
    vec2 uv = vUv;
    vec2 centered = uv * 2.0 - 1.0;
    // Inward mapping retains the complete pitch at the curved glass edge.
    uv = (centered * (1.0 + curvature * dot(centered, centered)) / (1.0 + 2.0*curvature) + 1.0) * .5;
    if (mode == 4.0) uv.x += sin(uv.y * 130.0 + time*.7) * distortion * .0008;
    vec2 pixel = 1.0 / sourceSize;
    vec3 c = sampleScene(uv);
    if (mode == 1.0 && glow > 0.0) {
      vec3 halo = sampleScene(uv + pixel*vec2(2.,0.)) + sampleScene(uv - pixel*vec2(2.,0.)) + sampleScene(uv + pixel*vec2(0.,2.)) + sampleScene(uv - pixel*vec2(0.,2.));
      c += max(halo*.25 - .65, 0.0) * glow;
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, 1.0 + .08*strength) * vec3(1.0 + .035*strength, 1.0, 1.0 - .025*strength);
    }
    if (mode == 4.0) {
      vec3 left = sampleScene(uv - vec2(pixel.x*(1.0 + bleed*3.0),0.));
      vec3 right = sampleScene(uv + vec2(pixel.x*(1.0 + bleed*3.0),0.));
      c = mix(c, (left + 2.0*c + right)*.25, softness);
      // Bleed colour much more than luminance, preserving the ball and silhouettes.
      vec3 chroma = vec3(left.r,c.g,right.b);
      float l = dot(c,vec3(.299,.587,.114));
      chroma += l - dot(chroma,vec3(.299,.587,.114));
      c = mix(c,chroma,bleed*.35);
      c = mix(c,vec3(l),.12*strength);
      c += (noise(floor(uv*sourceSize)+floor(time*12.0))-.5)*grain;
    }
    if (mode == 3.0) {
      float levels = exp2(precisionBits)-1.0;
      c = floor(clamp(c + bayer(uv*sourceSize)*dithering/levels,0.0,1.0)*levels+.5)/levels;
    }
    if (mode == 5.0) {
      float l = dot(c,vec3(.2126,.7152,.0722));
      float tone = floor(clamp(l + bayer(uv*sourceSize)*dithering*.12,0.0,.999)*4.0);
      vec3 a=vec3(.0941,.1725,.1255), b=vec3(.2588,.3569,.2118), d=vec3(.5412,.6510,.3608), e=vec3(.8314,.8745,.6118);
      if (palette == 1.0) { a=vec3(.12,.09,.06); b=vec3(.40,.26,.12); d=vec3(.73,.55,.27); e=vec3(1.,.89,.62); }
      if (palette == 2.0) { a=vec3(.09,.12,.17); b=vec3(.29,.35,.43); d=vec3(.60,.68,.75); e=vec3(.89,.94,.96); }
      c = tone < 1.0 ? a : tone < 2.0 ? b : tone < 3.0 ? d : e;
      vec2 cell = fract(uv*sourceSize);
      float fade = smoothstep(1.5,3.0,outputSize.y/sourceSize.y);
      c *= 1.0 - grid*fade*(1.0-smoothstep(.03,.15,min(cell.x,cell.y)));
    }
    // Output-pixel-aligned stripes cannot crawl with the world camera.
    float spacing = max(2.0, floor(outputSize.y / 360.0 + .5));
    float stripe = step(.5, fract(gl_FragCoord.y / spacing));
    c *= 1.0 - scanlines*stripe;
    if (mask > .5 && mode == 1.0) {
      float channel = mod(floor(gl_FragCoord.x),3.0);
      vec3 phosphor = channel < 1.0 ? vec3(1.,.94,.94) : channel < 2.0 ? vec3(.94,1.,.94) : vec3(.94,.94,1.);
      c *= mix(vec3(1.0),phosphor,strength);
    }
    // A soft 3%-height tracking band, travelling upward for four seconds
    // at the end of each 30-second cycle. Display UV keeps it on the glass.
    if (mode == 1.0 && trackingLine > 0.0) {
      float phase = mod(time, 30.0);
      float progress = clamp((phase - 26.0) / 4.0, 0.0, 1.0);
      float center = mix(-.04, 1.04, progress);
      float band = 1.0 - smoothstep(.008, .025, abs(vUv.y - center));
      c += c * band * trackingLine * .35;
    }
    c *= 1.0 - vignette*smoothstep(.25,1.4,dot(centered,centered));
    gl_FragColor = vec4(clamp(c,0.0,1.0),1.0);
  }
`;
