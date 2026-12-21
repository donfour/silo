var e=new URL(`field-DgyDu53-.bin`,import.meta.url).href,t=new URL(`height-CAHkt5od.bin`,import.meta.url).href,n=new URL(`relief-xVci1jW5.webp`,import.meta.url).href;async function r(e){let t=await fetch(e);if(!t.ok)throw Error(`Extreme asset unavailable (`+t.status+`)`);return t.blob()}async function i(){let t=(await r(e)).stream().pipeThrough(new DecompressionStream(`gzip`)),n=new Uint8Array(await new Response(t).arrayBuffer());if(n.length!==0xcd0800)throw Error(`Incomplete radiance volume`);return n}async function a(e){if(e){let e=(await r(t)).stream().pipeThrough(new DecompressionStream(`gzip`)),n=new Uint8Array(await new Response(e).arrayBuffer());if(n.length!==4194304)throw Error(`Incomplete height map`);return n}let i=await r(n);return Promise.all([0,1,2,3].map(e=>createImageBitmap(i,0,e*1024,1024,1024,{colorSpaceConversion:`none`})))}async function o(e,t,n,r,o,s=!1){let[c,l]=await Promise.all([i(),a(s)]),u=t(!1,!1,!1,3,`// March the scanned height field only where it covers several pixels. A linear
// crossing refinement lets the parallax fade continuously into the normal map.
uniform highp sampler2DArray relief;
layout(location=1) out vec4 surface;
vec2 reliefUV(vec2 st, float layer, vec2 du, vec2 dv, vec3 dp, vec3 dq,
              vec3 viewDir, vec3 baseNormal, float distanceM, out float cavity) {
  cavity=1.;
  if(layer<0. || distanceM>10. || layer>3. || dot(du,du)+dot(dv,dv)<1e-14)return st;
  vec3 b1=cross(dq,baseNormal), b2=cross(baseNormal,dp);
  float denom=dot(dp,b1);
  if(abs(denom)<1e-10)return st;
  vec2 delta=(du*dot(b1,viewDir)+dv*dot(b2,viewDir))/denom;
  float amplitude=layer==3.?.0026:layer==2.?.016:.0105;
  delta*=amplitude*(1.-smoothstep(4.,10.,distanceM))/max(.26,abs(dot(viewDir,baseNormal)));
  vec2 start=st+.48*delta;
  float prev=0.;
  float depth=0.;
  for(int j=0;j<=7;j++){
    float t=float(j)/7.;
    float height=textureGrad(relief,vec3(start-delta*t,layer),du,dv).r;
    float gap=1.-t-height;
    depth=t;
    if(gap<=0.){
      if(j>0)depth-=clamp(-gap/max(.00001,prev-gap),0.,1.)/7.;
      break;
    }
    prev=gap;
  }
  cavity=1.-.34*smoothstep(.51,.94,depth)*(1.-smoothstep(4.,10.,distanceM));
  return start-delta*depth;
}
vec2 encodeNormal(vec3 n){
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  if(n.z<0.)n.xy=(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy));
  return .5+.5*n.xy;
}
`);e.useProgram(u.pg);for(let[t,n]of[[`largeMaps`,9],[`surfaceMaps`,10],[`probes`,11],[`bounce`,12],[`drum`,13],[`relief`,15]])e.uniform1i(e.getUniformLocation(u.pg,t),n);let d=n(r+`// Trace at half resolution in a positive-forward camera frame. Distances in metres.
uniform vec4 lamps[10];
uniform sampler2D surfaceMap;
uniform sampler3D field;
uniform vec3 eye;
uniform mat3 axes;
uniform vec2 angle, jitter;
uniform float phase;
float depth(vec2 uv){return .13/(1.0010839-textureLod(zbuf,uv,0.).r);}
vec3 direction(vec2 uv){return vec3((2.*uv-1.-jitter)/angle,1.);}
vec2 project(vec3 p){return .5+.5*(angle*p.xy/p.z+jitter);}
float edge(vec2 uv){return .5-max(abs(uv.x-.5),abs(uv.y-.5));}
vec3 decodeNormal(vec2 e){
 vec2 a=e*2.-1.;
 vec3 n=vec3(a,1.-abs(a.x)-abs(a.y));
 n.xy-=clamp(-n.z,0.,1.)*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy));
 return normalize(n);
}
vec4 volume(vec3 p){
 vec4 v=textureLod(field,vec3(p.xy/44.46+.5,p.z/14.82),0.);
 v.rgb*=v.rgb;
 return vec4(8.*v.rgb*v.rgb,v.a*4.37396);
}
// The sparse geometry of rails and steps demands a small initial stride. Reject
// depth discontinuities, fade at the viewport edge and refine a bracketed hit.
vec4 screenHit(vec3 origin,vec3 dir,float gloss,float noise){
 float previous=.025;
 float stride=clamp(origin.z*.11,.55,1.6);
 for(int i=1;i<=19;i++){
  float j=float(i)+.4*noise;
  float t=stride*(.032*j+.024*j*j);
  vec3 p=origin+dir*t;
  if(p.z<.14)break;
  vec2 uv=project(p);
  if(edge(uv)<.002)break;
  float gap=p.z-depth(uv);
  if(gap>.0 && gap<.11+1.3*(t-previous)){
   float lo=previous,hi=t;
   for(int k=0;k<4;k++){
    float mid=(lo+hi)*.5;
    vec3 q=origin+dir*mid;
    if(q.z>depth(project(q)))hi=mid;else lo=mid;
   }
   p=origin+dir*hi;
   uv=project(p);
   float miss=abs(p.z-depth(uv));
   float w=(1.-smoothstep(.025,.09+.012*hi,miss))*smoothstep(.002,.062,edge(uv));
   w*=smoothstep(.08,.27,hi)*(1.-smoothstep(6.,13.,hi));
   if(w>.01){
    vec2 off=px*clamp((1.-gloss)*hi*lens*.021/p.z,.46,3.);
    vec3 color=textureLod(frame,uv,0.).rgb*.4;
    color+=.15*(textureLod(frame,uv+off,0.).rgb+textureLod(frame,uv-off,0.).rgb+
      textureLod(frame,uv+vec2(off.x,-off.y),0.).rgb+textureLod(frame,uv+vec2(-off.x,off.y),0.).rgb);
    return vec4(lin(color),w);
   }
  }
  previous=t;
 }
 return vec4(0.);
}
// Off-screen hit against the precomputed distance field. The coarse field has a
// three-floor period. Keep the continuous probe contribution on missing hits.
vec3 fieldHit(vec3 p,vec3 dir,vec3 fallback){
 float t=.24;
 for(int i=0;i<15;i++){
  vec3 q=p+dir*t;
  if(t>13. || max(abs(q.x),abs(q.y))>22.)break;
  vec4 cell=volume(q);
  if(cell.a<.116)return mix(fallback,cell.rgb,smoothstep(.25,.56,t)*(1.-smoothstep(8.,13.,t)));
  t+=max(.096,.85*cell.a-.092);
 }
 return fallback;
}
// Two opposed horizons in each of three slices. Project the normal into the
// slice and integrate the visible cosine arc, as in GTAO. Limit to near detail.
float horizons(vec2 uv,vec3 p,vec3 n,float noise){
 vec3 view=-normalize(p);
 float radius=clamp(.68*lens/p.z,5.,68.);
 float phi=1.047198*noise;
 vec2 axis=vec2(cos(phi),sin(phi));
 float sum=0.;
 for(int i=0;i<3;i++){
  vec3 tangent=normalize(vec3(axis,0.)-view*dot(view.xy,axis));
  vec2 projN=vec2(dot(view,n),dot(tangent,n));
  float a=atan(projN.y,max(.00001,projN.x));
  vec2 horizon=vec2(-1.);
  for(int j=1;j<=4;j++){
   float f=float(j)-.25-.36*noise;
   vec2 stepUV=axis*px*(1.+f*f*radius*.071);
   for(int s=0;s<=1;s++){
    vec2 v=uv+(s==0?-stepUV:stepUV);
    vec3 d=direction(v)*depth(v)-p;
    float len=max(.0001,length(d));
    float c=dot(view,d)/len;
    float w=(1.-smoothstep(.19,.91,len))*smoothstep(.004,.027,len);
    if(edge(v)>0.)horizon[s]=max(horizon[s],mix(-1.,c-.032,w));
   }
  }
  vec2 h=acos(clamp(horizon,-1.,1.))*vec2(-1.,1.);
  h=clamp(h,a-1.570796,a+1.570796);
  vec2 integral=cos(a)+2.*h*sin(a)-cos(2.*h-a);
  sum+=length(projN)*(integral.x+integral.y)*.25;
  axis=mat2(.5,.8660254,-.8660254,.5)*axis;
 }
 return clamp(sum/3.,0.,1.);
}
float contact(vec3 p,vec3 n,float noise,out float key){
 key=0.;
 vec3 dir=vec3(0.);
 float best=.0;
 for(int j=0;j<10;j++){
  vec3 delta=lamps[j].xyz-p;
  float mag=max(length(delta),.001);
  float strength=dot(n,delta/mag)*lamps[j].w/(.36+mag*mag);
  if(strength>best){dir=delta;best=strength;}
 }
 if(best<.003)return 1.;
 float shade=0.;
 vec3 stepRay=dir/max(length(dir),1.);
 for(int j=0;j<8;j++){
  float f=(float(j)+.6+.38*noise)*.125;
  vec3 q=p+stepRay*(f*f*.94)+n*(.012+.001*p.z);
  vec2 uv=project(q);
  if(q.z<.14||edge(uv)<.0)break;
  float gap=q.z-depth(uv);
  float hit=smoothstep(.005,.022,gap)*(1.-smoothstep(.07,.23,gap));
  shade=max(shade,hit*(1.-f*.68));
 }
 // Test the remainder of the segment against the baked field. Ignore the
 // voxel containing the receiver and the lamp housing at the far end.
 float distanceM=length(dir);
 float t=.50;
 float blocked=0.;
 vec3 start=eye+axes*(p+n*.19);
 vec3 ray=axes*(dir/distanceM);
 for(int i=0;i<9;i++){
  if(t>distanceM-.4)break;
  float clear=volume(start+t*ray).a;
  blocked=max(blocked,1.-smoothstep(.025,.245,clear));
  t+=max(.174,clear-.12);
 }
 float cover=max(shade,.68*blocked);
 key=(1.-cover)*best/(1.+2.*best);
 return 1.-.48*cover*smoothstep(.003,.065,best);
}
void main(){
 vec2 uv=at+.5*px;
 vec3 p=direction(uv)*depth(uv);
 vec3 dir=normalize(p);
 vec3 ray=axes*dir;
 float dist=length(p);
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+phase);
 // Sample the irradiance of the air, including lamps hidden behind the camera.
#ifdef CINEMA
 const int count=24;
#else
 const int count=11;
#endif
 float segment=min(dist,31.)/float(count);
 vec3 scatter=vec3(0.);
 for(int i=0;i<count;i++){
  float t=(float(i)+.22+.56*noise)*segment;
  vec4 air=volume(eye+ray*t);
  scatter+=min(air.rgb,vec3(.88))*(.26+.74*smoothstep(.04,.47,air.a))*exp(-t*.033);
 }
 vec3 extra=scatter*(.0027*segment);
 vec4 data=textureLod(surfaceMap,uv,0.);
 float visibility=1.;
 if(data.a>.008&&dist<35.){
  vec3 normal=decodeNormal(data.xy);
  vec3 n=normal*axes;
  if(dot(n,dir)>0.) {normal=-normal;n=-n;}
  vec3 hit=eye+axes*p;
  float nearWeight=1.-smoothstep(11.,35.,dist);
  float ao=horizons(uv,p,n,noise);
#ifdef CINEMA
  ao=pow(max(ao,.001),1.44);
#endif
  float key;
  float lit=contact(p,n,noise,key);
  visibility=mix(1.,(.18+.82*ao)*lit,nearWeight);
  vec3 indirect=volume(hit+normal*.34).rgb;
  vec3 base=lin(textureLod(frame,uv,0.).rgb);
  extra+=min(indirect,vec3(.65))*sqrt(max(vec3(0.),base))*(.21*nearWeight*visibility);
  extra+=vec3(1.,.665,.37)*key*base*(1.18*nearWeight*visibility);
  float gloss=data.z;
  float fresnel=pow(clamp(1.+dot(dir,n),0.,1.),4.);
  float weight=(data.a+fresnel*(1.-data.a)*.61)*smoothstep(.21,.77,gloss)*nearWeight;
  if(weight>.012){
   vec3 r=reflect(dir,n);
   vec4 reflection=screenHit(p+n*(.017+.001*p.z),r,gloss,noise);
   vec3 env=indirect;
   if(reflection.a<.98)env=fieldHit(hit+normal*.263,axes*r,indirect);
   vec3 spec=mix(env,reflection.rgb,reflection.a);
   // A worn copper rail reflects less blue light than the neighbouring steel.
   vec3 tint=mix(vec3(1.),vec3(.97,.72,.49),smoothstep(.67,.8,data.a));
   float energy=mix(.33,.61,smoothstep(.09,.48,dot(spec,vec3(.28,.61,.11))));
   extra+=tint*energy*weight*min(spec,vec3(2.1))*(.28+.72*visibility);
  }
 }
 result=vec4(sqrt(clamp(extra,0.,1.)),visibility);
}
`),f=n(o.replace(`300 es`,`300 es
#define EXTREME`).replace(`// EXTREME_COMBINE`,`uniform sampler2D rayImage,history,surfaceMap;
uniform vec2 angle,jitter;
uniform mat3 axes,previousAxes;
uniform vec3 shift;
uniform vec4 previousLens;
uniform bool reuse;
// Reject half-resolution samples that belong to a different surface. Visibility
// defaults to unoccluded for uncovered details such as the narrowest handrails.
vec3 composite(vec3 base,float z){
 vec2 start=(floor(at*.5/px-.5)+.5)*2.*px;
 vec4 sum=vec4(0.,0.,0.,.045);
 float weight=.045;
 float reflectance=texture(surfaceMap,at).a;
 for(int j=0;j<4;j++){
  vec2 uv=start+vec2(float(j&1),float(j>>1))*2.*px;
  vec2 r=1.-abs((uv-at)*.5/px);
  float dz=abs(z-depth(uv+.5*px));
  float w=r.x*r.y/(1.+dz*dz*1800./max(1.,z));
  float other=texture(surfaceMap,uv+.5*px).a;
  w*=1.-.96*smoothstep(.07,.27,abs(reflectance-other));
  vec4 hit=texture(rayImage,uv);
  sum+=vec4(hit.rgb*hit.rgb,hit.a)*w;
  weight+=w;
 }
 sum/=weight;
 // Keep the volume's natural shadow tint while avoiding a flat ambient floor.
 vec3 light=sum.rgb*mix(vec3(.41),vec3(1.),smoothstep(vec3(.002),vec3(.085),base+sum.rgb));
 return base*sum.a+light;
}
// Reproject the static world into the previous jittered camera. Reject occlusion
// changes and limit inter-frame colour differences before accumulating.
vec4 temporal(vec3 color,float z){
 float encoded=log2(1.+z)/7.;
 if(reuse){
  vec3 point=vec3((2.*at-1.-jitter)/angle,1.)*z;
  vec3 p=(axes*point+shift)*previousAxes;
  vec2 uv=.5+.5*(previousLens.xy*p.xy/p.z+previousLens.zw);
  if(p.z>.13&&all(lessThan(abs(uv-.5),vec2(.5)))){
   vec4 h=textureLod(history,uv,0.);
   float error=abs(h.a-log2(1.+p.z)/7.);
   float confidence=1.-smoothstep(.0026,.008,error);
   vec3 delta=h.rgb-color;
   float velocity=length((at-uv)/px);
   float trust=mix(.64,.40,smoothstep(.6,5.,velocity));
   color+=trust*confidence*clamp(delta,vec3(-.068),vec3(.068));
  }
 }
 return vec4(color,encoded);
}
`)),p=e.TEXTURE_3D,m=e.TEXTURE_2D_ARRAY;if(e.activeTexture(e.TEXTURE14),e.bindTexture(p,e.createTexture()),e.texImage3D(p,0,e.RGBA8,216,216,72,0,e.RGBA,e.UNSIGNED_BYTE,c),e.texParameteri(p,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(p,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(p,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(p,e.TEXTURE_WRAP_R,e.REPEAT),e.activeTexture(e.TEXTURE15),e.bindTexture(m,e.createTexture()),e.texStorage3D(m,11,s?e.R8:e.RGBA8,1024,1024,4),s?e.texSubImage3D(m,0,0,0,0,1024,1024,4,e.RED,e.UNSIGNED_BYTE,l):l.forEach((t,n)=>{e.texSubImage3D(m,0,0,0,n,1024,1024,1,e.RGBA,e.UNSIGNED_BYTE,t),t.close()}),e.generateMipmap(m),e.activeTexture(e.TEXTURE0),e.getError()!==e.NO_ERROR)throw Error(`Could not allocate Extreme textures`);return{surface:u,trace:d,resolve:f,bytes:c.length+(s?4:16)*(4**11-1)/3}}export{o as prepare};