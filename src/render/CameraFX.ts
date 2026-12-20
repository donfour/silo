import * as THREE from 'three'
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  Effect,
  EffectAttribute,
  BlendFunction,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
  FXAAEffect,
} from 'postprocessing'

// Symmetric depth samples cancel the slope on flat surfaces. Weight contact by
// the world-space gap to keep distant rails from darkening unrelated walls.
function occlusion() {
  return new Effect(
    'Crevices',
    `
 float atDepth(vec2 uv){
   return cameraNear*cameraFar/(cameraFar-readDepth(uv)*(cameraFar-cameraNear));
 }
 void mainImage(const in vec4 src,const in vec2 uv,const in float depth,out vec4 dst){
    float z=atDepth(uv);
    float rotation=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*.84;
    vec2 dir=vec2(cos(rotation),sin(rotation));
    float amount=0.;
    for(int j=0;j<10;j++){
     float f=float(j)*.1;
     float radius=min(54.,max(1.3,resolution.y*(.013+.38*f*f)/max(.5,z)));
     vec2 shift=texelSize*radius*dir;
     vec2 delta=z-vec2(atDepth(uv-shift),atDepth(uv+shift));
     vec2 weight=1.-smoothstep(vec2(.16),vec2(.71+.57*f),abs(delta));
     float m=radius*z/resolution.y*1.16;
     vec2 sine=delta*inversesqrt(vec2(m*m)+delta*delta);
     amount+=max(0.,dot(sine,weight)-.094);
     dir=mat2(-.737,.676,-.676,-.737)*dir;
    }
    dst=vec4(src.rgb*exp(-amount*.118*(1.-smoothstep(15.,44.,z))),src.a);
 }`,
    { attributes: EffectAttribute.DEPTH, blendFunction: BlendFunction.NORMAL },
  )
}
// Camera transfer blur lowers high-frequency stair aliasing and spreads bright
// edges. The tap radius grows at the periphery of the image.
function lens() {
  return new Effect(
    'Lens',
    `
  void mainImage(const in vec4 src,const in vec2 uv,out vec4 dst) {
    vec2 p=uv-.5;
    vec2 d=texelSize*clamp(resolution.y/880.,.61,1.45)*(.55+.95*dot(p,p));
    vec3 c=texture2D(inputBuffer,uv+d).rgb+texture2D(inputBuffer,uv-d).rgb;
    c+=texture2D(inputBuffer,uv+vec2(d.x,-d.y)).rgb+texture2D(inputBuffer,uv+vec2(-d.x,d.y)).rgb;
    vec3 axial=texture2D(inputBuffer,uv+vec2(d.x,0.)).rgb+texture2D(inputBuffer,uv-vec2(d.x,0.)).rgb;
    axial+=texture2D(inputBuffer,uv+vec2(0.,d.y)).rgb+texture2D(inputBuffer,uv-vec2(0.,d.y)).rgb;
    dst=vec4(src.rgb*.424+.06*c+.084*axial,src.a);
  }`,
    { attributes: EffectAttribute.CONVOLUTION, blendFunction: BlendFunction.NORMAL },
  )
}

function printFilm() {
  return new Effect(
    'Print',
    `
 void mainImage(const in vec4 src,const in vec2 uv,out vec4 dst){
  vec2 p=uv-.5;
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
  float l=dot(src.rgb,vec3(.2126,.7152,.0722));
  vec3 c=mix(vec3(l),src.rgb,.83);
  float blue=smoothstep(.002,.016,c.b-c.r);
  c=c*vec3(1.,.986,.94)+mix(vec3(.0023,.0021,.0021),vec3(.0048,.006,.0065),blue)*(1.-l);
  c*=1.-.89*dot(p,p);
  dst=vec4(c+grain*(.0019+.014*sqrt(l)),1.);
 }`,
    { blendFunction: BlendFunction.NORMAL },
  )
}
export class CameraFX {
  fx?: EffectComposer
  constructor(
    public renderer: THREE.WebGLRenderer,
    public scene: THREE.Scene,
    public camera: THREE.PerspectiveCamera,
  ) {
    renderer.info.autoReset = false
  }
  configure(q: number) {
    this.fx?.dispose()
    const r = this.renderer
    const hdr = r.extensions.has('EXT_color_buffer_float')
    const fx = (this.fx = new EffectComposer(r, {
      frameBufferType: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    }))
    fx.addPass(new RenderPass(this.scene, this.camera))
    if (q > 0) fx.addPass(new EffectPass(this.camera, occlusion()))
    const glow = new BloomEffect({
      luminanceThreshold: hdr ? 0.41 : 0.395,
      luminanceSmoothing: 0.31,
      intensity: 0.212,
      mipmapBlur: true,
      levels: q > 0 ? 6 : 4,
      radius: 0.63,
      blendFunction: BlendFunction.ADD,
    })
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC })
    fx.addPass(new EffectPass(this.camera, glow, tone))
    if (q >= 2) fx.addPass(new EffectPass(this.camera, lens()))
    fx.addPass(new EffectPass(this.camera, new FXAAEffect(), printFilm()))
  }
  resize(w: number, h: number, pixel: number) {
    this.renderer.setPixelRatio(pixel)
    this.fx?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }
  draw() {
    this.renderer.info.reset()
    this.fx!.render()
  }
}
