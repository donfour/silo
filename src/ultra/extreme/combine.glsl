uniform sampler2D rayImage,history,surfaceMap;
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
