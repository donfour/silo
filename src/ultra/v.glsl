#version 300 es
precision highp float;
layout(location=0) in vec4 p;
layout(location=1) in vec3 n;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 col;
layout(location=4) in vec3 bakedPosition;
layout(location=5) in vec2 bakedNormal;
uniform vec3 eye, side, sky, fwd, rot;
uniform vec2 zoom, jitter;
uniform bool gallery, castPier;
uniform int prepared;
out vec2 tc;
out vec3 local,world,N;
out vec4 irradiance;
flat out int M;
void main(){
 mat2 r=mat2(rot.x,rot.y,-rot.y,rot.x);
 vec3 rawP;
 vec2 adjusted;
 // SECTION_DEFORMATION
 world=vec3(r*rawP.xy,rawP.z+rot.z);
 local=p.xyz/1300.;
 vec3 v=world-eye;
 N=normalize(vec3(r*adjusted,n.z));
 tc=uv/226.;
 irradiance=vec4(2.*col.rgb*col.rgb,col.a);
 M=int(p.w+.5);
 float z=dot(v,fwd);
 gl_Position=vec4(dot(v,side)*zoom.x,dot(v,sky)*zoom.y,z*1.00108334-.26,z);
 gl_Position.xy+=jitter*gl_Position.w;
}
