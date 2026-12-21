#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec3 world,N;
in vec2 tc;
in vec4 irradiance;
flat in int M;
out vec4 result;
uniform sampler2DArray scans;
uniform vec3 eye;
uniform bool amber;
const vec4 pigments[26]=vec4[](
vec4(.91,1,1.06,4.25),vec4(.90,1.03,1.12,3.9),vec4(.80,.9,.96,3.4),vec4(.83,.89,.93,2.9),vec4(.59,.65,.716,2.84),
vec4(.74,.82,.9,1.7),vec4(.6,.47,.35,1),vec4(.24,.26,.26,1),vec4(.49,.28,.105,1),vec4(1.21,.361,.142,1.47),
vec4(.95,.91,.88,1.6),vec4(.47,.65,.65,1.7),vec4(.012,.012,.012,1),vec4(.72,.66,.47,1),
vec4(1,.807,.61,6.35),vec4(1,.831,.658,2.78),vec4(1,.842,.652,3.17),vec4(.78,.896,1,4),vec4(1,.56,.22,5),
vec4(.021,.035,.039,0),
vec4(.66,.397,.223,.033),vec4(.66,.397,.223,.064),vec4(.66,.397,.223,.12),vec4(.66,.397,.223,.16),
vec4(.66,.397,.223,.30),vec4(.45,.53,.58,.135));
const int layer[14]=int[](0,1,2,3,2,4,5,5,5,5,5,6,1,3);
vec3 film(vec3 v){
 v=max(v,vec3(0.));
 vec3 c=clamp(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14),0.,1.);
 return pow(c,vec3(.454545));
}
void main(){
 int m=clamp(M,0,25);
 vec3 delta=world-eye;
 float d=length(delta);
 vec3 view=-delta/d;
 vec4 a=pigments[m];
 vec3 lit=irradiance.rgb;
 float r=length(world.xy);
 float ao=irradiance.w;
 if(m==2 && r<4.4){
  float f=.61+.19*clamp(1.-abs(world.z-2.45)*.44,0.,1.);
  vec3 inner=vec3(.154,.257,.319)*f;
  float dist=distance(world,vec3(4.21,.14,2.56));
  lit=inner+min(lit,vec3(.28))*.43+vec3(.34,.186,.082)/(1.+dist*dist*4.);
 }
 if(m==0 && r>13.2 && r<15.4)lit=lit*.66+vec3(.079,.143,.186)*(.51+.43*ao);
 if(m==9 && r<4.58)lit=mix(lit,vec3(.64,.45,.281),.38);
 if(m==4||m==5)lit=.83*lit+vec3(.063,.073,.088);
 if(m==6||m==7)lit+=vec3(.14,.2,.235);
 vec3 base=a.rgb;
 vec3 col;
 if(m<14){
  float k=float(layer[m]);
  vec2 st=tc/a.a;
  vec3 tex=texture(scans,vec3(st,k)).rgb;
  vec3 alb=base*tex*tex;
  if(m==8 || m>=12)alb=base;
  vec3 norm=normalize(N);
  float metal=(m>=6&&m<12)?.68:.065;
  float gloss=.52;
  float fade=1.;
#ifndef QUICK
  vec3 nr=texture(scans,vec3(st,k+7.)).rgb;
  vec3 mask=texture(scans,vec3(world.xy*.19+vec2(world.z*.023,world.z*.126),3.)).rgb;
  fade=clamp(dot(mask,vec3(.65,.57,.49)),.31,1.18);
  gloss=1.-nr.z;
  norm=normalize(norm+(nr.rgb-vec3(.5,.5,nr.z))*.55);
#else
  fade=.87;
#endif
  float fres=pow(1.-abs(dot(norm,view)),4.);
  vec3 refl=reflect(-view,norm);
  vec3 spec=vec3(.32,.47,.62)*(.22+max(0.,refl.z))*(.5+.5*refl.y);
  float ndl=dot(norm,vec3(.2,-.62,.75));
  vec3 bounce=vec3(.025,.037,.049)*(.4+.6*irradiance.a);
  col=alb*fade*(lit*1.07+bounce)*(.974+.12*ndl);
  col+=spec*(.002+.065*metal+.021*fres)*(.29+.96*gloss)*(.29+.71*irradiance.a);
  if(m==13)col=base*1.17;
 }else if(m<=18){
  float streak=texture(scans,vec3((world.xy+world.zz*vec2(.03,.135))*.52,1.)).g;
  col=base*a.a*(.22+1.02*streak);
  if(m==16)col*=1.-.82*smoothstep(.17,.3,abs(mod(world.z+2.47,4.94)-2.47)+streak*.074);
 }else{
  float veil=texture(scans,vec3(world.xy*1.31+vec2(.015,.048)*world.z,3.)).r;
  col=base*(lit+.026+a.a*(.23+1.62*veil));
 }
 if(amber && m<14)col=mix(col,vec3(1.00,.806,.652)*dot(col,vec3(.29,.55,.16)),.91)*.82+vec3(.006,.005,.004);
 vec3 mist=amber?vec3(.025,.021,.018):vec3(.03,.065,.094);
 float fog=clamp((d-1.)/(amber?134.:88.),0.,1.);
 col=mix(col,mist,fog);
 result=vec4(film(col*(amber?.38:.441)),1);
}
