uniform float clock;
varying vec3 wp, wn, tint;
varying vec4 data;
varying vec2 vuv;
#ifndef PROP
 attribute vec4 details;
#endif
void main(){
 mat4 obj=modelMatrix*instanceMatrix;
 vec3 p=position;
 #ifndef PROP
  p.x*=1.+details.y*2.*p.z;
  p.y+=position.x*details.z;
  data=details;
  tint=instanceColor;
  if(data.x==23.){
   float phase=data.w*31.;
   float bend=smoothstep(.85,1.55,p.y);
   float turn=.14*sin(.61*clock+phase)+.091*sin(.84*clock+phase+2.);
   float angle=turn*smoothstep(1.45,1.62,p.y);
   p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
   p.z+=.019*bend*sin(.68*clock+phase);
   p.y+=.005*bend*sin(2.12*clock+phase);
   if(uv.x==1.)tint=vec3(.024,.019,.016);
   if(uv.x==2.)tint=vec3(.044,.041,.036);
   if(uv.x==3.)tint=mix(vec3(.228,.101,.052),vec3(.54,.317,.18),data.w);
   if(uv.x==4.)tint=mix(vec3(.027,.018,.012),vec3(.208,.176,.13),smoothstep(.36,.89,data.w));
   if(uv.x==5.)tint=mix(vec3(.084,.063,.051),vec3(.29,.143,.074),data.w);
  }
 #else
  data=vec4(10.,0.,0.,0.);
  tint=vec3(1.);
 #endif
 vuv=uv;
 vec4 world=obj*vec4(p,1.);
 wp=world.xyz;
 vec3 n=normal;
 #ifndef PROP
  n.x-=n.y*details.z;
  n.z-=n.x*details.y*2.*position.x;
 #endif
 mat3 m=mat3(obj);
 wn=normalize(m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
 gl_Position=projectionMatrix*viewMatrix*world;
}
