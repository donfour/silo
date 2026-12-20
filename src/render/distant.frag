// Lower cost path for far galleries and the performance preset.
precision highp sampler2DArray;
uniform sampler2DArray baseMaps;
uniform float H,R,B,I,S,bay,limit;
#include <well>
#define LITE
#include <stair>
varying vec3 wp,wn,tint;
varying vec4 data;
varying vec2 vuv;
void main(){
 float id=floor(data.x+.5), d=length(wp-cameraPosition);
 float r=length(wp.xz),a=atan(wp.x,wp.z);
 float x=(mod(a+bay*.5,bay)-bay*.5)*r;
 float y=mod(wp.y+.38,H)-.38;
 float q=fract(sin(floor(a/bay+.5)+floor((wp.y+.38)/H)*9.21)*4621.);
 vec3 base=tint, n=normalize(wn);
 #ifdef NEAR
 if(id<10.||id>13.){
   vec2 st=abs(n.y)>.6?wp.xz:vec2(dot(wp.xz,n.zx*vec2(1,-1)),wp.y);
   vec3 tex=texture(baseMaps,vec3(st/(id<.5?6.7:2.3),id<10.?id:3.)).rgb;
   base*=.22+min(1.5,(id==2.?12.:id==0.?2.3:4.6)*tex.g);
 }
 #endif
 vec3 amber=vec3(1.,.53,.24),sky=vec3(.46,.67,.8);
 float up=clamp(.81-.37*n.y,0.,1.);
 float dx=abs(r-(B+R)*.5);
 float dy=H-1.21-y;
 float dc=abs(r-I-.58);
 float dz=r>B?mod(r-B,3.73)-1.8:x;
 vec3 pool=(q<.17?sky:amber)*(q>.72?.84:3.11)/(.72+dz*dz+min(dx*dx,r>B?.25:60.)+dy*dy);
 vec3 core=amber*1.38/(1.+dc*dc+(2.4-y)*(2.4-y));
 vec3 rgb=base*(vec3(.042,.046,.041)+(r<R+1.?.15:.048)*sky+pool+core);
 rgb*=.7+.3*abs(n.y)+.16*dot(n,normalize(vec3(-wp.x,1.,-wp.z)));
 float street=smoothstep(R-.5,B+.55,r);
 rgb=wellLight(base,n,wp,r,id)*mix(1.,.21,street)+rgb*mix(.04,.57,street*street);
 if(id==21.&&r<S+.31){
   float d=abs(vuv.y-.5);
   float w=max(.063,min(.35,fwidth(vuv.y)*1.17));
   rgb+=vec3(.101,.098,.092)*smoothstep(.5-w,.5,d)*(.075/w);
   rgb+=vec3(.025,.025,.025)*smoothstep(.0,.45,d);
 }
 #ifdef NEAR
 if(r<S+.1 && id!=23. && id!=11. && id!=20.)
   rgb+=(id==24.?.59:.77)*stairLight(wp,n,normalize(cameraPosition-wp),base,vec3(.04),.8,id,r,a);
 #endif
 if(id==29.) rgb=tint*.47;
 if(id==11.)rgb=tint*.83;
 if(id==20.)rgb=tint*(.41+.18*abs(dot(n,normalize(cameraPosition-wp))))*(1.-.65*step(.925,fract(vuv.x*10.)));
 if(id==10.)rgb=tint*(data.w+.15)*(.032+.114*step(.084,min(fract(vuv.x*4.),fract(vuv.y*2.))));
 rgb=veil(rgb,wp,id);
 gl_FragColor=vec4(rgb,1.);
}
