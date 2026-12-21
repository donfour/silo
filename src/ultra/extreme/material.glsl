// March the scanned height field only where it covers several pixels. A linear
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
