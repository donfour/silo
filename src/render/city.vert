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
