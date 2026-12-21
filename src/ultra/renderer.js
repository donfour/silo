import { appleMobile, materialArray, benchmarkMarker } from './mobile.js'
import { sectionBaker, partition, visibility } from './cinematic/sections.js'
import { section, sectionGLSL } from './cinematic/section.js'
import { studies as newStudies } from './cinematic/studies.js'
import { parts, typeOnBoard, setBack, circuitOutput } from './cinematic/modules.js'
import TRANSPORT from './cinematic/transport.glsl?raw'
import FIXTURES from './cinematic/fixtures.glsl?raw'
import PIERS from './cinematic/piers.glsl?raw'
import { Walker } from './photo/walk.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import VERT from './v.glsl?raw'
import FRAG from './f.glsl?raw'
import STUDIO from './studio.frag?raw'
import AGE from './photo/age.glsl?raw'
import ULTRA from './ultra.frag?raw'

export function start(payload) {
  const mobile = !!payload.mobile
  const compressed = []
  async function bitmap(source) {
    const bytes = typeof source === 'function' ? await source() : source
    return createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { colorSpaceConversion: 'none' })
  }
  // Post-processing and render targets
  let extreme = null,
    previous = null,
    phase = 0,
    jitter = [0, 0],
    settle = 0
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
    settle = 0
  }
  const bayStart = 13,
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
      if (cinematic && (section === 16 || section === 17)) {
        setBack(data)
      }
      if (cinematic && section === 3) typeOnBoard(data)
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
          if (cinematic) typeOnBoard(copy)
          store(copy, board)
        }
      }
      offset += size + count * 4
    }
    if (section !== 20) throw Error('Incomplete gallery mesh')
  }
  async function loadExtreme() {
    if (extreme) return
    const { prepare } = await import('./extreme/index.js')
    // Match linear depth in the trace and resolve passes to the longer
    // photo frustum (240 m). Ultra and Extreme retain their original projection.
    const post = photo ? (code) => pass(code.replaceAll('1.0010839', '1.00054167')) : pass
    const prepared = await prepare(
      gl,
      program,
      post,
      cinematic ? HEADER.replace('300 es', '300 es\n#define CINEMA') : HEADER,
      photo ? STOCK.replace('300 es', '300 es' + printDefines) : STOCK,
      mobile,
    )
    if (photo) {
      const { default: bays } = await import('./photo/returns.bin?url')
      const returns = await fetch(bays)
      if (!returns.ok) throw Error('Missing gallery modules')
      const raw = await new Response(
        returns.body.pipeThrough(new DecompressionStream('gzip')),
      ).arrayBuffer()
      const { default: url } = cinematic
        ? await import('./cinematic/light.webp?url')
        : await import('./photo/practicals.webp?url')
      const response = await fetch(url)
      if (!response.ok) throw Error('Missing Cycles atlas')
      const map = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' })
      addSections(raw)
      if (cinematic) sets.push(...(await parts(packed)))
      gl.activeTexture(gl.TEXTURE3)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, map)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      texBytes += map.width * map.height * 4
      map.close()
      gl.useProgram(prepared.surface.pg)
      gl.uniform1i(gl.getUniformLocation(prepared.surface.pg, 'bounce'), 3)
      gl.activeTexture(gl.TEXTURE0)
    }
    extreme = prepared
    progs[7] = extreme.surface
    texBytes += extreme.bytes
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
#ifdef CINEMA
uniform vec3 eye;
#endif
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
#ifdef EXTREME
  // Temporal accumulation already filters subpixel detail. Keep the formwork
  // pores and the fine patina on metal, except at isolated high-contrast peaks.
#ifdef PHOTO
  float spread=smoothstep(2.,13.,depth(at));
  c=mix(c,src,.125+.23*spread+.11*smoothstep(.035,.14,peak));
#else
  c+=clamp(c-src,-.016,.016)*.32;
  c=mix(c,src,.31*smoothstep(.036,.14,peak));
#endif
#else
  c=mix(c,src,.144+.346*smoothstep(.032,.134,peak));
#endif
 }
 if(contrast<.041)return c;
 vec2 j=vec2(d.y,-d.x)*px/contrast;
 vec3 crossLine=(texture(frame,at-j*.69).rgb+texture(frame,at+j*.69).rgb)*.5;
 return mix(c,crossLine,(ultra?(ms?.348:.61):(ms?.23:.63))*smoothstep(.041,.139,contrast));
}
void main(){
 vec3 a=soften(texture(frame,at).rgb);
 float z=depth(at);
#ifdef EXTREME
 vec3 rgb=composite(lin(a),z);
#ifdef PHOTO
 // The upper galleries disappear into a naturally lit ventilation well. Only
 // integrate this component beyond the nearby runs of concrete.
 vec3 ray=normalize(axes*vec3((2.*at-1.-jitter)/angle,1.));
 float shaft=smoothstep(.72,1.,ray.z)*smoothstep(151.,240.,z);
 rgb=mix(rgb,vec3(.033,.029,.024)+vec3(.206,.161,.133)*pow(max(0.,ray.z),1450.),shaft*.29);
#endif
#else
 vec3 rgb=lin(a)*occlusion(z);
#endif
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
#ifdef EXTREME
#ifdef PHOTO
 // Thin-lens circle of confusion on a 36 mm film gate, f/2.8, focused
 // at 6 m. Keep the near field readable while walking. Sample the pupil
 // in linear radiance, rejecting intrusive objects on the camera side.
 float field=dot(rad,rad);
 float focal=.018*angle.x;
 float coc=focal*focal*abs(1./max(.55,z)-1./6.)/(5.6*.036);
 #ifdef CINEMA
 float radius=min(.0039,.00009+1.17*coc+field*field*.0097)/px.x;
#else
 float radius=min(.00235,coc+field*.0024)/px.x;
#endif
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
#ifdef CINEMA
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
#else
 result=temporal(c+(dust-.5)*.017,z);
#endif
#else
 result=temporal(c+(dust-.5)*.007,z);
#endif
#else
 result=vec4(c+(dust-.5)*.009,1.);
#endif
}`
  function pass(src) {
    const pg = gl.createProgram()
    for (const [type, code] of [
      [gl.VERTEX_SHADER, QUAD],
      [gl.FRAGMENT_SHADER, src],
    ]) {
      let sh = gl.createShader(type)
      gl.shaderSource(sh, code)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(pg, sh)
      gl.deleteShader(sh)
    }
    gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pg))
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
  async function studioMaps() {
    const aux = progs[5].pg
    gl.useProgram(aux)
    for (let [k, i] of [
      ['largeMaps', mobile ? 9 : 1],
      ['bounce', 2],
      ['drum', 7],
      ['probe', 8],
    ])
      gl.uniform1i(gl.getUniformLocation(aux, k), i)
    // The phone uses the same 2K material stack for both programs.
    if (!mobile) {
      const t = gl.TEXTURE_2D_ARRAY
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(t, gl.createTexture())
      gl.texStorage3D(t, 12, gl.RGBA8, 2048, 2048, 4)
      gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      const af = gl.getExtension('EXT_texture_filter_anisotropic')
      if (af && !software)
        gl.texParameterf(
          t,
          af.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(4, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
        )
      for (let i = 0; i < 4; i++) {
        let bmp = await bitmap(payload.hd[i])
        gl.texSubImage3D(t, 0, 0, 0, i, 2048, 2048, 1, gl.RGBA, gl.UNSIGNED_BYTE, bmp)
        bmp.close()
      }
      gl.generateMipmap(t)
      texBytes += (4 * 4 * (4 ** 12 - 1)) / 3
    }
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    let img = await bitmap(payload.gi)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img)
    texSetup(gl.TEXTURE_2D)
    texBytes += img.width * img.height * 4
    img.close()
    for (let k of [7, 8]) {
      gl.activeTexture(gl.TEXTURE0 + k)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      let img = await bitmap(k === 7 ? payload.core : payload.probe)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        k === 7 ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR,
      )
      if (k === 8) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      texBytes += img.width * img.height * (k === 7 ? 4 : 16 / 3)
      img.close()
    }
    payload.core = payload.probe = ''
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture())
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, 48, 48, 48, 0, gl.RGB, gl.UNSIGNED_BYTE, payload.lut)
    texSetup(gl.TEXTURE_3D)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
    texBytes += 48 ** 3 * 3
    gl.activeTexture(gl.TEXTURE0)
    payload.hd = []
    payload.gi = payload.lut = ''
    const samples = (type) => gl.getInternalformatParameter(gl.RENDERBUFFER, type, gl.SAMPLES)
    const depth = samples(gl.DEPTH_COMPONENT24)
    MS = samples(gl.RGBA8).find((n) => n <= 4 && depth.includes(n)) || 0
    if (!MS) {
      $('#ms').checked = false
      $('#ms').disabled = true
    }
    film = [pass(FLARE), pass(SPREAD), pass(STOCK)]
  }
  function dropTargets() {
    invalidateHistory()
    if (!targets) return
    for (let [kind, handle] of targets.owned) gl['delete' + kind](handle)
    targets = null
  }
  function createTargets(w, h, samples) {
    const tracing = mode === 6
    if (
      targets &&
      targets.tracing === tracing &&
      targets.w === w &&
      targets.h === h &&
      samples === targets.samples
    )
      return
    dropTargets()
    targetBuilds++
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
      const multi = depth && tracing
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
    // RGBA8 and a four-byte allowance for depth24. Excludes the browser's
    // canvas, driver bookkeeping, shader storage and transient decoding.
    const attachmentBytes = (tracing ? 12 : 8) * (1 + samples)
    targets = {
      bytes: w * h * (attachmentBytes + 0.5 + (tracing ? 9 : 0)),
      w,
      h,
      samples,
      owned,
      tracing,
      ray: tracing ? fb(w / 2, h / 2) : null,
      history: tracing ? [fb(w, h), fb(w, h)] : null,
      main: fb(w, h, true),
      aa: samples ? fb(w, h, true, samples) : null,
      down: fb(w / 4, h / 4),
      blur: fb(w / 4, h / 4),
    }
    gl.activeTexture(gl.TEXTURE0)
  }
  function startStudio() {
    createTargets(canvas.width, canvas.height, $('#ms').checked ? MS : 0)
    if (mode === 6) jitter = [offsets[phase][0] / canvas.width, offsets[phase][1] / canvas.height]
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
        const lampR = cinematic && mode === 6 ? 4.49 * section.core : 4.49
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
    if (mode >= 5 && pass.rings) {
      let all = []
      for (let k = f - 3; k <= f + 4; k++)
        for (let j = 0; j < 18; j++)
          if (j % 3 !== 1) {
            const t = ((j + 0.5) * Math.PI) / 9
            const p = [Math.cos(t) * 14.46 - pos[0], Math.sin(t) * 14.46 - pos[1], k * 4.94 - pos[2]],
              d = dot(p, p),
              forward = dot(fwd, p)
            if (forward > -0.5)
              all.push([
                d,
                dot(p, side),
                dot(p, sky),
                forward,
                cinematic && mode === 6 ? circuitOutput(j * 2 + 1, k) : 1,
              ])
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
    const { w, h, main, aa, down, blur, tracing, ray, history } = targets
    if (aa) {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, main.f)
      if (tracing) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE])
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT, gl.NEAREST)
      if (tracing) {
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
      } else gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
    }
    const bind = (k, t) => {
      gl.activeTexture(gl.TEXTURE0 + k)
      gl.bindTexture(gl.TEXTURE_2D, t)
    }
    gl.bindVertexArray(null)
    gl.disable(gl.DEPTH_TEST)
    bind(4, main.image)
    bind(5, main.depth)
    const current = tracing
      ? { axes: [...side, ...sky, ...fwd], pos: [...pos], lens: [sx, sy, ...jitter] }
      : null
    if (tracing) {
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
      calls++
      tri++
      bind(0, ray.image)
      bind(9, history[1].image)
    }
    const output = tracing ? history[0] : { f: null, w, h }
    for (let [i, dest] of [down, blur, output].entries()) {
      const pass = i === 2 && tracing ? extreme.resolve : film[i]
      gl.bindFramebuffer(gl.FRAMEBUFFER, dest.f)
      gl.viewport(0, 0, dest.w, dest.h)
      gl.useProgram(pass.pg)
      gl.uniform1i(pass.ultra, mode >= 5)
      if (i === 0) practicals(pass)
      if (i === 2 && tracing) {
        if (cinematic) gl.uniform3fv(pass.eye, pos)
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
      calls++
      tri++
    }
    if (tracing) {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      history.reverse()
      previous = current
      phase = (phase + 1) % offsets.length
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.enable(gl.DEPTH_TEST)
  }

  // Ultra textures and reflection probes
  async function ultraMaps() {
    const pg = progs[6].pg
    gl.useProgram(pg)
    for (let [name, unit] of [
      ['largeMaps', 9],
      ['surfaceMaps', 10],
      ['probes', 11],
      ['bounce', 12],
      ['drum', 13],
    ])
      gl.uniform1i(gl.getUniformLocation(pg, name), unit)
    const af = gl.getExtension('EXT_texture_filter_anisotropic')
    let astc = payload.astc
    async function array(index, name, w, h, aniso = 1) {
      const t = gl.TEXTURE_2D_ARRAY,
        images = payload[name],
        mip = 1 + Math.floor(Math.log2(Math.max(w, h)))
      gl.activeTexture(gl.TEXTURE0 + index)
      function configure() {
        gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        if (index === 11) gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        if (af && !software && aniso > 1)
          gl.texParameterf(
            t,
            af.TEXTURE_MAX_ANISOTROPY_EXT,
            Math.min(cinematic ? 16 : aniso, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
          )
      }
      if (astc && name !== 'reflection') {
        const prefix = name === 'ultra' ? 'ultra' : 'normal'
        try {
          texBytes += await materialArray(gl, astc, (i) => payload.compressed(prefix, i), w, configure)
          compressed.push(name)
          payload[name] = []
          return
        } catch (error) {
          if (gl.isContextLost()) throw error
          console.warn('Using compact WebP materials', error)
          astc = null
        }
      }
      gl.bindTexture(t, gl.createTexture())
      gl.texStorage3D(t, mip, gl.RGBA8, w, h, images.length)
      configure()
      for (let i = 0; i < images.length; i++) {
        const image = await bitmap(images[i])
        if (image.width !== w || image.height !== h) throw Error('Invalid ' + name + ' size')
        gl.texSubImage3D(t, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, image)
        image.close()
        images[i] = ''
      }
      gl.generateMipmap(t)
      texBytes += (w * h * 4 * images.length * 4) / 3
    }
    const size = mobile ? 2048 : 4096
    await array(9, 'ultra', size, size, 4)
    await array(10, 'nrm', size / 2, size / 2, 4)
    await array(11, 'reflection', 640, 320)
    for (let [index, name] of [
      [12, 'light'],
      [13, 'tower'],
    ]) {
      let image = await bitmap(payload[name]),
        t = gl.TEXTURE_2D
      gl.activeTexture(gl.TEXTURE0 + index)
      gl.bindTexture(t, gl.createTexture())
      gl.texImage2D(t, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      texBytes += image.width * image.height * 4
      image.close()
      payload[name] = ''
    }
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
    if (cache && idx.length > 3000) {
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

  // Scene assembly, camera and benchmarking
  // Silhouette meshes for secondary levels of the speed preset.
  // Match the dimensions, column bays and rail profile in the Blender model.
  function silhouette(helix) {
    const H = 4.94,
      I = 4.12,
      O = 8.03,
      G = 17.45,
      a = Math.asin(3.16 / (O + 1.38)),
      d = Math.asin(3.16 / (G - 1.38))
    const tau = 2 * Math.PI,
      ca = Math.cos,
      sa = Math.sin
    const pts = [],
      index = [],
      ranges = []
    const p = (t, r, h, l = 0) => [r * ca(t) - l * sa(t), r * sa(t) + l * ca(t), h]
    function face(col, A, B, C, D, m = 2) {
      let j = pts.length
      for (let [x, y, z] of [A, B, C, D]) {
        let c = typeof col === 'function' ? col(x, y, z) : col
        pts.push([x, y, z, ...c, m])
      }
      index.push(j, j + 1, j + 2, j, j + 2, j + 3)
    }
    const gray = [29, 37, 41],
      dim = [16, 22, 26],
      edge = [13, 15, 16],
      rim = [42, 53, 58],
      lamp = [215, 196, 169]
    function arc(t, b, r, s, z, h, col, n, rise = 0) {
      for (let i = 0; i < n; i++) {
        let x = t + ((b - t) * i) / n,
          y = t + ((b - t) * (i + 1)) / n,
          v = (rise * i) / n,
          w = (rise * (i + 1)) / n
        face(col, p(x, r, z + v), p(y, r, z + w), p(y, s, h + w), p(x, s, h + v))
      }
    }
    function end() {
      let first = ranges.reduce((v, r) => v + r[1], 0)
      let box = [100, 100, 100, -100, -100, -100]
      for (let i = first; i < index.length; i++) {
        let v = pts[index[i]]
        for (let j = 0; j < 3; j++) {
          box[j] = Math.min(box[j], v[j])
          box[j + 3] = Math.max(box[j + 3], v[j])
        }
      }
      ranges.push([first, index.length - first, ...box])
    }
    if (helix) {
      let B = tau / 3 - a
      arc(0, Math.PI, I - 0.016, I - 0.016, 1.82, H + 1.88, [28, 31, 30], 16)
      for (let j = 0; j < 3; j++) {
        let t = (j * tau) / 9,
          z = 2.48 + H * Math.max(0, Math.min(1, (t - a) / (B - a)))
        face(
          [238, 216, 187],
          p(t, 4.36, z - 0.73, -0.13),
          p(t, 4.36, z - 0.73, 0.13),
          p(t, 4.36, z + 0.73, 0.13),
          p(t, 4.36, z + 0.73, -0.13),
        )
      }
      face(
        [63, 27, 18],
        p(0, 4.199, 0.08, 0.26),
        p(0, 4.199, 0.08, 1.76),
        p(0, 4.199, 3.67, 1.76),
        p(0, 4.199, 3.67, 0.26),
      )
      arc(-a, a, I, O, 0, 0, [51, 49, 45], 5)
      arc(-a, a, I, O, -0.48, -0.48, dim, 5)
      arc(a, B, I, O, 0.085, 0.085, [49, 49, 44], 13, H)
      arc(a, B, I, O, -0.48, -0.48, dim, 13, H)
      arc(a, B, O, O, -0.48, 1.035, rim, 13, H)
      arc(a, B, O, O, 1.035, 1.105, edge, 13, H)
      arc(a, B, O, O, 1.16, 1.23, [38, 34, 30], 13, H)
      end()
      let line = [
        [O * ca(a), O * sa(a)],
        [8.22, 2.115],
        [8.86, 1.78],
        [15.76, 1.78],
        [16.63, 2.05],
        [G * ca(d), G * sa(d)],
      ]
      for (let j = 1; j < line.length; j++) {
        let [x, u] = line[j - 1],
          [y, v] = line[j]
        for (let s of [-1, 1]) {
          let A = [x, s * u],
            B = [y, s * v]
          for (let [base, top, col] of [
            [-0.48, 0.96, gray],
            [0.96, 1.04, edge],
            [1.13, 1.2, [46, 39, 32]],
          ])
            face(col, [...A, base], [...B, base], [...B, top], [...A, top])
        }
        for (let z of [0, -0.48])
          face(z ? dim : [49, 50, 48], [x, u, z], [y, v, z], [y, -v, z], [x, -u, z])
      }
      end()
    } else {
      for (let i = 0; i < 18; i++) {
        let t = (tau * i) / 18,
          b = t + tau / 36,
          f = t - tau / 36
        arc(f, b, 21.12, 21.12, -0.04, H, dim, 1)
        arc(f, b, G, 21.65, 0, 0, [30, 31, 29], 2)
        arc(f, b, G, 21.65, -0.49, -0.49, dim, 2)
        let x = i % 9 === 0 ? t + d : f,
          y = i % 9 === 0 ? t - d : b
        for (let [bottom, top, col] of [
          [-0.49, 0.965, gray],
          [0.965, 1.056, edge],
          [1.115, 1.185, rim],
        ]) {
          if (x < y) arc(x, y, G, G, bottom, top, col, 2)
          else if (bottom < 0) arc(f, b, G, G, bottom, 0, col, 2)
        }
        for (let sign of [-1, 1]) {
          let l = sign * 2.11
          let c = [
            [16, 20, 24],
            [42, 35, 27],
            [99, 73, 53],
            [25, 25, 23],
            [67, 51, 41],
            [10, 17, 22],
          ][(5 * i + (sign === 1 ? 2 : 1)) % 6]
          face(
            c,
            p(t, 20.66, 0.98, l - 0.94),
            p(t, 20.66, 0.98, l + 0.94),
            p(t, 20.66, 2.83, l + 0.94),
            p(t, 20.66, 2.83, l - 0.94),
          )
          let q = t + sign * 0.086
          face(
            [151, 147, 128],
            p(q, 17.75, -0.71, -0.1),
            p(q, 19.31, -0.71, -0.1),
            p(q, 19.31, -0.71, 0.1),
            p(q, 17.75, -0.71, 0.1),
          )
        }
        face(
          gray,
          p(b, 20.14, 0, -0.41),
          p(b, 20.14, H, -0.41),
          p(b, 20.14, H, 0.41),
          p(b, 20.14, 0, 0.41),
        )
        if (i % 3 !== 1) {
          let off = p(b, 14.46, 0)
          for (let j = 0; j < 10; j++) {
            let a = (j * tau) / 10,
              u = a + tau / 10
            const part = (t, r, h) => add(off, p(t, r, h))
            let c = (x, y, z) => {
              let f = (1 - 0.25 * (x - off[0]) + 0.27 * (y - off[1])) * (z < 1 ? 1.14 : 0.83)
              return [29 * f, 39 * f, 45 * f]
            }
            for (let [r, z, h, color] of [
              [0.699, 0.266, H - 0.266, c],
              [0.778, -0.29, 0.29, lamp],
              [0.795, 0.29, 0.39, edge],
              [0.795, -0.39, -0.29, edge],
            ]) {
              face(color, part(a, r, z), part(u, r, z), part(u, r, h), part(a, r, h))
            }
          }
        }
        if (i % 3 === 2) end()
      }
    }
    let v = new Uint8Array(pts.length * 20),
      s = new Int16Array(v.buffer)
    pts.forEach(([x, y, z, r, g, b, m], i) => {
      s[i * 10] = Math.round(x * 1300)
      s[i * 10 + 1] = Math.round(y * 1300)
      s[i * 10 + 2] = Math.round(z * 1300)
      s[i * 10 + 6] = Math.round((x * 0.77 + y * 0.49) * 53)
      s[i * 10 + 7] = Math.round((z + 0.21 * y) * 53)
      v.set([r, g, b, m], i * 20 + 16)
    })
    const fast = gl.createVertexArray()
    gl.bindVertexArray(fast)
    buffer(gl.ARRAY_BUFFER, v)
    buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index))
    for (let [i, n, type, norm, off] of [
      [0, 4, gl.SHORT, false, 0],
      [2, 2, gl.SHORT, false, 12],
      [3, 4, gl.UNSIGNED_BYTE, true, 16],
    ]) {
      gl.vertexAttribPointer(i, n, type, norm, 20, off)
      gl.enableVertexAttribArray(i)
    }
    return { fast, ranges }
  }
  const PV = `#version 300 es
precision highp float;
layout(location=0) in vec4 p;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 col;
uniform vec3 eye, side, sky, fwd, rot;
uniform vec2 zoom;
uniform bool amber;
out vec3 rgb;
out vec2 tx;
flat out float band;
void main(){
 mat2 r=mat2(rot.x,rot.y,-rot.y,rot.x);
 vec3 world=vec3(r*p.xy/1300.,p.z/1300.+rot.z);
 vec3 v=world-eye;
 float z=dot(v,fwd);
 gl_Position=vec4(dot(v,side)*zoom.x,dot(v,sky)*zoom.y,z*1.0025-.30038,z);
 rgb=col.rgb;
 if(amber)rgb=mix(rgb,vec3(.95,.82,.71)*dot(rgb,vec3(.25,.65,.10)),.83);
 float fog=clamp(z*.008,0.,.9);
 rgb=mix(rgb,amber?vec3(.063,.056,.053):vec3(.081,.129,.156),fog);
 band=floor(col.a*255.+.5);
 tx=uv/226.;
}
`,
    PF = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 rgb;
in vec2 tx;
flat in float band;
uniform sampler2DArray scans;
out vec4 result;
void main(){
 vec3 grain=texture(scans,vec3(tx,band)).rgb;
 result=vec4(rgb*(grain*1.49+vec3(.319)),1.);
}
`
  function fastBake(data) {
    let a = new Uint8Array(data),
      s = new Int16Array(a.buffer)
    const albedo = [
      [0.36, 0.34, 0.29],
      [0.113, 0.11, 0.089],
      [0.205, 0.19, 0.153],
      [0.22, 0.232, 0.259],
      [0.134, 0.14, 0.134],
      [0.159, 0.148, 0.103],
      [0.096, 0.079, 0.058],
      [0.038, 0.038, 0.038],
      [0.44, 0.25, 0.1],
      [0.162, 0.036, 0.011],
      [0.16, 0.14, 0.13],
      [0.041, 0.058, 0.042],
      [0.012, 0.012, 0.012],
      [0.72, 0.66, 0.47],
    ]
    const glowing = [
      [1, 0.951, 0.853],
      [0.842, 0.779, 0.687],
      [0.872, 0.802, 0.72],
      [0.719, 0.79, 0.85],
      [1, 0.713, 0.457],
      [0.035, 0.055, 0.068],
      [0.085, 0.066, 0.05],
      [0.14, 0.107, 0.074],
      [0.21, 0.166, 0.138],
      [0.246, 0.216, 0.173],
      [0.36, 0.279, 0.207],
      [0.22, 0.26, 0.27],
    ]
    const layers = [0, 1, 2, 3, 2, 4, 5, 5, 5, 5, 5, 6, 1, 3]
    const sz = [4.25, 3.9, 3.4, 2.9, 2.84, 1.7, 1, 1, 1, 1.47, 1.6, 1.7, 1, 3]
    function film(x) {
      x = x * 0.445
      return Math.round(
        Math.min(1, Math.pow((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.455)) * 255,
      )
    }
    for (let i = 0; i < a.length; i += 20) {
      let j = i >> 1,
        m = s[j + 3],
        ao = a[i + 19] / 255
      for (let ch = 0; ch < 3; ch++) {
        let g = a[i + 16 + ch] / 255
        if (m >= 14) {
          a[i + 16 + ch] = glowing[m - 14][ch] * 255
          continue
        }
        let l = g * g * 1.92 + 0.015 + 0.009 * ch
        if (m == 2) {
          let xx = s[j] / 1300,
            yy = s[j + 1] / 1300,
            zz = s[j + 2] / 1300
          let d2 = (xx - 4.21) ** 2 + (yy - 0.14) ** 2 + (zz - 2.56) ** 2
          l =
            (0.136 + 0.068 * ch) * (0.64 + 0.18 * Math.max(0, 1 - Math.abs(zz - 2.45) * 0.44)) +
            0.41 * Math.min(l, 0.28) +
            [0.38, 0.18, 0.082][ch] / (1 + 4 * d2)
        }
        if (m === 0 || m === 1 || m === 3) l += 0.043 + ch * 0.024
        l *= 0.8 + 0.33 * ao
        if (m == 0) l += 0.029 + 0.02 * ch
        if (m == 6 || m == 7) l += 0.232
        if (m == 9) l = 0.59 * l + 0.327
        if (m == 4 || m == 5) l += 0.058
        const c = albedo[m][ch] * (m == 13 ? 0.96 : l)
        a[i + 16 + ch] = film(c + (m == 6 ? 0.014 : m == 7 ? 0.005 : 0.001))
      }
      a[i + 19] = m < 14 ? layers[m] : 0
      let sc = sz[m] || 4
      s[j + 6] = Math.round(s[j + 6] / sc)
      s[j + 7] = Math.round(s[j + 7] / sc)
    }
    return a
  }
  const presetNames = ['High', 'Balanced', 'Low', 'Performance', 'Cinematic', 'Ultra', 'Extreme']
  const $ = (s) => document.querySelector(s)
  const raw = !!payload.meta.raw,
    opt = new URLSearchParams(location.search),
    qa = opt.has('qa'),
    cinematic = opt.has('cinematic'),
    photo = cinematic || opt.has('photo'),
    printDefines = photo ? '\n#define PHOTO' + (cinematic ? '\n#define CINEMA' : '') : ''
  const ios = mobile && (appleMobile(navigator) || opt.get('mobile') === 'ios')
  const iosCinema = ios && cinematic
  const sweepFrames = ios && !opt.has('longTest') ? 60 : 150
  const interrupted = mobile && !qa ? benchmarkMarker() : null
  const safe = mobile && (opt.has('safe') || !!interrupted)
  let targetBuilds = 0
  const canvas = $('canvas'),
    stat = $('#stat'),
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    })
  let software = false
  let started = performance.now(),
    vbo = 0,
    texBytes = 0,
    renderer,
    card,
    mode = 1,
    mark = 0
  let cams = payload.meta.cam,
    sets = payload.meta.batches,
    ins = payload.meta.ins
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]),
    rotZ = (a, ang) => [
      a[0] * Math.cos(ang) - a[1] * Math.sin(ang),
      a[1] * Math.cos(ang) + a[0] * Math.sin(ang),
      a[2],
    ]
  // Extra shot marks use Z-up world coordinates and a 36 mm film gate.
  const studies = cinematic
    ? newStudies
    : [
        [11.6, 7.38, 7.23, 7.77, -0.32, 3.01, 17.55, 0.212],
        [10.98, 6.34, -11.92, 3.53, 2.04, 11.28, 14.58, -0.018],
      ]
  function aim([x, y, z, X, Y, Z, lens, roll]) {
    const yaw = Math.atan2(Y - y, X - x) - Math.PI / 2
    const tilt = Math.PI / 2 + Math.atan2(Z - z, Math.hypot(Y - y, X - x))
    const c = Math.cos(tilt / 2),
      s = Math.sin(tilt / 2)
    const a = (yaw + roll) * 0.5,
      b = (yaw - roll) * 0.5
    return [x, y, z, c * Math.cos(a), s * Math.cos(b), s * Math.sin(b), c * Math.sin(a), lens]
  }
  if (photo) {
    presetNames[6] = cinematic ? 'Cinematic+' : 'Photo'
    $('#quality').options[6].text = presetNames[6]
    if (cinematic) {
      $('#cinematic').remove()
      document.title = 'Deepwell · Cinematic'
      $('#ultra header span').textContent = 'CINEMATIC'
    }
    $('#east').href = cinematic ? '?photo' : '?extreme'
    $('#east').textContent = cinematic ? 'Photo' : 'Extreme'
    $('#foot').hidden = false
    cams = [...cams, ...studies.map(aim)]
    // The Blender Gallery mark passes through one of the new service risers.
    cams[1] = [10.42, 7.96, 6.65, ...cams[1].slice(3)]
    for (const title of ['Crossing', 'Deep shaft']) $('#view').add(new Option(title))
  } else if (qa) {
    cams = [...cams, ...studies.map(aim)]
  }
  const wait = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const infill = `
 rawP=p.xyz/1300.;
 // Offset the concrete infill inside the flared balustrade, away from its visible face.
 if((p.w==3.||p.w==4.)&&rawP.x>7.4&&rawP.x<17.47&&abs(rawP.y)>1.674&&abs(rawP.y)<3.41&&rawP.z>=-.485&&rawP.z<.003){
  rawP.y-=sign(rawP.y)*.014;
 }
`
  const deform = infill + sectionGLSL + PIERS
  const cache = cinematic && !raw && !opt.has('uncached')
  const selection = cache
    ? visibility(gl, opt.has('singleDraw') ? null : gl.getExtension('WEBGL_multi_draw'))
    : null
  const cachedPosition = `
 if(prepared!=0){
   rawP=bakedPosition;
   adjusted=prepared==2?bakedNormal:n.xy;
 } else {
   ${deform}
 }`
  const studioPosition = (material) =>
    cinematic && material
      ? 'vec3 rawP;vec2 adjusted;' + (cache ? cachedPosition : deform)
      : 'vec3 rawP;' + infill
  function program(quick, fast = false, plain = false, studio = false, material = null) {
    let pg = gl.createProgram()
    for (let [type, src] of [
      [
        gl.VERTEX_SHADER,
        studio
          ? (material ? VERT.replace('300 es', '300 es\n#define EXTREME') : VERT)
              .replace(
                'world=vec3(r*p.xy/1300.,p.z/1300.+rot.z);',
                `${studioPosition(material)}
 world=vec3(r*rawP.xy,rawP.z+rot.z);`,
              )
              .replace(
                'out vec2 tc;',
                (cinematic && material ? 'uniform bool gallery,castPier;' : '') +
                  (cache && material
                    ? 'uniform int prepared;layout(location=4) in vec3 bakedPosition;layout(location=5) in vec2 bakedNormal;'
                    : '') +
                  'out vec3 local;out vec2 tc;',
              )
              .replace(
                'N=vec3(r*n.xy,n.z);',
                cinematic && material ? 'N=normalize(vec3(r*adjusted,n.z));' : 'N=vec3(r*n.xy,n.z);',
              )
              .replace('vec3 v=world-eye;', 'local=p.xyz/1300.;vec3 v=world-eye;')
              .replace(
                'z*1.00083368-.1000417',
                photo && material ? 'z*1.00108334-.26' : 'z*1.0021678-.26',
              )
          : fast
            ? PV
            : VERT,
      ],
      [
        gl.FRAGMENT_SHADER,
        studio
          ? material
            ? ULTRA.replace('300 es', '300 es\n#define EXTREME' + printDefines)
                .replace('// EXTREME_MATERIAL', material + (photo ? '\n' + AGE : ''))
                .replace('// CINEMATIC_FIXTURES', cinematic ? FIXTURES : '')
                .replace('// CINEMATIC_TRANSPORT', cinematic ? TRANSPORT : '')
            : studio === 2
              ? ULTRA
              : STUDIO
          : fast
            ? plain === 2
              ? '#version 300 es\nprecision highp float;in vec3 rgb;out vec4 result;void main(){result=vec4(rgb,1.);}'
              : plain
                ? PF.replace('texture(scans,vec3(tx,band))', 'textureLod(scans,vec3(tx,band),2.)')
                : PF
            : quick
              ? FRAG.replace('300 es', '300 es\n#define QUICK')
              : FRAG,
      ],
    ]) {
      let sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(pg, sh)
      gl.deleteShader(sh)
    }
    gl.linkProgram(pg)
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pg))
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
    vbo += data.byteLength
    return b
  }
  let pos, yaw, pitch, side, fwd, sky, sx, sy, calls, tri, progs, readyMs
  let walker = null,
    upright = false
  function walkingUI() {
    if (!photo) return
    $('#walkToggle').textContent = walker ? 'Fly from here · F' : 'Walk from East 42 · F'
    $('#walkToggle').setAttribute('aria-pressed', String(!!walker))
    $('#motion').textContent = walker
      ? 'WASD to walk · Shift to run · Drag to look · Double-click to lock the mouse · Esc to release'
      : 'Drag to look · WASD to fly · Q / E down / up · Shift fast'
  }
  function toggleWalk() {
    if (busy || !photo) return
    if (walker) walker = null
    else {
      reset(0)
      upright = true
      walker = new Walker(cinematic && mode === 6)
      yaw = Math.PI - 0.299
      pitch = 0.063
      pos = walker.eye()
    }
    walkingUI()
    invalidateHistory()
    dirty = true
  }
  function reset(i = mark, cut = true) {
    if (cut) invalidateHistory()
    if (upright) {
      walker = null
      upright = false
      walkingUI()
    }
    mark = i
    pos = cams[i].slice(0, 3)
    yaw = 0
    pitch = 0
    if (cut) $('#view').selectedIndex = i
  }
  function basis() {
    if (upright) {
      side = [Math.sin(yaw), -Math.cos(yaw), 0]
      if (cinematic) side = side.map((x) => -x)
      fwd = [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)]
      sky = [-Math.cos(yaw) * Math.sin(pitch), -Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch)]
      if (cinematic && walker) {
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
      sx = (cinematic ? 24 : 21) / 18
      sy = (sx * canvas.width) / canvas.height
      return
    }
    let [x0, y0, z0, w, x, y, z, l] = cams[mark]
    side = rotZ([1 - 2 * y * y - 2 * z * z, 2 * (x * y + w * z), 2 * (x * z - w * y)], yaw)
    if (cinematic) side = side.map((x) => -x)
    let u = rotZ([2 * (x * y - w * z), 1 - 2 * x * x - 2 * z * z, 2 * (y * z + w * x)], yaw)
    let f = rotZ([-2 * (x * z + w * y), -2 * (y * z - w * x), 2 * x * x + 2 * y * y - 1], yaw)
    fwd = f.map((v, j) => v * Math.cos(pitch) + u[j] * Math.sin(pitch))
    sky = u.map((v, j) => v * Math.cos(pitch) - f[j] * Math.sin(pitch))
    sx = l / 18
    sy = (sx * canvas.width) / canvas.height
  }
  function resize(width) {
    const w = Number(width),
      h = Math.round(w / 2)
    // Setting even an unchanged canvas dimension resets its drawing buffer.
    // Only resize when the selected output size actually changes.
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    gl.viewport(0, 0, canvas.width, canvas.height)
    const native = $('#native').checked && !qa
    canvas.style.width = native
      ? Math.min(w / devicePixelRatio, innerWidth, innerHeight * 2) + 'px'
      : 'min(100vw, 200vh)'
    canvas.style.height = native
      ? Math.min(w / devicePixelRatio / 2, innerWidth / 2, innerHeight) + 'px'
      : 'min(50vw, 100vh)'
  }
  function setup(s, q, width) {
    if (q === 6 && !extreme) throw Error('Open ?extreme or select Extreme first')
    mode = q
    $('#quality').selectedIndex = mode
    reset(s)
    resize(width)
  }
  function draw() {
    basis()
    const cine = mode >= 4
    if (cine) startStudio()
    else if (targets) dropTargets()
    let p = progs[mode === 6 ? 7 : mode === 5 ? 6 : cine ? 5 : mode === 3 ? 3 : mode === 2 ? 2 : 0]
    gl.useProgram(p.pg)
    gl.texParameteri(
      gl.TEXTURE_2D_ARRAY,
      gl.TEXTURE_MIN_FILTER,
      mode >= 2 && !cine ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR,
    )
    if (cine) {
      if (photo && mode === 6) gl.clearColor(0.196, 0.197, 0.202, 1)
      else if (mark === 2 || mark === 4) gl.clearColor(0.265, 0.251, 0.236, 1)
      else gl.clearColor(0.25, 0.297, 0.322, 1)
    } else gl.clearColor(0.077, 0.098, 0.114, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    if (mode === 6) {
      gl.clearBufferfv(gl.COLOR, 1, new Float32Array(4))
      gl.uniform2fv(p.jitter, jitter)
    }
    gl.uniform3fv(p.eye, pos)
    gl.uniform3fv(p.side, side)
    gl.uniform3fv(p.sky, sky)
    gl.uniform3fv(p.fwd, fwd)
    gl.uniform2f(p.zoom, sx, sy)
    gl.uniform1i(p.amber, mark === 2 || mark === 4)
    let planes = [fwd, add(fwd, side, sx), add(fwd, side, -sx), add(fwd, sky, sy), add(fwd, sky, -sy)]
    const expanded = cinematic && mode === 6
    const margins = planes.map((v) => (expanded ? -1.42 * Math.hypot(...v) : -0.04))
    // Tile-based GPUs also store projected geometry per frame. Keep the
    // entire shaft, using the existing lighter meshes for distant floors.
    const compact = iosCinema && mode === 6
    const optimized = cache && mode === 6
    const clips = optimized
      ? planes.map((v, i) => {
          // Expand by one pixel of jitter in each direction and a millimetre for rounding.
          const n = i === 0 ? v : add(v, fwd, 1 / (i < 3 ? canvas.width : canvas.height))
          return [...n, 0.001 * Math.hypot(...n) - dot(pos, n)]
        })
      : null
    let lastPier, lastGallery, lastPrepared, lastVAO
    calls = 0
    tri = 0
    function submit(idx, level, ang, detail) {
      let c = Math.cos(ang),
        s = Math.sin(ang),
        dz = level * 4.94
      let lod = sets[idx].lod[detail]
      const row = idx === 0 ? (level + 78) % 6 : 0
      const baked = optimized && lod.baked?.[row === 1 || row === 4 ? row : 0]
      const pier = idx === 1 || idx === 2
      const gallery =
        pier ||
        (idx >= covers && (idx < castings || idx >= castings + 3)) ||
        (idx >= bayStart && idx < legend)
      let bound = false
      function bind() {
        if (cinematic && mode === 6 && lastPier !== pier) gl.uniform1i(p.castPier, (lastPier = pier))
        if (mode >= 5 && lastGallery !== gallery) gl.uniform1i(p.gallery, (lastGallery = gallery))
        const prepared = baked ? (row === 1 || row === 4 ? 2 : 1) : 0
        if (optimized && lastPrepared !== prepared) gl.uniform1i(p.prepared, (lastPrepared = prepared))
        if (mode === 3) {
          let need = detail === 5 || idx >= 3 ? progs[4] : progs[3]
          if (p !== need) {
            gl.useProgram(need.pg)
            p = need
            gl.uniform3fv(p.eye, pos)
            gl.uniform3fv(p.side, side)
            gl.uniform3fv(p.sky, sky)
            gl.uniform3fv(p.fwd, fwd)
            gl.uniform2f(p.zoom, sx, sy)
            gl.uniform1i(p.amber, mark === 2 || mark === 4)
          }
        }
        const vao = baked ? baked.vao : mode >= 2 && !cine ? lod.fast : lod.vao
        if (vao !== lastVAO) gl.bindVertexArray((lastVAO = vao))
        gl.uniform3f(p.rot, c, s, dz)
        bound = true
      }
      const groups = baked?.groups || (optimized && gallery && !pier && lod.detail)
      if (groups) {
        const triangles = selection.filter(groups, clips, c, s, dz)
        if (!triangles) return
        bind()
        calls += selection.flush()
        tri += triangles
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
        calls++
        tri += count / 3
        count = 0
      }
      for (let [offset, n, a, b, z, x, y, h] of lod.ranges) {
        let reject = false
        // Expand the original survey bounds for the displaced slab and rail.
        if (!raw)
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
    if (raw) {
      for (let i = 0; i < 3; i++) for (let [level, angle] of ins[i]) submit(i, level, angle, 0)
    } else {
      let origin = Math.floor((pos[2] + 0.08) / 4.94),
        limit = (Math.abs(fwd[2]) > 0.67 ? [28, 18, 9, 7, 29, 29, 29] : [9, 6, 3, 2, 10, 12, 12])[mode]
      if (photo && mode === 6) limit = Math.abs(fwd[2]) > 0.65 ? 49 : Math.abs(fwd[2]) > 0.32 ? 20 : 13
      let focus = origin
      if (fwd[2] < -0.28) focus--
      for (let d = 0; d <= limit; d++)
        for (let sign of d ? [1, -1] : [1]) {
          let k = origin + sign * d
          if (photo ? k < -78 || k > 41 : k < -20 || k > 31) continue
          // Reject the complete bounding cylinder before submitting any VAOs.
          if (
            photo &&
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
            real = d <= 1,
            at = Math.atan2(pos[1], pos[0])
          for (let a of [ang, ang + Math.PI]) {
            let facing = Math.cos(at - a - 0.3) > -0.24
            let q =
              mode === 3
                ? k === focus && Math.cos(at - a - 0.3) > 0
                  ? Math.abs(fwd[2]) > 0.67
                    ? 3
                    : 2
                  : 5
                : mode == 0
                  ? d <= 1 && facing
                    ? 0
                    : d <= 2
                      ? 1
                      : d <= 4
                        ? 2
                        : 3
                  : mode == 1
                    ? real && facing
                      ? 1
                      : d <= 2
                        ? 2
                        : 3
                    : k === focus && facing
                      ? 2
                      : 3
            if (cine)
              q =
                d <= 1 && facing && Math.abs(fwd[2]) < 0.68
                  ? 6
                  : d <= 1 && facing
                    ? 0
                    : d <= 2
                      ? 1
                      : d <= 4
                        ? 2
                        : 3
            if (mode >= 5) {
              if (d <= 1 && facing && Math.abs(fwd[2]) < 0.8) q = 6
              if (Math.abs(fwd[2]) > 0.67 && d >= 3 && d <= 10) q = d < 5 ? 1 : 2
            }
            if (photo && mode === 6) {
              if (d >= 9) q = 4
              else if (d >= 5) q = 3
              else if (d >= 3) q = 2
              if (d === 1 && Math.abs(fwd[2]) < 0.65) q = facing ? 1 : 2
            }
            if (compact && d > 0) {
              const distant = d === 1 ? 1 : d === 2 ? 2 : d <= 5 ? 3 : 4
              q = q === 6 ? distant : Math.max(q, distant)
            }
            submit(0, k, a, q)
            if (cinematic && mode === 6) {
              if (d <= (compact ? 1 : 3)) submit(castings, k, a, 0)
              if (d <= 14 && k * 4.94 > pos[2] + 0.25)
                submit(castings + 1 + (Math.abs(k * 3 + Math.round(a / Math.PI)) % 2), k, a, 0)
            }
            if (photo && mode === 6 && d <= (cinematic ? 15 : 6) && k * 4.94 + 4.7 > pos[2])
              submit(soffit, k, a, 0)
            if (mode >= 5 && d <= 2 && facing) submit(12, k, a, 0)
          }
          let l =
            mode === 3
              ? 5
              : mode === 0 || cine
                ? d === 0
                  ? 0
                  : d <= 2
                    ? 1
                    : d <= 3
                      ? 2
                      : 3
                : mode == 1
                  ? d == 0
                    ? 1
                    : d == 1
                      ? 2
                      : 3
                  : 3
          if (mode >= 5) {
            l = d === 0 ? 6 : d === 1 ? 0 : d <= 2 ? 1 : d <= 4 ? 2 : 3
            if (Math.abs(fwd[2]) > 0.67) l = d === 0 ? 6 : d < 3 ? 0 : d < 6 ? 1 : d < 14 ? 2 : 3
          }
          if (photo && mode === 6) {
            for (const base of [0, Math.PI]) {
              // The east side opens to the gallery. The service trunks
              // and return pipes run in the opposite half of the shaft.
              if (!cinematic || base !== 0) submit(d <= 3 ? risers : risers + 1, k, base, 0)
              if (cinematic)
                submit(castings + (d <= (compact ? 2 : 5) ? 6 : 7), k, base - (36.6 * Math.PI) / 180, 0)
            }
            if (k === 41) submit(crown, 42, 0, 0)
            if (k === -78) submit(crown + 1, -78, 0, 0)
            if (d <= 5 && k * 4.94 - 0.6 > pos[2]) submit(covers, k, ang, 0)
            if (d >= 16) l = 4
            else if (d >= 5) l = 3
            else if (d >= 3) l = 2
            else if (d > 0) l = d === 1 ? 1 : 2
            if (compact) l = d === 0 ? 6 : d === 1 ? 1 : d <= 3 ? 2 : d <= 9 ? 3 : 4
            else if (cinematic) l = d <= 4 ? 6 : d <= 9 ? 0 : d <= 16 ? 1 : d <= 25 ? 2 : 3
            if (d <= 2 && (cinematic || Math.abs(k) > 4)) {
              const label = String(42 - k)
              submit(legend, k, ang, 0)
              for (let i = 0; i < label.length; i++) {
                const slot = label.length === 3 ? 3 + i : label.length === 2 ? 1 + i : 0
                submit(legend + 1 + 6 * Number(label[i]) + slot, k, ang, 0)
              }
            }
          }
          if (photo && mode === 6 && d <= 5) {
            // A return replaces the blank parapet at selected services stacks.
            // Leave the two bridge axes open, including their bell mouths.
            const returns = cinematic
              ? [1, 2, 3, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17]
              : [1, 3, 6, 8, 11, 14, 16]
            for (const j of returns) {
              if ((j + (Math.abs(k) % 2)) % 3 === 0) continue
              const stack = (j + 6 * k + 540) % 18
              if (cinematic) {
                // Stagger replacement work in vertical banks. Respect the
                // projecting windows and the two open bridge axes above.
                const course = Math.floor((k + 2) / 5)
                if ((stack * 19 + course * 3 + 140) % 11 < 4) continue
              } else if ((stack * 11 + Math.floor(k / 3) + 72) % 7 < 2) continue
              const style = (7 * stack + Math.floor(k / (cinematic ? 4 : 2)) + 48) % 3
              submit(bayStart + style, k, ang + (j * Math.PI) / 9, 0)
              if (cinematic && (stack * 7 + k + 120) % 7 < 2)
                submit(castings + 3 + style, k, ang + (j * Math.PI) / 9, 0)
            }
          }
          submit((Math.abs(k) % 2) + 1, k, k === 1 && mode < 5 ? 0 : ang, l)
        }
    }
    if (!(cinematic && mode === 6))
      for (let i = 3; i < 12; i++)
        if (raw || Math.abs((i - 7) * 4.94 - pos[2]) < (mode === 3 ? 7 : mode === 2 ? 6 : 14))
          submit(i, 0, 0, mode >= 2 && !cine ? 1 : 0)
    if (cine) finishStudio()
  }
  const sample = new Uint8Array(4)
  function sync() {
    gl.readPixels(canvas.width >> 1, canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL rendering failed')
  }
  function picture(i, q, w, frames = 1) {
    setup(i, q, w)
    for (let f = 0; f < frames; f++) draw()
    sync()
    return { url: canvas.toDataURL('image/png'), tri, calls }
  }
  function stats(t) {
    let arr = t.slice().sort((a, b) => a - b),
      mean = t.reduce((x, y) => x + y, 0) / t.length
    return {
      frames: t.length,
      meanMs: mean,
      fps: 1000 / mean,
      over33Ms: t.filter((x) => x > 1000 / 30).length,
      worstMs: arr.at(-1),
      medianMs: arr[Math.floor(arr.length * 0.5)],
      p95Ms: arr[Math.ceil(arr.length * 0.95) - 1],
    }
  }
  let busy = false,
    dirty = true,
    last = 0,
    abortTest = false
  async function measure(view, q, width, n, per = true) {
    setup(view, q, width)
    busy = true
    let t = [],
      cpu = [],
      tris = 0,
      dc = 0
    for (let i = -3; i < n; i++) {
      await wait()
      let a = (i * Math.PI * 2) / n
      reset(view, false)
      yaw = 0.13 * Math.sin(a)
      pitch = 0.052 * Math.cos(a)
      basis()
      pos = add(add(pos, side, 0.49 * Math.sin(a)), fwd, 0.19 * Math.cos(a))
      let t0 = performance.now()
      draw()
      let t1 = performance.now()
      sync()
      let t2 = performance.now()
      if (i >= 0) {
        t.push(t2 - t0)
        cpu.push(t1 - t0)
        tris += tri
        dc += calls
      }
    }
    let ans = {
      preset: raw ? 'Original' : presetNames[q],
      shot: view,
      width,
      height: canvas.height,
      samples: q >= 4 && $('#ms').checked ? MS : 0,
      ...stats(t),
      cpuSubmissionMs: stats(cpu).meanMs,
      triangles: Math.round(tris / n),
      drawCalls: Math.round(dc / n),
      times: t,
    }
    reset(view)
    draw()
    busy = false
    last = performance.now()
    return ans
  }
  async function run() {
    if (!gl) throw Error('WebGL2 is unavailable on this browser.')
    let ext = gl.getExtension('WEBGL_debug_renderer_info')
    renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    software = /llvmpipe|swiftshader|software|basic render/i.test(renderer)
    if (!qa && !software) {
      $('#quality').selectedIndex = mode = 5
      $('#res').value = mobile ? 1600 : 2560
    }
    if (software && !raw && !qa) {
      $('#quality').selectedIndex = mode = 3
      $('#res').value = 640
      $('#native').checked = !photo
    }
    progs = [
      program(false),
      null,
      program(false, true),
      program(false, true, true),
      program(false, true, 2),
      program(false, false, false, true),
      program(false, false, false, 2),
    ]
    let tx = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx)
    const scanSize = mobile ? 512 : 1024
    const mipCount = Math.log2(scanSize) + 1
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mipCount, gl.RGBA8, scanSize, scanSize, 14)
    texBytes = (14 * 4 * (4 ** mipCount - 1)) / 3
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
    let loaded
    if (mobile) {
      for (const [id, src] of payload.images.entries()) await uploadScan(src, id)
    } else loaded = Promise.all(payload.images.map(uploadScan))
    await MeshoptDecoder.ready
    let file = payload.file
    function decode([off, len], n, stride, type) {
      let dst = new Uint8Array(n * stride)
      MeshoptDecoder.decodeGltfBuffer(dst, n, stride, file.subarray(off, off + len), type)
      return dst
    }
    const baker = cache ? sectionBaker(gl, deform, false) : null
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
      if (cinematic && index >= 3 && index < 12) typeOnBoard(values, ((index - 7) * Math.PI * 2) / 3)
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
                vbo += result.data.byteLength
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
      if (!raw) {
        buffer(gl.ARRAY_BUFFER, fastBake(values))
        for (let l of m.lod.slice(m.lod.length <= 2 ? 0 : 2)) {
          gl.bindVertexArray((l.fast = gl.createVertexArray()))
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l.ebo)
          for (let [i, n, type, norm, off] of [
            [0, 4, gl.SHORT, false, 0],
            [2, 2, gl.SHORT, false, 12],
            [3, 4, gl.UNSIGNED_BYTE, true, 16],
          ]) {
            gl.vertexAttribPointer(i, n, type, norm, 20, off)
            gl.enableVertexAttribArray(i)
          }
        }
      }
    }
    baker?.dispose()
    fan?.dispose()
    if (!raw) {
      sets[0].lod.push(silhouette(true))
      ;[sets[0].lod[6], sets[0].lod[5]] = [sets[0].lod[5], sets[0].lod[6]]
      let far = silhouette(false)
      for (let i of [1, 2]) sets[i].lod.splice(5, 0, far)
      sets.push({ lod: [fittings()] })
    }
    await loaded
    file = payload.file = ''
    payload.images = []
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    await studioMaps()
    await ultraMaps()
    let loadError = ''
    if ((photo || opt.has('extreme')) && !raw) {
      $('#message').textContent = 'Loading Extreme lighting and relief…'
      try {
        await loadExtreme()
        $('#quality').selectedIndex = mode = 6
        $('#res').value =
          software && !mobile ? 640 : mobile || matchMedia('(pointer:coarse)').matches ? 1600 : 1920
      } catch (error) {
        if (qa) throw error
        loadError = 'Extreme could not start. ' + error.message
      }
    }
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    if (safe || iosCinema) {
      $('#res').value = iosCinema ? (safe ? 960 : 1280) : 1280
      $('#ms').checked = false
    }
    resize(qa ? 640 : $('#res').value)
    reset(Math.max(0, Math.min(cams.length - 1, Number.parseInt(opt.get('shot')) || 0)))
    if (photo && opt.has('ground') && !qa) toggleWalk()
    if (raw) mode = 0
    draw()
    sync()
    readyMs = performance.now() - started
    $('#message').hidden = true
    window.trial = {
      ...(photo
        ? {
            pose: () => ({
              pos: [...pos],
              yaw,
              pitch,
              walking: !!walker,
              level: walker ? 42 - walker.level : null,
              mode,
            }),
          }
        : {}),
      picture,
      measure,
      renderer,
      readyMs,
      get texBytes() {
        return texBytes
      },
      vbo,
      get memory() {
        const buffers = targets?.bytes || 0
        return {
          mobile,
          safe,
          compressed: [...compressed],
          textures: Math.round(texBytes),
          geometry: vbo,
          buffers,
          targetBuilds,
          total: Math.round(texBytes + vbo + buffers),
        }
      },
      version: gl.getParameter(gl.VERSION),
      raw,
    }
    if (qa) {
      window.trial.study = (pose, q, w, n = 1) => {
        const id = pose[2] < 0 ? 4 : 3
        const saved = cams[id]
        try {
          cams[id] = aim(pose)
          return picture(id, q, w, n)
        } finally {
          cams[id] = saved
        }
      }
      return
    }
    $('main').hidden = false
    if (software) stat.textContent = 'Software graphics detected'
    if (ios) {
      stat.textContent = 'iOS · Test all views runs ' + sweepFrames + ' frames per view in short bursts.'
    }
    if (safe) {
      stat.textContent =
        (interrupted ? 'Previous test interrupted at ' + interrupted + '\n' : '') +
        'Recovery settings · ' +
        canvas.width +
        ' × ' +
        canvas.height +
        ' · MSAA off'
    }
    if (loadError) stat.textContent = loadError
    for (const e of document.querySelectorAll('select,#native,#ms'))
      e.addEventListener('change', () => {
        stat.textContent = ''
      })
    $('#ms').onchange = () => {
      dirty = true
    }
    $('#native').onchange = () => {
      resize($('#res').value)
      dirty = true
    }
    $('#view').onchange = () => {
      reset($('#view').selectedIndex)
      dirty = true
    }
    $('#res').onchange = () => {
      resize($('#res').value)
      dirty = true
    }
    let compareExtreme = mode === 6
    async function setMode() {
      if ($('#quality').selectedIndex === 6 && !extreme) {
        busy = true
        const controls = [...document.querySelectorAll('main button,main input,select')].filter(
          (c) => !c.disabled,
        )
        controls.forEach((c) => (c.disabled = true))
        stat.textContent = 'Loading Extreme lighting and relief…'
        try {
          await loadExtreme()
          stat.textContent = ''
        } catch (error) {
          $('#quality').selectedIndex = mode
          stat.textContent = 'Extreme could not start. ' + error.message
        } finally {
          controls.forEach((c) => (c.disabled = false))
          busy = false
        }
      }
      mode = $('#quality').selectedIndex
      if (cinematic && walker) {
        walker.cinema = mode === 6
        walker.move(0, 0)
        pos = walker.eye()
      }
      if (mode === 6) compareExtreme = true
      if (mode < 5) compareExtreme = false
      invalidateHistory()
      dirty = true
      $('header span').textContent = mode === 6 ? presetNames[6].toUpperCase() : 'ULTRA'
      document.title =
        mode === 6 ? 'Deepwell ' + presetNames[6] + ' · WebGL2' : 'Deepwell Ultra · WebGL2'
      $('#compareHelp').textContent =
        'B compares Ultra and ' +
        (compareExtreme ? presetNames[6] : 'Cinematic') +
        ' from the same position.'
      $('#compare').textContent =
        mode === 5 ? (compareExtreme ? presetNames[6] + ' · B' : 'Cinematic · B') : 'Ultra · B'
      $('#ms').disabled = mode < 4 || !MS
      $('#ms').parentElement.style.opacity = mode >= 4 ? '1' : '.48'
    }
    setMode()
    $('#quality').onchange = setMode
    if (photo) {
      $('#walkToggle').onclick = toggleWalk
      canvas.ondblclick = async () => {
        if (busy || !canvas.requestPointerLock) return
        try {
          await canvas.requestPointerLock()
        } catch {
          stat.textContent = 'Mouse lock unavailable. Drag to look.'
        }
      }
    }
    function compare() {
      if (busy) return
      $('#quality').selectedIndex = mode === 5 ? (compareExtreme ? 6 : 4) : 5
      setMode()
      stat.textContent = ''
    }
    $('#compare').onclick = compare
    $('#shot').onclick = () => {
      if (busy) return
      draw()
      let name = 'Deepwell-' + $('#quality').value + '-' + canvas.width + 'x' + canvas.height + '.png'
      canvas.toBlob((file) => {
        if (!file) return
        let a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 12000)
      }, 'image/png')
    }
    $('#reset').onclick = () => {
      reset()
      dirty = true
    }
    window.onresize = () => {
      if (!busy) {
        resize($('#res').value)
        dirty = true
      }
    }
    let names = ['East 42', 'Gallery', 'Shaft', 'Crossing', 'Deep shaft']
    async function profile(target = 0, all = false) {
      if (busy) return
      const controls = document.querySelectorAll('main button,main input,select')
      controls.forEach((c) => (c.disabled = true))
      busy = true
      $('main').hidden = true
      $('#eye').hidden = true
      const initial = [mode, +$('#res').value]
      abortTest = false
      const original = { mark, pos: [...pos], yaw, pitch, walker, upright }
      $('#timing').hidden = false
      function caption(msg) {
        $('#timing').textContent = msg + (mobile ? '  ·  Tap to stop' : '  ·  Esc to stop')
        if (!mobile) return
        const settings = label({
          preset: presetNames[initial[0]],
          width: initial[1],
          height: initial[1] / 2,
          samples: $('#ms').checked ? MS : 0,
        })
        benchmarkMarker(all ? [msg, settings, ...results.map(line)].join('\n') : msg)
      }
      function line(r) {
        return (
          names[r.shot].padEnd(9) +
          r.fps.toFixed(1).padStart(5) +
          ' fps  ' +
          r.medianMs.toFixed(1) +
          ' ms  ' +
          r.p95Ms.toFixed(1) +
          ' ms p95' +
          (r.gpuMs ? '  ·  GPU ' + r.gpuMs.toFixed(1) + ' ms' : '')
        )
      }
      function label(r) {
        return (
          r.preset +
          ' · ' +
          r.width +
          ' × ' +
          r.height +
          (['Cinematic', 'Ultra', presetNames[6]].includes(r.preset)
            ? ' · ' + (r.samples ? r.samples + '× MSAA' : r.preset === presetNames[6] ? 'TAA' : 'FXAA')
            : '')
        )
      }
      const choices = target
        ? software
          ? [
              [3, 960],
              [3, 640],
              [3, 480],
            ]
          : [
              ...(initial[0] === 6
                ? [
                    [6, 2560],
                    [6, 1920],
                    [6, 1600],
                    [6, 1280],
                  ]
                : []),
              [5, 3024],
              [5, 2560],
              [5, 1920],
              [5, 1600],
              [4, 1920],
              [4, 1280],
              [0, 1920],
              [0, 1280],
              [1, 1280],
              [1, 960],
              [2, 960],
              [3, 960],
              [3, 640],
              [3, 480],
            ]
        : [initial]
      const results = []
      let r,
        met = false
      function reaches(d) {
        return d.fps >= target * 0.985 && d.p95Ms <= (target === 30 ? 1000 / 30 : 18)
      }
      try {
        if (all) {
          for (let i = 0; i < cams.length; i++) {
            const title = i + 1 + ' / ' + cams.length + ' · ' + names[i]
            const progress = (count) => caption(title + ' · ' + count + '/' + sweepFrames)
            caption(title)
            const view = await window.benchLive(i, ...initial, sweepFrames, ios ? progress : null)
            results.push(view)
            if (ios && i + 1 < cams.length) {
              caption(title + ' finished')
              await rest(500)
            }
          }
          const memory = window.trial.memory
          window.lastBench = { renderer, results, goal: 60, all: true, memory }
          stat.textContent =
            label(results[0]) +
            ' · ' +
            results[0].frames +
            ' frames each' +
            (ios ? ' · paced' : '') +
            '\n' +
            results.map(line).join('\n') +
            '\n' +
            renderer
          if (mobile) {
            const maps = ['WebP', 'ASTC + WebP', 'ASTC'][memory.compressed.length]
            stat.textContent +=
              '\nMobile · ' + maps + ' · ~' + Math.round(memory.total / 1e6) + ' MB graphics'
          }
          return
        }
        for (let [q, w] of choices) {
          // Do not probe desktop resolutions on a constrained device.
          if (target && mobile && w > (iosCinema ? (safe ? 960 : 1280) : safe ? 1280 : 1600)) continue
          caption(names[mark] + ' · ' + presetNames[q] + ' · ' + w + ' px')
          $('#res').value = w
          stat.textContent =
            (target ? 'Testing ' + target + ' fps · ' : 'Timing · ') +
            presetNames[q] +
            ' · ' +
            w +
            ' × ' +
            w / 2
          r = await window.benchLive(mark, q, w, target ? 42 : 150)
          if (target && reaches(r)) {
            stat.textContent = 'Checking ' + presetNames[q] + ' over 120 frames…'
            r = await window.benchLive(mark, q, w, 120)
          }
          results.push(r)
          if (!target || reaches(r)) {
            met = true
            break
          }
        }
        if (!met) r = results.reduce((a, b) => (b.p95Ms < a.p95Ms ? b : a))
        $('#res').value = r.width
        $('#quality').selectedIndex = mode = presetNames.indexOf(r.preset)
        window.lastBench = { results, renderer, selected: r, met, goal: target }
        stat.textContent =
          (target
            ? (met ? 'Selected for ' + target + ' fps' : 'Target missed · fastest p95') + '\n'
            : '') +
          r.fps.toFixed(1) +
          ' fps · ' +
          r.medianMs.toFixed(1) +
          ' ms median · ' +
          r.p95Ms.toFixed(1) +
          ' ms p95' +
          (r.gpuMs ? ' · GPU ' + r.gpuMs.toFixed(1) + ' ms' : '') +
          '\n' +
          r.triangles.toLocaleString() +
          ' triangles · ' +
          r.drawCalls +
          ' calls · ' +
          r.frames +
          ' frames\n' +
          label(r) +
          '\n' +
          renderer
      } catch (e) {
        stat.textContent = e.message
        if (mobile && all && results.length) {
          stat.textContent += '\n' + label(results[0]) + '\n' + results.map(line).join('\n')
        }
        if (!abortTest) console.error(e)
        $('#res').value = initial[1]
        $('#quality').selectedIndex = initial[0]
      } finally {
        if (mobile && !gl.isContextLost()) benchmarkMarker(null)
        $('#timing').hidden = true
        $('main').hidden = false
        $('#eye').hidden = true
        busy = false
        abortTest = false
        controls.forEach((c) => (c.disabled = false))
        setMode()
        resize($('#res').value)
        reset(original.mark)
        pos = original.pos
        yaw = original.yaw
        pitch = original.pitch
        upright = original.upright
        walker = original.walker
        walkingUI()
        dirty = true
      }
    }
    $('#timing').onclick = () => {
      abortTest = true
    }
    $('#all').onclick = () => profile(0, true)
    $('#bench').onclick = () => profile()
    $('#tune30').onclick = () => profile(30)
    $('#tune60').onclick = () => profile(60)
    const held = new Set()
    const toggle = () => {
      $('main').hidden = !$('main').hidden
      $('#eye').hidden = !$('main').hidden
    }
    $('#eye').onclick = toggle
    $('#hide').onclick = toggle
    if (photo && !loadError && !safe && !opt.has('controls')) {
      $('#eye').textContent = 'Controls · H'
      toggle()
    }
    window.onkeydown = (e) => {
      if (
        !busy &&
        ['Digit1', 'Digit2', 'Digit3'].includes(e.code) &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.target.tagName !== 'SELECT'
      ) {
        const [i, x, y, z, u, v] = [
          [0, 7.52, -0.64, 1.59, 0.36, -0.084],
          [0, 5.07, 2.68, 2.17, -0.7, 0.199],
          [1, 9.73, 5.5, 9.7, 0.4, -0.3],
        ][Number(e.code.slice(-1)) - 1]
        reset(i)
        pos = [x, y, z]
        yaw = u
        pitch = v
        dirty = true
        return
      }
      if (e.code === 'Escape' && busy) {
        abortTest = true
        return
      }
      if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey) toggleWalk()
      if (e.code === 'KeyB' && !e.repeat) compare()
      held.add(e.code)
      if (!busy && e.code === 'KeyH' && !e.repeat) toggle()
    }
    window.onkeyup = (e) => held.delete(e.code)
    window.onblur = () => held.clear()
    canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId)
    canvas.onpointermove = (e) => {
      if (!busy && (canvas.hasPointerCapture(e.pointerId) || document.pointerLockElement === canvas)) {
        yaw -= e.movementX * (cinematic ? -0.003 : 0.003)
        pitch = Math.max(-1.55, Math.min(1.55, pitch - e.movementY * 0.003))
        dirty = true
      }
    }
    function step(t) {
      if (mobile && gl.isContextLost()) return
      requestAnimationFrame(step)
      let dt = Math.min(0.15, (t - last) * 0.001)
      last = t
      if (busy) return
      if (walker) {
        if (walker.advance(dt, held, yaw, $('#bob').checked, cinematic ? -1 : 1)) {
          pos = walker.eye()
          dirty = true
        }
      } else if (held.size) {
        let speed = (held.has('ShiftLeft') ? 6 : 2.8) * dt
        for (let [v, a, b] of [
          [side, 'KeyD', 'KeyA'],
          [fwd, 'KeyW', 'KeyS'],
          [[0, 0, 1], 'KeyE', 'KeyQ'],
        ]) {
          pos = add(pos, v, (held.has(a) - held.has(b)) * speed)
        }
        dirty = true
      }
      if (dirty || settle > 0) {
        draw()
        settle = dirty ? (mode === 6 && !software ? 5 : 0) : Math.max(0, settle - 1)
        dirty = false
      }
    }
    requestAnimationFrame(step)
  }

  // A completed block has no outstanding iOS GPU work. Leave the page
  // responsive to touch and keep recovery writes outside measured intervals.
  async function rest(ms) {
    await new Promise((resolve) => setTimeout(resolve, ms))
    if (abortTest) throw Error('Benchmark stopped')
    await wait()
  }
  window.benchLive = async (view, q, width, n, progress) => {
    const managed = busy
    setup(view, q, width)
    busy = true
    let t = [],
      cpu = [],
      tris = 0,
      dc = 0,
      prev
    // Sample GPU time independently of requestAnimationFrame cadence where the browser allows it.
    let timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      pending = [],
      times = []
    function collect() {
      if (!timer) return
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        for (let query of pending) gl.deleteQuery(query)
        pending = []
        times = []
        timer = null
        return
      }
      while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        let q = pending.shift(),
          ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6
        if (ms > 0) times.push(ms)
        gl.deleteQuery(q)
      }
    }
    // Limit iOS to one outstanding frame, including warmup. Poll without
    // blocking WebKit's main thread or forcing a pixel transfer to the CPU.
    const fences = []
    async function present() {
      if (mobile) {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        if (!fence) throw Error('Unable to synchronize graphics. Retry with lower settings.')
        fences.push(fence)
        if (ios) gl.flush()
      }
      await wait()
      if (fences.length < (ios ? 1 : 3)) return
      const oldest = fences[0]
      for (let n = 0; ; n++) {
        const status = gl.clientWaitSync(oldest, 0, 0)
        if (status === gl.WAIT_FAILED || gl.isContextLost() || n > 180)
          throw Error('GPU stopped responding. Retry with MSAA off.')
        if (status !== gl.TIMEOUT_EXPIRED) break
        if (abortTest) throw Error('Benchmark stopped')
        await wait()
      }
      gl.deleteSync(fences.shift())
    }
    try {
      function frame(i) {
        if (gl.isContextLost()) throw Error('WebGL context lost')
        if (abortTest) throw Error('Benchmark stopped')
        let a = (i * Math.PI * 2) / n
        reset(view, false)
        yaw = 0.13 * Math.sin(a)
        pitch = 0.052 * Math.cos(a)
        basis()
        pos = add(add(pos, side, 0.49 * Math.sin(a)), fwd, 0.19 * Math.cos(a))
        draw()
      }
      for (let i = -6; i < 0; i++) {
        if (!mobile || i === -6) await wait()
        frame(i)
        if (mobile) await present()
      }
      if (!ios) sync()
      else if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL warmup failed')
      await wait()
      prev = performance.now()
      for (let i = 0; i < n; i++) {
        if (abortTest) throw Error('Benchmark stopped')
        let query = timer && i % 8 === 0 ? gl.createQuery() : null
        if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
        let before = performance.now()
        frame(i)
        cpu.push(performance.now() - before)
        if (query) {
          gl.endQuery(timer.TIME_ELAPSED_EXT)
          pending.push(query)
        }
        if (i % 8 === 7) collect()
        tris += tri
        dc += calls
        await present()
        if (i === n - 1 && !ios) sync()
        let now = performance.now()
        t.push(now - prev)
        prev = now
        if (progress && i + 1 < n && (i + 1) % 20 === 0) {
          if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL rendering failed')
          progress(i + 1)
          await rest(200)
          prev = performance.now()
        }
      }
      if (ios && gl.getError() !== gl.NO_ERROR) throw Error('WebGL rendering failed')
      let ans = {
        preset: raw ? 'Original' : presetNames[q],
        shot: view,
        width,
        height: canvas.height,
        samples: q >= 4 && $('#ms').checked ? MS : 0,
        ...stats(t),
        cpuSubmissionMs: stats(cpu).meanMs,
        triangles: Math.round(tris / n),
        drawCalls: Math.round(dc / n),
        times: t,
      }
      collect()
      if (times.length >= 3) {
        ans.gpuMs = stats(times).medianMs
        ans.gpuSamples = times
      }
      if (!managed) {
        reset(view)
        draw()
      }
      return ans
    } finally {
      busy = managed
      last = performance.now()
      for (const fence of fences) gl.deleteSync(fence)
      for (let query of pending) gl.deleteQuery(query)
    }
  }

  return run()
}
