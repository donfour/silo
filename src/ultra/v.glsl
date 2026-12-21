#version 300 es
precision highp float;
layout(location=0) in vec4 p;
layout(location=1) in vec3 n;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 col;
uniform vec3 eye, side, sky, fwd, rot;
uniform vec2 zoom;
#ifdef EXTREME
uniform vec2 jitter;
#endif
out vec2 tc;
out vec3 world,N;
out vec4 irradiance;
flat out int M;
void main(){
 mat2 r=mat2(rot.x,rot.y,-rot.y,rot.x);
 world=vec3(r*p.xy/1300.,p.z/1300.+rot.z);
 vec3 v=world-eye;
 N=vec3(r*n.xy,n.z);
 tc=uv/226.;
 irradiance=vec4(2.*col.rgb*col.rgb,col.a);
 M=int(p.w+.5);
 float z=dot(v,fwd);
 gl_Position=vec4(dot(v,side)*zoom.x,dot(v,sky)*zoom.y,z*1.00083368-.1000417,z);
#ifdef EXTREME
 gl_Position.xy+=jitter*gl_Position.w;
#endif
}
