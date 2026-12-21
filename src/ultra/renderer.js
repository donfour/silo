import { compile, uploadLighting } from './extreme/index.js'
import { appleMobile, materialArray } from './mobile.js'
import { sectionBaker, partition, visibility } from './cinematic/sections.js'
import { section, sectionGLSL } from './cinematic/section.js'
import { graphics } from './quality.js'
import { parts, typeOnBoard, setBack, circuitOutput } from './cinematic/modules.js'
import TRANSPORT from './cinematic/transport.glsl?raw'
import FIXTURES from './cinematic/fixtures.glsl?raw'
import PIERS from './cinematic/piers.glsl?raw'
import { Walker } from './photo/walk.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import VERT from './v.glsl?raw'
import AGE from './photo/age.glsl?raw'
import ULTRA from './ultra.frag?raw'

export function start(payload) {
  const mobile = !!payload.mobile
  const { gl } = payload
  const canvas = gl.canvas
  const apple = appleMobile(navigator)
  function bitmap(blob) {
    return createImageBitmap(blob, { colorSpaceConversion: 'none' })
  }
  // Post-processing and render targets
  let extreme = null,
    previous = null,
    phase = 0,
    jitter = [0, 0]
  const offsets = [
    [0, 0],
    [-0.5, 0.33],
    [0.5, -0.77],
    [-0.75, -0.11],
    [0.25, 0.56],
    [-0.25, -0.56],
    [0.75, 0.11],
    [0.0, 0.66],
  ]
  function invalidateHistory() {
    previous = null
    phase = 0
  }
  const bayStart = 4,
    legend = bayStart + 3,
    soffit = legend + 61,
    covers = soffit + 1,
    risers = covers + 1,
    crown = risers + 2,
    castings = crown + 2
  // Reuse the embossed figures in the two- or three-character positions.
  // This keeps the remaining 111 floor labels out of the download.
  function addSections(raw) {
    let section = 0
    for (let offset = 0; offset < raw.byteLength; section++) {
      const [size, count] = new Uint32Array(raw, offset, 2)
      offset += 8
      const data = new Uint8Array(raw, offset, size)
      const indices = new Uint32Array(raw, offset + size, count)
      const store = (vertices, bounds) =>
        sets.push({ lod: [packed(vertices, indices, [[0, count, ...bounds]])] })
      const board = [-4.25, -1.62, 1.42, 4.25, 1.62, 3.15]
      if (section === 16 || section === 17) {
        setBack(data)
      }
      if (section === 3) typeOnBoard(data)
      if (section < 3) store(data, [16.65, -1.25, -0.5, 17.7, 1.25, 4.94])
      else if (section === 3) store(data, board)
      else if (section >= 18) store(data, [-22.25, -22.25, -3.05, 22.25, 22.25, 2.85])
      else if (section >= 16) store(data, [10.8, 4.89, -0.54, 17.92, 11.61, 5.09])
      else if (section === 14) store(data, [-1.55, -2.73, -0.71, 8.02, 8.02, 4.6])
      else if (section === 15) store(data, [-19.46, -19.46, -0.87, 19.46, 19.46, -0.75])
      else {
        for (const [dx, scale] of [
          [0, 1],
          [-0.21, 1],
          [0.21, 1],
          [-0.29, 0.69],
          [0, 0.69],
          [0.29, 0.69],
        ]) {
          const copy = data.slice()
          const v = new Int16Array(copy.buffer)
          for (let i = 0; i < v.length; i += 10) {
            const center = Math.sign(v[i]) * 1.01 * 1300
            v[i + 1] = Math.round(center + (v[i + 1] - center) * scale + Math.sign(v[i]) * dx * 1300)
          }
          typeOnBoard(copy)
          store(copy, board)
        }
      }
      offset += size + count * 4
    }
    if (section !== 20) throw Error('Incomplete gallery mesh')
  }
  async function loadExtreme() {
    const { lighting } = payload
    await uploadLighting(gl, mobile, lighting)
    payload.ready(7)
    const returns = await lighting.returns()
    const raw = await new Response(
      returns.stream().pipeThrough(new DecompressionStream('gzip')),
    ).arrayBuffer()
    const map = await createImageBitmap(await lighting.light(), { colorSpaceConversion: 'none' })
    addSections(raw)
    sets.push(...(await parts(packed, await lighting.joinery())))
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    map.close()
    gl.activeTexture(gl.TEXTURE0)
  }
  let film = null,
    targets = null,
    MS = 0
  const QUAD = `#version 300 es
out vec2 at;
void main(){
 at=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(at*2.-1.,0.,1.);
}`
  const HEADER = `#version 300 es
precision highp float;
precision highp sampler3D;
precision highp sampler2D;
in vec2 at;
out vec4 result;
uniform sampler2D frame,zbuf,glow;
uniform sampler3D grade;
uniform vec2 px;
uniform float lens;
uniform bool ms,ultra;
vec3 lin(vec3 a){a*=a;return a*a*16.;}
`
  const FLARE =
    HEADER +
    `
uniform vec4 lamps[10],rings[14];
uniform vec2 angle;
uniform vec3 up;
void main(){
 vec3 l=vec3(0.);
 for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2){
  vec3 a=lin(texture(frame,at+vec2(x,y)*px).rgb);
  l+=max(a-.84,0.);
 }
 vec3 dir=normalize(vec3((2.*at-1.)/angle,1.));
 float stop=.13/((1.0010839-texture(zbuf,at).r)*dir.z);
 float scatter=0.;
 for(int i=0;i<10;i++){
  vec3 p=lamps[i].xyz;
  vec3 d=p-dir*dot(dir,p);
  vec3 v=up-dot(up,dir)*dir;
  vec3 near=p+up*clamp(-dot(v,d)/max(.05,dot(v,v)),-.58,.58);
  float along=dot(near,dir);
  vec3 h=near-dir*along;
  float access=smoothstep(-1.15,.6,stop-along)*smoothstep(.02,1.7,along);
  float f=1./(1.+dot(h,h)*3.1);
  scatter+=lamps[i].w*access*f*f;
 }
 if(ultra){
  // Integral of distance-attenuated single scattering over the visible ray segment.
  float sum=0.;
  for(int i=0;i<14;i++){
   vec3 p=rings[i].xyz;
   float center=dot(p,dir);
   vec3 delta=p-dir*center;
   float radial=sqrt(.76+dot(delta,delta));
   float arc=atan((stop-center)/radial)+atan(center/radial);
   float fade=smoothstep(-2.,.9,stop-center)*smoothstep(.15,2.,center);
   sum+=rings[i].w*arc*fade/(radial*radial+.035*max(0.,center));
  }
  result=vec4(sqrt(l*.017)+vec3(.111,.088,.061)*scatter+vec3(.032,.026,.019)*sum,1.);
 }else result=vec4(sqrt(l*.022)+vec3(.13,.102,.074)*scatter,1.);
}`
  const SPREAD =
    HEADER +
    `
void main(){
 vec3 x=texture(glow,at).rgb*.20;
 for(int j=1;j<6;j++){
  vec2 k=vec2((float(j)*1.72-.54)*px.x,0);
  x+=(texture(glow,at+k).rgb+texture(glow,at-k).rgb)*.237*exp(-.178*float(j*j));
 }
 result=vec4(x,1.);
}`
  const STOCK =
    HEADER +
    `
float depth(vec2 v){return .13/(1.0010839-texture(zbuf,v).r);}
uniform vec3 eye;
// EXTREME_COMBINE
float occlusion(float z){
 if(z>31.)return 1.;
 vec2 stepPx=vec2(1.,0.);
 float cap=clamp(lens*.21/z,2.,30.);
 float o=0.;
 for(int i=0;i<7;i++){
  float q=(.125+.131*float(i))*cap;
  vec2 u=px*q*stepPx;
  vec2 diff=z-vec2(depth(at-u),depth(at+u));
  float f=max(.015,q*z/lens);
  vec2 w=smoothstep(vec2(.002),vec2(f*.7),diff)*(1.-smoothstep(vec2(.035),vec2(.28),diff));
  // Opposed taps reject the self-shadow of a tilted flat plane.
  float side=smoothstep(-.13,.39,(diff.x+diff.y)/f);
  o+=max(w.x,w.y)*side;
  stepPx=mat2(-.73737,.67549,-.67549,-.73737)*stepPx;
 }
 if(!ultra)return 1.-.47*o/7.;
 float contact=0.;
 for(int i=0;i<5;i++){
  float q=clamp(lens*.059/z,1.5,14.)*(.33+.165*float(i));
  vec2 u=px*q*stepPx;
  vec2 diff=z-vec2(depth(at-u),depth(at+u));
  float f=max(.003,q*z/lens);
  vec2 w=smoothstep(vec2(.0015),vec2(max(.003,f*.81)),diff)*(1.-smoothstep(vec2(.04),vec2(.15),diff));
  contact+=max(w.x,w.y)*smoothstep(-.17,.5,(diff.x+diff.y)/f);
  stepPx=mat2(-.73737,.67549,-.67549,-.73737)*stepPx;
 }
 return (1.-.58*o/7.)*(1.-.28*contact/5.);
}
vec3 soften(vec3 c){
 vec3 a=texture(frame,at-vec2(px.x,0)).rgb,b=texture(frame,at+vec2(px.x,0)).rgb;
 vec3 u=texture(frame,at-vec2(0,px.y)).rgb,v=texture(frame,at+vec2(0,px.y)).rgb;
 vec2 d=vec2(a.g-b.g,u.g-v.g);
 float contrast=length(d);
 if(ultra){
  // Low-pass the isolated peaks that occur on thin curved metal and subpixel grilles.
  vec3 src=(a+b+u+v)*.25;
  // Restrict isolated coverage errors at T-junctions without softening a real continuous edge.
  vec3 low=min(min(a,b),min(u,v)), high=max(max(a,b),max(u,v));
  float same=1.-smoothstep(.014,.052,max(high.r-low.r,high.g-low.g));
  vec3 bound=clamp(c,low-.006,high+.012);
  c=mix(c,bound,same*.95);
  float peak=abs(c.g-src.g);
  // Temporal accumulation already filters subpixel detail. Keep the formwork
  // pores and the fine patina on metal, except at isolated high-contrast peaks.
  float spread=smoothstep(2.,13.,depth(at));
  c=mix(c,src,.125+.23*spread+.11*smoothstep(.035,.14,peak));
 }
 if(contrast<.041)return c;
 vec2 j=vec2(d.y,-d.x)*px/contrast;
 vec3 crossLine=(texture(frame,at-j*.69).rgb+texture(frame,at+j*.69).rgb)*.5;
 return mix(c,crossLine,(ultra?(ms?.348:.61):(ms?.23:.63))*smoothstep(.041,.139,contrast));
}
void main(){
 vec3 a=soften(texture(frame,at).rgb);
 float z=depth(at);
 vec3 rgb=composite(lin(a),z);
 // The upper galleries disappear into a naturally lit ventilation well. Only
 // integrate this component beyond the nearby runs of concrete.
 vec3 ray=normalize(axes*vec3((2.*at-1.-jitter)/angle,1.));
 float shaft=smoothstep(.72,1.,ray.z)*smoothstep(151.,240.,z);
 rgb=mix(rgb,vec3(.033,.029,.024)+vec3(.206,.161,.133)*pow(max(0.,ray.z),1450.),shaft*.29);
 vec3 haze=texture(glow,at).rgb*.2;
 for(int j=1;j<6;j++){
  vec2 k=vec2(0,(float(j)*1.72-.54)*px.y*4.);
  haze+=(texture(glow,at+k).rgb+texture(glow,at-k).rgb)*.237*exp(-.178*float(j*j));
 }
 vec3 mist=haze*sqrt(haze)*.69;
 rgb+=mist*vec3(1.,.854,.70);
 float distant=smoothstep(7.,35.,z);
 rgb*=1.-.075*distant;
 vec2 rad=at-.5;
 rgb*=1.-.77*pow(dot(rad,rad)*1.16,1.5);
 vec3 key=sqrt(sqrt(clamp(rgb*.0625,0.,1.)));
 vec3 c=texture(grade,(key*47.+.5)/48.).rgb;
 c+=haze*vec3(.062,.048,.039);
 c=mix(c,vec3(dot(c,vec3(.29,.58,.13))),.055);
 float dust=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 // Thin-lens circle of confusion on a 36 mm film gate, f/2.8, focused
 // at 6 m. Keep the near field readable while walking. Sample the pupil
 // in linear radiance, rejecting intrusive objects on the camera side.
 float field=dot(rad,rad);
 float focal=.018*angle.x;
 float coc=focal*focal*abs(1./max(.55,z)-1./6.)/(5.6*.036);
 float radius=min(.0039,.00009+1.17*coc+field*field*.0097)/px.x;
 if(radius>.22){
   vec3 gather=vec3(0.);
   float total=0.;
   vec2 spin=vec2(.981,.194);
   for(int i=0;i<12;i++){
     vec2 offset=px*spin*radius*sqrt((float(i)+.5)/12.);
     float w=smoothstep(.68,.975,depth(at+offset)/max(.01,z));
     gather+=lin(texture(frame,at+offset).rgb)*w;
     total+=w;
     spin=mat2(-.737369,.67549,-.67549,-.737369)*spin;
   }
   vec3 exposure=gather/max(total,.1);
   vec3 lensKey=sqrt(sqrt(clamp(exposure*.0625,0.,1.)));
   vec3 blur=texture(grade,(lensKey*47.+.5)/48.).rgb;
   float weight=.71*smoothstep(.22,1.42,radius)*min(1.,total*.17);
   c=mix(c,blur,weight);
 }
 c+=haze*vec3(.077,.069,.053);
 // A gentle toe preserves separation in the darkest exposed surfaces.
 c+=vec3(.019,.021,.022)*(1.-smoothstep(.0,.17,c.g));
 float low=smoothstep(2.8,13.1,-eye.z);
 c+=mix(vec3(.012,.015,.016),vec3(.003,.001,0.),low)*(1.-smoothstep(.08,.41,c.g));
 c*=mix(vec3(.982,1.008,1.016),vec3(.984,.968,.923),low);
 c+=haze*vec3(.145,.117,.087);
 c=mix(c,vec3(dot(c,vec3(.21,.71,.08))),.071);
 // Keep a restrained grain floor in shadows after accumulation.
 vec3 seed=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
 seed+=dot(seed,seed.yzx+33.33);
 float silver=fract((seed.x+seed.y)*seed.z);
 result=temporal(c+(silver-.5)*.024,z);
}`
  // Submit all five programs before waiting on the driver. Only ask for
  // compile diagnostics on failure, as status queries can force a GPU sync.
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  async function link(vertex, fragment) {
    const pg = gl.createProgram()
    const stages = [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ].map(([type, code]) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, code)
      gl.compileShader(shader)
      gl.attachShader(pg, shader)
      gl.deleteShader(shader)
      return shader
    })
    gl.linkProgram(pg)
    if (parallel) {
      while (!gl.getProgramParameter(pg, parallel.COMPLETION_STATUS_KHR)) {
        if (gl.isContextLost()) throw Error('Graphics interrupted')
        await new Promise((resolve) => setTimeout(resolve, 10))
      }
    }
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) {
      throw Error([gl.getProgramInfoLog(pg), ...stages.map((sh) => gl.getShaderInfoLog(sh))].join('\n'))
    }
    return pg
  }
  async function pass(src) {
    const pg = await link(QUAD, src)
    gl.useProgram(pg)
    let get = (k) => gl.getUniformLocation(pg, k)
    for (let [k, i] of [
      ['frame', 4],
      ['zbuf', 5],
      ['glow', 6],
      ['grade', 3],
      ['rayImage', 0],
      ['surfaceMap', 1],
      ['history', 9],
      ['field', 14],
    ])
      gl.uniform1i(get(k), i)
    return {
      pg,
      axes: get('axes'),
      previousAxes: get('previousAxes'),
      previousLens: get('previousLens'),
      shift: get('shift'),
      eye: get('eye'),
      jitter: get('jitter'),
      phase: get('phase'),
      reuse: get('reuse'),
      lamps: get('lamps[0]'),
      up: get('up'),
      angle: get('angle'),
      px: get('px'),
      lens: get('lens'),
      ms: get('ms'),
      ultra: get('ultra'),
      rings: get('rings[0]'),
    }
  }
  function texSetup(t, filter = gl.LINEAR) {
    gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }
  function postProcessing() {
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture())
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, 48, 48, 48, 0, gl.RGB, gl.UNSIGNED_BYTE, payload.lut)
    texSetup(gl.TEXTURE_3D)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0)
    payload.lut = null
    const samples = (type) => gl.getInternalformatParameter(gl.RENDERBUFFER, type, gl.SAMPLES)
    const depth = samples(gl.DEPTH_COMPONENT24)
    MS = samples(gl.RGBA8).find((n) => n <= 4 && depth.includes(n)) || 0
  }
  function dropTargets() {
    invalidateHistory()
    if (!targets) return
    for (let [kind, handle] of targets.owned) gl['delete' + kind](handle)
    targets = null
  }
  function createTargets(w, h, samples) {
    if (targets && targets.w === w && targets.h === h && samples === targets.samples) return
    dropTargets()
    let owned = []
    function make(k) {
      let item = gl['create' + k]()
      owned.push([k, item])
      return item
    }
    function fb(w, h, depth = false, ms = 0) {
      const f = make('Framebuffer')
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      let obj = { f, w, h }
      const multi = depth
      for (let i = 0; i < 1 + depth + multi; i++) {
        let attach =
            i === 2 ? gl.COLOR_ATTACHMENT1 : i === 1 ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0,
          fmt = i === 1 ? gl.DEPTH_COMPONENT24 : gl.RGBA8
        if (ms) {
          const rb = make('Renderbuffer')
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb)
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, w, h)
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attach, gl.RENDERBUFFER, rb)
        } else {
          let t = make('Texture')
          gl.bindTexture(gl.TEXTURE_2D, t)
          gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h)
          texSetup(gl.TEXTURE_2D, i ? gl.NEAREST : gl.LINEAR)
          gl.framebufferTexture2D(gl.FRAMEBUFFER, attach, gl.TEXTURE_2D, t, 0)
          obj[i === 2 ? 'material' : i === 1 ? 'depth' : 'image'] = t
        }
      }
      if (multi) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('Framebuffer incomplete')
      return obj
    }
    gl.activeTexture(gl.TEXTURE4)
    targets = {
      w,
      h,
      samples,
      owned,
      ray: fb(w / 2, h / 2),
      history: [fb(w, h), fb(w, h)],
      main: fb(w, h, true),
      aa: samples ? fb(w, h, true, samples) : null,
      down: fb(w / 4, h / 4),
      blur: fb(w / 4, h / 4),
    }
    gl.activeTexture(gl.TEXTURE0)
  }
  function startStudio() {
    createTargets(canvas.width, canvas.height, quality.msaa ? MS : 0)
    jitter = [offsets[phase][0] / canvas.width, offsets[phase][1] / canvas.height]
    gl.bindFramebuffer(gl.FRAMEBUFFER, (targets.aa || targets.main).f)
  }
  // Resolve single-scattering near practical lights in view space.
  function practicals(pass) {
    const lights = [],
      f = Math.floor(pos[2] / 4.94)
    for (let k = f - 2; k <= f + 2; k++) {
      for (let j = 0; j < 6; j++) {
        const t = ((j % 3) * Math.PI * 2) / 9
        const a = (k * Math.PI * 2) / 3 + t + (j >= 3 ? Math.PI : 0)
        const z = k * 4.94 + 2.48 + 4.94 * Math.max(0, (t - 0.34247) / 1.40946)
        const lampR = 4.49 * section.core
        const v = [Math.cos(a) * lampR - pos[0], Math.sin(a) * lampR - pos[1], z - pos[2]]
        const d = dot(v, v)
        lights.push([d, dot(v, side), dot(v, sky), dot(v, fwd)])
      }
    }
    lights.sort((a, b) => a[0] - b[0])
    let lightset = []
    for (const [d, x, y, z] of lights.slice(0, 10))
      lightset.push(x, y, z, Math.max(0, 1 - d / Math.min(182, lights[10][0])))
    gl.uniform4fv(pass.lamps, lightset)
    if (pass.rings) {
      let all = []
      for (let k = f - 3; k <= f + 4; k++)
        for (let j = 0; j < 18; j++)
          if (j % 3 !== 1) {
            const t = ((j + 0.5) * Math.PI) / 9
            const p = [Math.cos(t) * 14.46 - pos[0], Math.sin(t) * 14.46 - pos[1], k * 4.94 - pos[2]],
              d = dot(p, p),
              forward = dot(fwd, p)
            if (forward > -0.5)
              all.push([d, dot(p, side), dot(p, sky), forward, circuitOutput(j * 2 + 1, k)])
          }
      all.sort((a, b) => a[0] - b[0])
      let limit = Math.min(725, all[14]?.[0] || 725),
        rings = new Float32Array(56)
      all
        .slice(0, 14)
        .forEach(([d, x, y, z, gain], i) =>
          rings.set([x, y, z, gain * Math.max(0, 1 - d / limit)], i * 4),
        )
      gl.uniform4fv(pass.rings, rings)
    }
    gl.uniform2f(pass.angle, sx, sy)
    gl.uniform3f(pass.up, side[2], sky[2], fwd[2])
  }
  function finishStudio() {
    const { w, h, main, aa, down, blur, ray, history } = targets
    if (aa) {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main.f)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE])
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.readBuffer(gl.COLOR_ATTACHMENT1)
      gl.drawBuffers([gl.NONE, gl.COLOR_ATTACHMENT1])
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [
        gl.COLOR_ATTACHMENT0,
        gl.COLOR_ATTACHMENT1,
        gl.DEPTH_ATTACHMENT,
      ])
    }
    const bind = (k, t) => {
      gl.activeTexture(gl.TEXTURE0 + k)
      gl.bindTexture(gl.TEXTURE_2D, t)
    }
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
    bind(4, main.image)
    bind(5, main.depth)
    const current = { axes: [...side, ...sky, ...fwd], pos: [...pos], lens: [sx, sy, ...jitter] }
    {
      const pass = extreme.trace
      gl.bindFramebuffer(gl.FRAMEBUFFER, ray.f)
      gl.viewport(0, 0, ray.w, ray.h)
      gl.useProgram(pass.pg)
      gl.uniformMatrix3fv(pass.axes, false, current.axes)
      gl.uniform3fv(pass.eye, pos)
      gl.uniform2fv(pass.jitter, jitter)
      gl.uniform1f(pass.phase, (phase * 0.618034) % 1)
      gl.uniform2f(pass.px, 1 / w, 1 / h)
      gl.uniform1f(pass.lens, w * sx * 0.5)
      practicals(pass)
      bind(1, main.material)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      bind(0, ray.image)
      bind(9, history[1].image)
    }
    const output = history[0]
    for (let [i, dest] of [down, blur, output].entries()) {
      const pass = i === 2 ? extreme.resolve : film[i]
      gl.bindFramebuffer(gl.FRAMEBUFFER, dest.f)
      gl.viewport(0, 0, dest.w, dest.h)
      gl.useProgram(pass.pg)
      gl.uniform1i(pass.ultra, true)
      if (i === 0) practicals(pass)
      if (i === 2) {
        gl.uniform3fv(pass.eye, pos)
        gl.uniformMatrix3fv(pass.axes, false, current.axes)
        gl.uniform2f(pass.angle, sx, sy)
        gl.uniform2fv(pass.jitter, jitter)
        gl.uniform1i(pass.reuse, !!previous)
        if (previous) {
          gl.uniformMatrix3fv(pass.previousAxes, false, previous.axes)
          gl.uniform3fv(pass.shift, add(pos, previous.pos, -1))
          gl.uniform4fv(pass.previousLens, previous.lens)
        }
      }
      gl.uniform2f(pass.px, (i === 1 ? 4 : 1) / w, (i === 1 ? 4 : 1) / h)
      gl.uniform1f(pass.lens, w * sx * 0.5)
      gl.uniform1i(pass.ms, !!aa)
      bind(6, i === 0 ? null : i === 1 ? down.image : blur.image)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    history.reverse()
    previous = current
    phase = (phase + 1) % offsets.length
    gl.activeTexture(gl.TEXTURE0)
    gl.enable(gl.DEPTH_TEST)
  }

  // Ultra textures and reflection probes
  async function ultraMaps() {
    const af = gl.getExtension('EXT_texture_filter_anisotropic')
    const { materials } = payload
    let astc = payload.astc
    async function array(index, name, w, h, aniso = 1) {
      const t = gl.TEXTURE_2D_ARRAY,
        probes = name === 'reflection',
        count = probes ? payload.reflection.length : 4,
        mip = 1 + Math.floor(Math.log2(Math.max(w, h)))
      gl.activeTexture(gl.TEXTURE0 + index)
      function configure() {
        gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        if (index === 11) gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        if (af && !software && aniso > 1)
          gl.texParameterf(
            t,
            af.TEXTURE_MAX_ANISOTROPY_EXT,
            Math.min(16, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
          )
      }
      if (astc && !probes) {
        const offset = name === 'ultra' ? 0 : 4
        try {
          await materialArray(gl, astc, (i) => materials.compressed(offset + i), w, configure)
          return
        } catch (error) {
          if (gl.isContextLost()) throw error
          console.warn('Using compact WebP materials', error)
          astc = null
          materials.fallback(offset)
        }
      }
      gl.bindTexture(t, gl.createTexture())
      gl.texStorage3D(t, mip, gl.RGBA8, w, h, count)
      configure()
      for (let i = 0; i < count; i++) {
        const image = await bitmap(probes ? payload.reflection[i] : await materials.webp())
        if (image.width !== w || image.height !== h) throw Error('Invalid ' + name + ' size')
        gl.texSubImage3D(t, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, image)
        image.close()
      }
      gl.generateMipmap(t)
    }
    const size = mobile ? 2048 : 4096
    await array(9, 'ultra', size, size, 4)
    await array(10, 'nrm', size / 2, size / 2, 4)
    await array(11, 'reflection', 640, 320)
    payload.reflection = []
    const tower = await bitmap(payload.tower)
    gl.activeTexture(gl.TEXTURE13)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, tower)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    tower.close()
    payload.tower = null
    gl.activeTexture(gl.TEXTURE0)
  }

  // Hardware for the stairs, lamps and bridges
  // A reusable assembly in the same local metric coordinate system as the Blender flight.
  // Turned profiles have individual end faces, chamfers and continuous normals around the axis.
  function fittings() {
    const p = [],
      idx = [],
      ranges = [],
      Z = [0, 0, 1],
      X = [1, 0, 0],
      Y = [0, 1, 0]
    const mul = (a, k) => a.map((x) => x * k),
      norm = (v) => mul(v, 1 / Math.max(1e-7, Math.hypot(...v)))
    const cross = (a, b) =>
      a.map((_, j) => a[(j + 1) % 3] * b[(j + 2) % 3] - a[(j + 2) % 3] * b[(j + 1) % 3])
    const r = (t) => [Math.cos(t), Math.sin(t), 0],
      s = (t) => [-Math.sin(t), Math.cos(t), 0]
    const pol = (t, x, z, y = 0) => add([x * Math.cos(t), x * Math.sin(t), z], s(t), y)
    function v(m, a, n) {
      p.push([m, a, n])
      return p.length - 1
    }
    function quad(a, b, c, d) {
      idx.push(a, b, c, a, c, d)
    }
    function segment() {
      let off = ranges.reduce((acc, b) => acc + b[1], 0),
        l = [50, 50, 50],
        h = [-50, -50, -50]
      for (let i = off; i < idx.length; i++)
        for (let j = 0; j < 3; j++) {
          let x = p[idx[i]][1][j]
          l[j] = Math.min(l[j], x)
          h[j] = Math.max(h[j], x)
        }
      ranges.push([off, idx.length - off, ...l, ...h])
    }
    function shaft(m, at, unit, radius, length, sides = 10, bevel = 0) {
      let axis = norm(unit),
        u = norm(cross(axis, Math.abs(axis[2]) > 0.96 ? Y : Z)),
        w = cross(axis, u)
      const rr = (i) =>
        add(mul(u, Math.cos((i * Math.PI * 2) / sides)), w, Math.sin((i * Math.PI * 2) / sides))
      const rim = (t, rad, flat) =>
        Array.from({ length: sides }, (_, i) =>
          v(m, add(add(at, axis, t), rr(i), rad), flat ? mul(axis, flat) : rr(i)),
        )
      let a = rim(-length / 2 + bevel, radius, 0),
        b = rim(length / 2 - bevel, radius, 0)
      for (let i = 0; i < sides; i++) {
        let j = (i + 1) % sides
        quad(a[i], a[j], b[j], b[i])
      }
      for (let f of [-1, 1]) {
        let c = rim((f * length) / 2, radius - bevel, f),
          d = f > 0 ? b : a
        if (bevel)
          for (let i = 0; i < sides; i++) {
            let j = (i + 1) % sides
            quad(d[i], d[j], c[j], c[i])
          }
        for (let i = 1; i < sides - 1; i++) idx.push(c[0], c[i], c[i + 1])
      }
    }
    function bar(m, at, a, b, c) {
      for (let [x, y, z] of [
        [a, b, c],
        [b, c, a],
        [c, a, b],
      ])
        for (let f of [-0.5, 0.5]) {
          const o = add(at, x, f),
            n = mul(norm(x), Math.sign(f))
          quad(
            ...[
              [-0.5, -0.5],
              [0.5, -0.5],
              [0.5, 0.5],
              [-0.5, 0.5],
            ].map(([j, k]) => v(m, add(add(o, y, j), z, k), n)),
          )
        }
    }
    function bolt(at, axis, size) {
      shaft(7, add(at, axis, 0.1 * size), axis, size * 1.44, size * 0.26, 12)
      shaft(10, add(at, axis, 0.42 * size), axis, size, size * 0.46, 6, 0.0016)
      shaft(12, add(at, axis, 0.668 * size), axis, size * 0.42, size * 0.048, 6)
    }
    // A brass lip with independent end joints, countersunk fixings, and a rubber insert.
    const A = Math.asin(3.16 / 9.41),
      W = (2 * Math.PI) / 3 - 2 * A,
      H = 4.94
    for (let j = 0; j < 28; j++) {
      let t = A + (W * j) / 28,
        z = (H * (j + 1)) / 28
      for (let q = 0; q < 3; q++) {
        let x = 4.284 + (q + 0.5) * 1.132,
          axis = r(t),
          y = s(t)
        bar(6, pol(t, x, z - 0.014, -0.025), mul(axis, 1.128), mul(y, 0.012), mul(Z, 0.023))
        bar(10, pol(t, x, z - 0.002, -0.026), mul(axis, 1.13), mul(y, 0.013), mul(Z, 0.005))
        bar(12, pol(t, x, z + 0.005, 0.062), mul(axis, 1.128), mul(y, 0.018), mul(Z, 0.0033))
        for (let edge of [-1, 1]) shaft(10, pol(t, x + 0.51 * edge, z + 0.006, 0.088), Z, 0.01, 0.003, 8)
      }
      if ((j + 1) % 7 === 0) segment()
    }
    // Return clips at the railing saddles and section joints.
    for (let j = 1; j <= 7; j++) {
      let u = j / 8,
        t = A + W * u,
        z = 0.065 + H * u
      let tangent = norm(add(s(t), Z, H / (W * 7.902)))
      const pt = pol(t, 7.902, z + 1.17)
      shaft(7, pt, tangent, 0.0407, 0.091, 14, 0.0025)
      for (let k of [-1, 1]) shaft(6, add(pt, tangent, 0.034 * k), tangent, 0.043, 0.0095, 14, 0.002)
    }
    for (let sign of [-1, 1])
      for (let j = 0; j < 3; j++) {
        let pt = [9.392 + 2.88 * j, sign * 1.652, 1.17]
        shaft(7, pt, X, 0.042, 0.125, 16, 0.004)
        for (let k of [-1, 1]) shaft(6, add(pt, X, k * 0.049), X, 0.044, 0.01, 16, 0.002)
      }
    segment()
    // Small seals and backing screws on lanterns, not painted onto the glass.
    for (let j = 0; j < 3; j++) {
      let a = (j * 2 * Math.PI) / 9,
        z = 2.48 + Math.max(0, (a - A) / W) * H
      for (let k of [-1, 1]) {
        let h = z + k * 0.615
        shaft(6, pol(a, 4.393, h), Z, 0.135, 0.009, 26)
        for (let v of [-1, 1]) {
          bolt(pol(a, 4.2, z + k * 0.694, 0.172 * v), r(a), 0.014)
          shaft(6, pol(a, 4.407, z, 0.134 * v), Z, 0.006, 1.33, 7)
        }
        for (let u of [-0.92, 0, 0.92]) {
          let pt = add(pol(a, 4.393, z + k * 0.695), r(a + u), 0.154)
          bolt(pt, r(a + u), 0.011)
        }
      }
    }
    // Copper screws seat into the enamelled index plate. A narrow folded edge protects its reveal.
    for (let u of [0.481, 1.539]) {
      bar(6, [4.195, u, 1.99], mul(X, 0.008), mul(Y, 0.009), mul(Z, 3.78))
      for (let z of [0.363, 1.06, 2.14, 3.03, 3.61]) bolt([4.193, u, z], X, 0.013)
    }
    for (let j = 0; j < 12; j++) {
      let a = -A + (((Math.PI * 2) / 3) * (j + 0.5)) / 12,
        z = 0.965 + H * Math.max(0, Math.min(1, (a - A) / W))
      if (0.023 < a && a < A + 0.115) continue
      for (let q of [-0.049, 0.049]) bolt(pol(a, 4.154, z, q), r(a), 0.012)
      shaft(6, pol(a, 4.177, z), r(a), 0.033, 0.018, 10, 0.002)
    }
    segment()
    // Suspended brackets, gaskets and locknuts across the service void beneath each bridge.
    for (let q of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        let x = 8.22 + 1.51 * j
        for (let y of [1.061, 1.2]) {
          shaft(10, [x, q * y, -0.542], X, 0.073, 0.068, 12, 0.004)
          shaft(7, [x + 0.026, q * y, -0.542], X, 0.077, 0.008, 12)
        }
        bolt([x, q * 0.72, -0.638], mul(Z, -1), 0.026)
        bolt([x, q * 1.294, -0.638], mul(Z, -1), 0.026)
        bar(7, [x, q * 1.38, -0.59], mul(X, 0.079), mul(Y, 0.19), mul(Z, 0.055))
      }
      // The attachment plates sit just outside the finished cheek at the deck joints.
      for (let j = 1; j <= 4; j++) {
        let x = 8.22 + 1.51 * j
        bar(7, [x, q * 1.781, 0.24], mul(X, 0.014), mul(Y, 0.0065), mul(Z, 1.315))
        for (let h of [0.14, 0.71]) bolt([x + 0.065, q * 1.783, h], mul(Y, q), 0.018)
      }
    }
    segment()
    const buf = new Uint8Array(p.length * 20),
      sh = new Int16Array(buf.buffer)
    p.forEach(([m, a, n], i) => {
      for (let k = 0; k < 3; k++) {
        sh[10 * i + k] = Math.round(a[k] * 1300)
        buf[20 * i + 8 + k] = Math.round(n[k] * 127)
      }
      sh[10 * i + 3] = m
      sh[10 * i + 6] = Math.round((a[0] - 0.47 * a[1]) * 226)
      sh[10 * i + 7] = Math.round((a[2] + 0.57 * a[1]) * 226)
      buf.set([63, 72, 75, 196], i * 20 + 16)
    })
    return packed(buf, new Uint32Array(idx), ranges)
  }
  // Both the fine hardware and the three new Blender sections share the same VAO layout.
  function packed(buf, idx, ranges) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    buffer(gl.ARRAY_BUFFER, buf)
    buffer(gl.ELEMENT_ARRAY_BUFFER, idx)
    for (let [i, n, t, norm, off] of [
      [0, 4, gl.SHORT, false, 0],
      [1, 3, gl.BYTE, true, 8],
      [2, 2, gl.SHORT, false, 12],
      [3, 4, gl.UNSIGNED_BYTE, true, 16],
    ]) {
      gl.vertexAttribPointer(i, n, t, norm, 20, off)
      gl.enableVertexAttribArray(i)
    }
    const lod = { vao, ranges }
    if (idx.length > 3000) {
      const points = new Float32Array((buf.byteLength / 20) * 3)
      const source = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2)
      for (let i = 0; i < points.length; i += 3) {
        const j = (i / 3) * 10
        points[i] = source[j] / 1300
        points[i + 1] = source[j + 1] / 1300
        points[i + 2] = source[j + 2] / 1300
      }
      lod.detail = partition(points, idx, ranges)
      // Gallery accessories bypass the pier, bridge and stair deformations.
      // Guard the infill inset and the lift on the upper handrail.
      for (let i = 0; i < lod.detail.length; i += 8) {
        lod.detail[i + 3] -= 0.015
        lod.detail[i + 6] += 0.015
        lod.detail[i + 7] += 0.114
      }
    }
    return lod
  }

  const sets = payload.meta.batches.slice()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
  const software = /llvmpipe|swiftshader|software|basic render/i.test(renderer)
  let quality
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    add = (a, b, k = 1) => a.map((v, i) => v + k * b[i])
  const infill = `
 rawP=p.xyz/1300.;
 // Offset the concrete infill inside the flared balustrade, away from its visible face.
 if((p.w==3.||p.w==4.)&&rawP.x>7.4&&rawP.x<17.47&&abs(rawP.y)>1.674&&abs(rawP.y)<3.41&&rawP.z>=-.485&&rawP.z<.003){
  rawP.y-=sign(rawP.y)*.014;
 }
`
  const deform = infill + sectionGLSL + PIERS
  const selection = visibility(gl, gl.getExtension('WEBGL_multi_draw'))
  const cachedPosition = `
 if(prepared!=0){
   rawP=bakedPosition;
   adjusted=prepared==2?bakedNormal:n.xy;
 } else {
   ${deform}
 }`
  async function program(material) {
    const vertex = VERT.replace('// SECTION_DEFORMATION', cachedPosition)
    const fragment = ULTRA.replace('// EXTREME_MATERIAL', material + '\n' + AGE)
      .replace('// CINEMATIC_FIXTURES', FIXTURES)
      .replace('// CINEMATIC_TRANSPORT', TRANSPORT)
    const pg = await link(vertex, fragment)
    const p = { pg }
    for (let k of [
      'rot',
      'eye',
      'side',
      'sky',
      'fwd',
      'zoom',
      'amber',
      'gallery',
      'castPier',
      'prepared',
      'jitter',
    ])
      p[k] = gl.getUniformLocation(pg, k)
    return p
  }
  function buffer(kind, data) {
    let b = gl.createBuffer()
    gl.bindBuffer(kind, b)
    gl.bufferData(kind, data, gl.STATIC_DRAW)
    return b
  }
  const walker = new Walker()
  let yaw = Math.PI - 0.299,
    pitch = 0.063,
    pos,
    side,
    fwd,
    sky,
    sx,
    sy
  function basis() {
    pos = walker.eye()
    side = [-Math.sin(yaw), Math.cos(yaw), 0]
    fwd = [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)]
    sky = [-Math.cos(yaw) * Math.sin(pitch), -Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch)]
    if (walker.sway) {
      const roll = walker.sway * 0.0041 * Math.sin(walker.phase - 0.46)
      const right = side
      side = add(
        right.map((x) => x * Math.cos(roll)),
        sky,
        Math.sin(roll),
      )
      sky = add(
        sky.map((x) => x * Math.cos(roll)),
        right,
        -Math.sin(roll),
      )
    }
    // Keep the horizontal 24 mm view in landscape. On tall phones
    // narrow it gradually to avoid a stretched vertical field of view.
    const aspect = canvas.width / canvas.height
    sx = (24 / 18) * Math.sqrt(Math.max(1, 1.35 / aspect))
    sy = sx * aspect
  }
  const clearMaterial = new Float32Array(4)
  function draw() {
    basis()
    startStudio()
    const p = extreme.surface
    gl.useProgram(p.pg)
    gl.clearColor(0.196, 0.197, 0.202, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.clearBufferfv(gl.COLOR, 1, clearMaterial)
    gl.uniform2fv(p.jitter, jitter)
    gl.uniform3fv(p.eye, pos)
    gl.uniform3fv(p.side, side)
    gl.uniform3fv(p.sky, sky)
    gl.uniform3fv(p.fwd, fwd)
    gl.uniform2f(p.zoom, sx, sy)
    gl.uniform1i(p.amber, false)
    let planes = [fwd, add(fwd, side, sx), add(fwd, side, -sx), add(fwd, sky, sy), add(fwd, sky, -sy)]
    const margins = planes.map((v) => -1.42 * Math.hypot(...v))
    const compact = quality.compact
    const clips = planes.map((v, i) => {
      // Expand by one pixel of jitter in each direction and a millimetre for rounding.
      const n = i === 0 ? v : add(v, fwd, 1 / (i < 3 ? canvas.width : canvas.height))
      return [...n, 0.001 * Math.hypot(...n) - dot(pos, n)]
    })
    let lastPier, lastGallery, lastPrepared, lastVAO
    function submit(idx, level, ang, detail) {
      let c = Math.cos(ang),
        s = Math.sin(ang),
        dz = level * 4.94
      let lod = sets[idx].lod[detail]
      const row = idx === 0 ? (level + 78) % 6 : 0
      const baked = lod.baked?.[row === 1 || row === 4 ? row : 0]
      const pier = idx === 1 || idx === 2
      const gallery =
        pier ||
        (idx >= covers && (idx < castings || idx >= castings + 3)) ||
        (idx >= bayStart && idx < legend)
      let bound = false
      function bind() {
        if (lastPier !== pier) gl.uniform1i(p.castPier, (lastPier = pier))
        if (lastGallery !== gallery) gl.uniform1i(p.gallery, (lastGallery = gallery))
        const prepared = baked ? (row === 1 || row === 4 ? 2 : 1) : 0
        if (lastPrepared !== prepared) gl.uniform1i(p.prepared, (lastPrepared = prepared))
        const vao = baked ? baked.vao : lod.vao
        if (vao !== lastVAO) gl.bindVertexArray((lastVAO = vao))
        gl.uniform3f(p.rot, c, s, dz)
        bound = true
      }
      const groups = baked?.groups || (gallery && !pier && lod.detail)
      if (groups) {
        const triangles = selection.filter(groups, clips, c, s, dz)
        if (!triangles) return
        bind()
        selection.flush()
        return
      }
      let fr = planes.map((v, j) => [
        v[0] * c + v[1] * s,
        v[1] * c - v[0] * s,
        v[2],
        v[2] * dz - dot(pos, v),
        margins[j],
      ])
      let first = -1,
        count = 0
      function flush() {
        if (!count) return
        if (!bound) bind()
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4)
        count = 0
      }
      for (let [offset, n, a, b, z, x, y, h] of lod.ranges) {
        let reject = false
        // Expand the original survey bounds for the displaced slab and rail.
        for (let [u, v, w, t, margin] of fr) {
          if (u * (u < 0 ? a : x) + v * (v < 0 ? b : y) + w * (w < 0 ? z : h) + t < margin) {
            reject = true
            break
          }
        }
        if (reject) {
          flush()
          continue
        }
        if (!count) first = offset
        count += n
      }
      flush()
    }
    const origin = Math.floor((pos[2] + 0.08) / 4.94)
    const tilt = Math.abs(fwd[2])
    const limit = tilt > 0.65 ? 49 : tilt > 0.32 ? 20 : 13
    for (let d = 0; d <= limit; d++)
      for (let sign of d ? [1, -1] : [1]) {
        let k = origin + sign * d
        if (k < -78 || k > 41) continue
        // Reject the complete bounding cylinder before submitting any VAOs.
        if (
          planes.some(
            ([x, y, z]) =>
              Math.hypot(x, y) * 22.6 -
                x * pos[0] -
                y * pos[1] +
                z * (k * 4.94 - pos[2] + (z > 0 ? 8.5 : -1.45)) <
              0,
          )
        )
          continue
        let ang = (k * 2 * Math.PI) / 3,
          at = Math.atan2(pos[1], pos[0])
        for (let a of [ang, ang + Math.PI]) {
          let facing = Math.cos(at - a - 0.3) > -0.24
          // Mesh index 5 is the original high-detail survey.
          let q = d <= 1 && facing && tilt < 0.8 ? 5 : d <= 1 && facing ? 0 : d <= 2 ? 1 : d <= 4 ? 2 : 3
          if (d >= 9) q = 4
          else if (d >= 5) q = 3
          else if (d >= 3) q = 2
          if (d === 1 && tilt < 0.65) q = facing ? 1 : 2
          if (compact && d > 0) {
            const distant = d === 1 ? 1 : d === 2 ? 2 : d <= 5 ? 3 : 4
            q = q === 5 ? distant : Math.max(q, distant)
          }
          submit(0, k, a, q)
          if (d <= (compact ? 1 : 3)) submit(castings, k, a, 0)
          if (d <= 14 && k * 4.94 > pos[2] + 0.25)
            submit(castings + 1 + (Math.abs(k * 3 + Math.round(a / Math.PI)) % 2), k, a, 0)
          if (d <= 15 && k * 4.94 + 4.7 > pos[2]) submit(soffit, k, a, 0)
          if (d <= 2 && facing) submit(3, k, a, 0)
        }
        for (const base of [0, Math.PI]) {
          // The east side opens to the gallery. The service trunks
          // and return pipes run in the opposite half of the shaft.
          if (base !== 0) submit(d <= 3 ? risers : risers + 1, k, base, 0)
          submit(castings + (d <= (compact ? 2 : 5) ? 6 : 7), k, base - (36.6 * Math.PI) / 180, 0)
        }
        if (k === 41) submit(crown, 42, 0, 0)
        if (k === -78) submit(crown + 1, -78, 0, 0)
        if (d <= 5 && k * 4.94 - 0.6 > pos[2]) submit(covers, k, ang, 0)
        const l = compact
          ? d === 0
            ? 5
            : d === 1
              ? 1
              : d <= 3
                ? 2
                : d <= 9
                  ? 3
                  : 4
          : d <= 4
            ? 5
            : d <= 9
              ? 0
              : d <= 16
                ? 1
                : d <= 25
                  ? 2
                  : 3
        if (d <= 2) {
          const label = String(42 - k)
          submit(legend, k, ang, 0)
          for (let i = 0; i < label.length; i++) {
            const slot = label.length === 3 ? 3 + i : label.length === 2 ? 1 + i : 0
            submit(legend + 1 + 6 * Number(label[i]) + slot, k, ang, 0)
          }
        }
        if (d <= 5) {
          // A return replaces the blank parapet at selected services stacks.
          // Leave the two bridge axes open, including their bell mouths.
          const returns = [1, 2, 3, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17]
          for (const j of returns) {
            if ((j + (Math.abs(k) % 2)) % 3 === 0) continue
            const stack = (j + 6 * k + 540) % 18
            // Stagger replacement work in vertical banks. Respect the
            // projecting windows and the two open bridge axes above.
            const course = Math.floor((k + 2) / 5)
            if ((stack * 19 + course * 3 + 140) % 11 < 4) continue
            const style = (7 * stack + Math.floor(k / 4) + 48) % 3
            submit(bayStart + style, k, ang + (j * Math.PI) / 9, 0)
            if ((stack * 7 + k + 120) % 7 < 2)
              submit(castings + 3 + style, k, ang + (j * Math.PI) / 9, 0)
          }
        }
        submit((Math.abs(k) % 2) + 1, k, ang, l)
      }
    finishStudio()
  }
  async function run() {
    // Compile the same programs while the mesh and material requests run.
    // All post-processing uses the 240 m frustum of the Cinematic+ walk.
    const post = (code) => pass(code.replaceAll('1.0010839', '1.00054167'))
    const [base, surface, effects] = await Promise.all([
      payload.base(),
      compile(gl, program, post, HEADER, STOCK),
      Promise.all([pass(FLARE), pass(SPREAD)]),
    ])
    Object.assign(payload, base)
    extreme = surface
    film = effects
    postProcessing()
    let tx = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx)
    const scanSize = mobile ? 512 : 1024
    const mipCount = Math.log2(scanSize) + 1
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mipCount, gl.RGBA8, scanSize, scanSize, 14)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    async function uploadScan(src, id) {
      const image = await bitmap(src)
      try {
        gl.texSubImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          0,
          0,
          id,
          scanSize,
          scanSize,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        )
      } finally {
        image.close()
      }
    }
    async function uploadScans() {
      if (mobile) {
        for (const [id, src] of payload.images.entries()) await uploadScan(src, id)
      } else await Promise.all(payload.images.map(uploadScan))
    }
    let [file] = await Promise.all([payload.file(), MeshoptDecoder.ready, uploadScans()])
    function decode([off, len], n, stride, type) {
      let dst = new Uint8Array(n * stride)
      MeshoptDecoder.decodeGltfBuffer(dst, n, stride, file.subarray(off, off + len), type)
      return dst
    }
    const baker = sectionBaker(gl, deform, false)
    const fan = baker ? sectionBaker(gl, deform, true) : null
    function geometry(vertices, ebo, baked = null, widened = false) {
      const vao = gl.createVertexArray()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo)
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
      for (let [i, n, type, norm, off] of [
        [0, 4, gl.SHORT, false, 0],
        [1, 3, gl.BYTE, true, 8],
        [2, 2, gl.SHORT, false, 12],
        [3, 4, gl.UNSIGNED_BYTE, true, 16],
      ]) {
        gl.vertexAttribPointer(i, n, type, norm, 20, off)
        gl.enableVertexAttribArray(i)
      }
      if (baked) {
        gl.bindBuffer(gl.ARRAY_BUFFER, baked)
        gl.vertexAttribPointer(4, 3, gl.FLOAT, false, widened ? 20 : 12, 0)
        gl.enableVertexAttribArray(4)
      }
      if (widened) {
        gl.vertexAttribPointer(5, 2, gl.FLOAT, false, 20, 12)
        gl.enableVertexAttribArray(5)
      }
      return vao
    }
    for (const [index, m] of sets.entries()) {
      let values = decode(m.encoded, m.count, 20, 'ATTRIBUTES')
      const vertices = buffer(gl.ARRAY_BUFFER, values)
      const variants = []
      for (let l of m.lod) {
        gl.bindVertexArray(null)
        const decoded = decode(l.encoded, l.count, 4, 'TRIANGLES')
        l.ebo = buffer(gl.ELEMENT_ARRAY_BUFFER, decoded)
        l.vao = geometry(vertices, l.ebo)
        if (baker && index < 3) {
          if (l === m.lod[0]) {
            for (const row of index === 0 ? [0, 1, 4] : [0]) {
              const result = (row ? fan : baker)?.capture(l.vao, m.count, index !== 0, row)
              if (result) {
                variants.push({ row, ...result })
              }
            }
          }
          l.baked = []
          for (const { row, storage, data } of variants) {
            l.baked[row] = {
              vao: geometry(vertices, l.ebo, storage, !!row),
              groups: partition(data, new Uint32Array(decoded.buffer), l.ranges, row ? 5 : 3),
            }
          }
        }
      }
    }
    baker?.dispose()
    fan?.dispose()
    sets.push({ lod: [fittings()] })
    file = null
    payload.images = []
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    payload.ready(3)
    await ultraMaps()
    payload.ready(5)
    await loadExtreme()
    payload.ready(8)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
  }
  return run().then(() => ({
    configure(preset) {
      const next = graphics(preset, canvas.clientWidth, canvas.clientHeight, { apple, mobile, software })
      if (
        quality &&
        next.width === quality.width &&
        next.height === quality.height &&
        next.msaa === quality.msaa &&
        next.compact === quality.compact
      )
        return
      dropTargets()
      quality = next
      if (canvas.width !== quality.width) canvas.width = quality.width
      if (canvas.height !== quality.height) canvas.height = quality.height
      gl.viewport(0, 0, canvas.width, canvas.height)
      invalidateHistory()
    },
    rotate(dx, dy) {
      yaw += dx
      pitch = Math.max(-1.52, Math.min(1.52, pitch - dy))
    },
    move(dt, keys, stick) {
      return walker.advance(dt, keys, yaw, stick)
    },
    get level() {
      return 42 - walker.level
    },
    draw,
    get settleFrames() {
      return software ? 1 : 5
    },
  }))
}
