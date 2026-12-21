#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp sampler2D;
in vec3 world,N,local;
in vec2 tc;
in vec4 irradiance;
flat in int M;
layout(location=0) out vec4 result;
#ifdef EXTREME
// EXTREME_MATERIAL
#endif
uniform sampler2DArray scans,largeMaps,surfaceMaps,probes;
uniform sampler2D bounce,drum;
uniform vec3 rot;
uniform vec3 eye;
uniform bool amber,gallery;
const float PI=3.14159265,H=4.94,A=.34246818,B=1.751927,W=1.40945874;
const vec4 pigments[26]=vec4[](
vec4(.91,1,1.06,4.25),vec4(.90,1.03,1.12,3.9),vec4(.80,.9,.96,3.4),vec4(.83,.89,.93,2.9),vec4(.59,.65,.716,2.84),
vec4(.74,.82,.9,1.7),vec4(.6,.47,.35,1),vec4(.24,.26,.26,1),vec4(.49,.28,.105,1),vec4(1.21,.361,.142,1.47),
vec4(.95,.91,.88,1.6),vec4(.47,.65,.65,1.7),vec4(.012,.012,.012,1),vec4(.72,.66,.47,1),
vec4(1,.807,.61,6.35),vec4(1,.831,.658,2.78),vec4(1,.842,.652,3.17),vec4(.78,.896,1,4),vec4(1,.56,.22,5),
vec4(.021,.035,.039,0),
vec4(.66,.397,.223,.033),vec4(.66,.397,.223,.064),vec4(.66,.397,.223,.12),vec4(.66,.397,.223,.16),
vec4(.66,.397,.223,.30),vec4(.45,.53,.58,.135));
const int layer[14]=int[](0,1,2,3,2,4,5,5,5,5,5,6,1,3);
vec3 lightAt(vec2 st,vec4 rect) {
 vec2 at=rect.xy+rect.zw*clamp(st,0.,1.);
 at=clamp(at,rect.xy+vec2(1.55),rect.xy+rect.zw-vec2(1.55));
 vec3 v=textureLod(bounce,at/1024.,0.).rgb;
 return v*v*4.;
}
// The coordinates match the unfolded Cycles receiver mesh. Avoid interpolating through UV seams.
vec3 field(int m,vec3 n,float r,float a,vec3 base,float ao){
 float z=local.z;
 if(m==2 && r<4.30){
  float u=(atan(world.y,world.x)+.90)/PI;
  vec3 g=textureLod(drum,vec2(u,(world.z+H)/(3.*H)),0.).rgb;
  return g*g*vec3(3.32,3.62,3.86)+vec3(.041,.063,.071);
 }
 if(m==9&&r<4.61){
  return .94*lightAt(vec2((local.y-.398)/1.255,(z-.055)/3.895),vec4(512,840,72,184))+.038;
 }
 if(m==0&&r>7.70&&r<8.07&&a>A-.005&&a<B+.005){
  float f=(a-A)/W,x=z-f*H;
  bool inside=r<7.92;
  return lightAt(vec2(f,inside?(x+.015)/1.10:(x+.39)/1.48),inside?vec4(512,670,512,80):vec4(512,750,512,90))+vec3(.047,.059,.071);
 }
 if((m==4||m==5||m==8)&&r<8.05&&a>=A-.004&&a<B+.002){
  float j=clamp(floor(28.*z/H-.015),0.,27.);
  if(m==5||m==8)j=clamp(floor(28.*z/H+.47)-1.,0.,27.);
  if(n.z>.6)j=clamp(floor(28.*z/H+.53)-1.,0.,27.);
  bool top=n.z>.6;
  vec2 q=vec2((r-4.12)/3.7,top?(a-A)/W*28.-j:z*28./H-j);
  q.x=clamp(q.x,.028,.956);
  vec4 bounds=vec4(floor(j/14.)*256.,670.+mod(j,14.)*25.+(top?0.:15.),256,top?15.:6.5);
  return lightAt(q,bounds)*(m==5?1.1:.96)+vec3(.065,.067,.072);
 }
 if(m==4&&abs(z)<.04&&local.x<17.55&&abs(local.y)<3.6&&n.z>.52)
  {
   vec2 uv=vec2((local.x-4.05)/13.46,local.y/5.04+.5);
   float arc=max(max(8.864-local.x,local.x-15.76),0.);
   float limit=3.16-sqrt(max(0.,1.616*1.616-arc*arc));
   uv.y=.5+sign(local.y)*min(limit-.061,abs(local.y))/5.04;
   float mid=smoothstep(8.48,9.23,local.x)*(1.-smoothstep(15.46,16.15,local.x));
   vec3 floorLight=lightAt(uv,vec4(0,340,1024,330));
   return floorLight*mix(vec3(1.),vec3(1.10,.982,.792),mid)+vec3(.035,.063,.078);
  }
 if(!gallery&&m==0&&r<18.1&&abs(local.y)<3.62&&local.x>7.25){
  float y=abs(local.y),s=local.y>0.?46.:0.;
  float x=(local.x-8.87)/6.89;
  float away=max(0.,max(-x,x-1.))*6.89;
  bool inside=dot(n.xy,vec2(0.,sign(local.y)))<0.;
  if(away<.03)inside=y<1.69;
  float edge=smoothstep(-.14,1.16,away);
  vec3 face=lightAt(vec2(x,inside?(z+.006)/.97:(z+.467)/1.459),vec4(584.,(inside?932.:840.)+s,440,46));
  return mix(face+vec3(.047,.071,.097),vec3(.27,.39,.48)+.38*base,edge);
 }
 if(gallery&&m==0&&r>13.4&&r<15.36){
  float z0=abs(mod(world.z+H*.5,H)-H*.5);
  float band=exp(-2.6*max(0.,z0-.281));
  return (.53+.47*ao)*(vec3(.134,.232,.305)+vec3(.26,.205,.147)*band)+.42*base;
 }
 if(r>16.85){
  float b=abs(mod(atan(world.y,world.x)+.174533,.349066)-.174533);
  float z0=mod(world.z,H);
  vec3 pool=mix(vec3(.3,.52,.8),vec3(.79,.564,.349),.23+.77*smoothstep(-.56,.31,sin(floor(world.z/H)*5.9+floor(atan(world.y,world.x)*2.86479+.5)*73.1)));
  pool*=exp(-64.*b*b)*smoothstep(17.,20.,r)*(.18+.24*z0);
  return (pool+base*2.45+vec3(.084,.172,.223))*(.37+.63*ao);
 }
 return base*2.18+vec3(.093,.163,.216)*(.48+.52*ao);
}
float sq(float x){return x*x;}
// Probe pixels are encoded in the fourth root of linear radiance, Y up.
vec3 radiance(vec3 dir,float slice,float lod){
 vec3 r=normalize(dir);
 vec2 uv=vec2(.5-atan(r.y,r.x)/6.2831853,.5+asin(clamp(r.z,-1.,1.))/PI);
 vec3 c=textureLod(probes,vec3(uv,slice),lod).rgb;
 c*=c;return c*c*8.;
}
vec3 envLight(vec3 reflected,float gloss){
 // Estimate the hit distance against the cylindrical core and the nearest landing.
 vec3 dir=vec3(mat2(rot.x,-rot.y,rot.y,rot.x)*reflected.xy,reflected.z);
 float r=length(local.xy);
 float a=atan(local.y,local.x);
 float height=H*clamp((a-A)/W,0.,1.)*(1.-smoothstep(8.,9.,r));
 float p=dot(dir.xy,local.xy),l=max(.00001,dot(dir.xy,dir.xy));
 float disc=p*p-l*(r*r-16.98);
 float t=disc>0.?(-p-sqrt(disc))/l:40.;
 float zhit=(height-local.z)/min(dir.z,-.000001);
 float dst=min(t>.015?t:40.,zhit>.03?zhit:40.);
 dst=min(dst,12.);
 vec3 hit=local+dir*dst;
 float lod=.58+5.45*pow(1.-gloss,1.35);
 float mixWeight=(1.-smoothstep(8.5,14.,dst))*.86;
 vec3 landing=mix(dir,normalize(hit-vec3(6.65,.45,1.65)),mixWeight);
 vec3 lights=radiance(landing,0.,lod);
 float stair=smoothstep(.10,.92,a)*(1.-smoothstep(7.8,9.,r));
 float bridge=smoothstep(7.,12.,r);
 if(stair>.001){
  vec3 run=mix(dir,normalize(hit-vec3(3.364,5.125,3.91)),mixWeight);
  lights=mix(lights,radiance(run,1.,lod),stair);
 }
 if(bridge>.001){
  vec3 span=mix(dir,normalize(hit-vec3(12.68,0.,1.62)),mixWeight*(1.-smoothstep(14.,19.,r)));
  lights=mix(lights,radiance(span,2.,lod),bridge);
 }
 return lights;
}
vec3 lighting(vec3 p,vec3 n,vec3 v,float gloss,float metal,float ao,int m){
 float NV=clamp(dot(n,v),.0,1.);vec3 refl=reflect(-v,n);
 float fres=pow(1.-NV,5.);
 vec3 F0=m==6||m==8?vec3(.37,.229,.128):vec3(.21,.225,.245);
 vec3 F=mix(mix(vec3(.028),F0,metal),vec3(.85),fres);
 float lobe=.087+.22*max(refl.z,0.)+.56*pow(max(0.,dot(refl,vec3(.475,-.57,.671))),3.);
 vec3 env=vec3(.226,.369,.56)*lobe;
 env+=vec3(.57,.815,1.)*pow(max(0.,refl.z),14.)*.64;
 env+=vec3(.215,.15,.09)*max(0.,-refl.z);
 float angle=atan(refl.y,refl.x);
 float strip=exp(-sq((refl.z-.114)/(.066+.37*(1.-gloss))))*(.58+.42*cos(angle*18.));
 env+=strip*vec3(.64,.77,.92)*(.16+.69*gloss);
 // Analytically integrate finite vertical lights in each repeating stair module.
 vec3 r=vec3(mat2(rot.x,-rot.y,rot.y,rot.x)*refl.xy,refl.z);
 vec3 Nlocal=vec3(mat2(rot.x,-rot.y,rot.y,rot.x)*n.xy,n.z);
 for(int j=0;j<3;j++){
  float a=float(j)*.6981317;
  vec3 L=vec3(cos(a)*4.5,sin(a)*4.5,2.48+clamp((a-A)/W,0.,1.)*H)-local;
  float dr=dot(L.xy,r.xy)/max(.035,dot(r.xy,r.xy));
  L.z+=clamp(dr*r.z-L.z,-.665,.665);
  float d2=dot(L,L);
  float nl=dot(Nlocal,normalize(L));
  float radius=.13+.12*sqrt(d2)*sq(1.-gloss);
  float delta=max(.0,1.-dot(normalize(L),r))*2.*d2;
  float glint=radius*radius/(delta+radius*radius);
  env+=vec3(1.,.746,.476)*smoothstep(-.17,.26,nl)*glint*glint*(.44+3.49*gloss)/(1.+.026*d2);
 }
 if(gloss>.27||metal>.15||m>=19){
  env+=mix(vec3(.064,.078,.091),envLight(refl,gloss)*(.51+.75*metal),smoothstep(.27,.47,gloss));
 }else env+=vec3(.064,.078,.091);
 return env*F*(.22+.78*ao)*(.29+.84*gloss);
}
vec3 well(vec3 n,float r,float ao){
 // Two rows of column rings in each sixty-degree sector, omitting every third bay.
 float phi=atan(world.y,world.x);
 float s=round(phi/1.04719755)*1.04719755;
 float hz=abs(mod(world.z+.5*H,H)-.5*H);
 vec3 key=vec3(0.);
 for(int i=0;i<2;i++){
  float a=s+(float(i)*2.-1.)*.17453293;
  vec2 xy=vec2(cos(a),sin(a))*14.46-world.xy;
  float rr=dot(xy,xy);
  float dist=sqrt(rr);
  float fall=1./(1.+sq((dist-.75)*.65)+sq(hz*.68));
  float face=clamp(.5+.5*dot(n.xy,xy)/max(.001,dist),.0,1.);
  key+=vec3(1.,.699,.424)*fall*(.35+face*.98);
 }
 return key*(.28+.72*ao);
}
// CINEMATIC_FIXTURES
void main(){
#ifdef PHOTO
 float deep=smoothstep(2.8,13.1,-eye.z);
#else
 float deep=amber?1.:0.;
#endif
 int m=clamp(M,0,25);
 vec3 path=world-eye;
 float d=max(length(path),.001),r=length(local.xy);
 vec3 view=-path/d;
 vec4 a=pigments[m];
 float az=atan(local.y,local.x);
 float ao=irradiance.a;
 vec3 c;
#ifdef EXTREME
 surface=vec4(0.);
#endif
 if(m<14){
  float k=float(layer[m]);
  vec2 st=tc/a.a;
  // Panel seams are independent from the continuous grain on the concrete drum.
  if(m==2&&r<4.32)st=vec2(atan(world.y,world.x)*4.121,world.z)/3.4;
  vec2 dx=dFdx(st),dy=dFdy(st);
  // Break up the scan along the radial pour joints. Keep texture gradients continuous.
  if((m==4||m==5)&&r<7.87&&az>A-.002&&az<B-.001){
   float stepIndex=floor((az-A+.00035)*28./W);
   st+=fract(stepIndex*vec2(.618034,.307692)+rot.z*vec2(.117,.263));
  }
  if(m==9)st=st*.69+vec2(.19,.136);
#ifdef PHOTO
  // No mirrored normals. Translate and quarter-turn UV gradients with each
  // form or tread. Mask boundaries coincide with concrete module joints.
  vec2 bay=bayId(world,18.,.01);
  vec2 module=vec2(round(rot.z/H),round(atan(rot.y,rot.x)*3./PI));
  float job=serial(floor(bay/vec2(2.,3.))+.31);
  float batch=serial(bay+.61);
  float seed=gallery?batch:serial(module+2.18);
  if(m==2&&r<4.32)seed=serial(bayId(world,24.,-.374));
  bool tread=(m==4||m==5||m==6||m==8||m==10)&&r<7.84&&r>4.21&&az>A-.012&&az<B+.002;
  if(tread){
    seed=serial(module+vec2(floor((az-A+.006)*28./W)*3.11,4.89));
    if(seed>.5){ st=vec2(-st.y,st.x);dx=vec2(-dx.y,dx.x);dy=vec2(-dy.y,dy.x); }
  }
  st+=fract(vec2(seed*5.11,seed*8.61));
#endif
  float hd=k==0.?0.:k==2.?1.:k==3.?2.:k==5.?3.:-1.;
#ifdef EXTREME
  float cavity;
  st=reliefUV(st,hd,dx,dy,dFdx(world),dFdy(world),view,normalize(N),d,cavity);
#endif
  vec3 tex=hd>=0.?textureGrad(largeMaps,vec3(st,hd),dx,dy).rgb:textureGrad(scans,vec3(st,k),dx,dy).rgb;
  vec3 nr;
  if(hd>=0.){
   nr=textureGrad(surfaceMaps,vec3(st,hd),dx,dy).rgb;
   nr.xy=(nr.xy-vec2(.502))/(hd<2.?1.7:hd==2.?2.:2.3)+.5;
  }else nr=textureGrad(scans,vec3(st,k+7.),dx,dy).rgb;
  vec3 n=normalize(N);
  if(dot(n,view)<0.)n=-n;
  vec3 baseN=n;
  vec3 dp1=dFdx(world),dp2=dFdy(world);
  vec3 basisX=cross(dp2,n),basisY=cross(n,dp1);
  vec3 u=basisX*dx.x+basisY*dy.x,v=basisX*dx.y+basisY*dy.y;
  float sc=inversesqrt(max(max(dot(u,u),dot(v,v)),1.e-16));
  vec2 pits=textureGrad(scans,vec3(st*4.9,10.),dx*4.9,dy*4.9).rg;
  vec2 offset=(nr.xy-.5)*(m<6?(m==3?1.29:2.55):m==9?1.12:.57);
  offset+=(pits-.5)*(m<6?.22:.094);
  n=normalize(n+(offset.x*u+offset.y*v)*sc);
  float gloss=1.-mix((m==4||m==5?.38:m<6?.68:m==6?.147:.34),nr.b,m<6?.41:.32);
  float metal=m>=6&&m<12?(m==9?.28:.81):0.;
  vec3 b=field(m,baseN,r,az,irradiance.rgb,ao);
  vec2 sideUV=abs(baseN.z)>.62?world.xy:vec2(abs(baseN.x)>.62?world.y:world.x,world.z);
  float filth=texture(scans,vec3((world.xy+world.zz*vec2(.17,.9))*.194,3.)).g;
  float streak=texture(scans,vec3(sideUV*vec2(.31,.083),1.)).r;
  float salt=texture(scans,vec3(sideUV*vec2(.72,.37),0.)).r;
  float grain=textureGrad(scans,vec3(st*5.9,3.),dx*5.9,dy*5.9).g;
  float worn=clamp((filth-.52)*.64+(streak-.38)*.42+.82,.30,1.12);
  if(m<=5){
   // Reduce the single prominent diagonal imprint by overlaying a second, unaligned form grain.
   if(m==2||m==4){
    vec3 concrete=textureGrad(largeMaps,vec3(st.yx*vec2(1.17,.91)+vec2(.47,.1),0.),dx.yx*vec2(1.17,.91),dy.yx*vec2(1.17,.91)).rgb;
    tex=mix(tex,concrete*.855,m==2?.49:.31);
   }
   tex*=clamp(.91+.21*salt+.25*(grain-.52),.61,1.22);
   float run=texture(scans,vec3(sideUV*vec2(1.82,.094),3.)).r;
   float drip=smoothstep(.46,.74,.46+(.45-run)*.63+(.58-filth)*.72)*smoothstep(.03,.72,1.-abs(baseN.z));
   tex*=1.-drip*.215;
   gloss=clamp(gloss+.18*drip+.23*(.43-salt),.06,.89);
  }
  vec3 alb=a.rgb*pow(max(tex,vec3(.001)),vec3(2.2));
  if(m==8||m>=12)alb=a.rgb;
  if(m<6||m==9)alb*=worn;
  if(m==9){
   float wear=smoothstep(.57,.78,filth+.32*(grain-.5)+.18*(.45-streak));
   alb=mix(alb*vec3(1.05,1.17,1.2),vec3(.051,.013,.0045),.71*wear);
   gloss=clamp(.64-.28*wear+.21*(.61-nr.z),.2,.82);
   b*=1.21*(.59+.78*exp(-.4*sq(local.z-2.68)));
  }
  if(m==2&&r<4.32){

   b*=vec3(1.09,1.01,.914);
   // Tie holes are placed in five horizontal pairs on each of twelve curved panels.
   float tie=min(abs(mod(az+PI/24.,PI/12.)-PI/24.-.0469),abs(mod(az+PI/24.,PI/12.)-PI/24.+.0469))*4.12;
   float h=mod(local.z-1.846,H);
   float dist=min(min(abs(h-.154),abs(h-.514)),min(min(abs(h-2.434),abs(h-2.794)),abs(h-4.474)));
   float rust=exp(-tie*18.-dist*4.)*(.48+.51*grain);
   alb=mix(alb,alb*vec3(.48,.26,.146),rust*.64);
  }
  if(m==4||m==5||m==8){
   float contact=1.;
   if(r<7.85&&az>A&&az<B){
    float step=fract((az-A)/W*28.);
    float above=fract(local.z/H*28.+.001);
    if(baseN.z>.6)contact=(1.-.52*exp(-(1.-step)*7.))*(1.-.22*exp(-6.*step));
    else contact=.62+.4*sin(PI*above);
    contact*=1.-.56*exp(-6.*abs(r-4.2))-.57*exp(-6.*abs(7.75-r));
    float path=exp(-sq((r-6.1)/1.03));
    gloss+=path*.093;
    alb*=1.+.16*path;
   }else if(abs(local.z)<.06&&baseN.z>.6){
    float edge=3.16-sqrt(max(0.,1.71*1.71-sq(max(max(8.864-local.x,local.x-15.76),0.))));
    contact=1.-.38*exp(-12.*max(0.,r-4.14))-.33*exp(-10.*abs(abs(local.y)-edge));
    float foot=exp(-sq(local.y/.86));
    gloss+=.134*foot;
   }
   b*=max(.23,contact);
  }
  if(m==0&&r>7.67&&r<8.07&&az>A&&az<B){
   float h=local.z-H*(az-A)/W;
   b*=max(.49,1.-.4*exp(-11.*abs(.97-h))-.25*exp(-9.*abs(.13-h)));
  }
  if(m==6||m==7||m==10){
   float top=smoothstep(.1,.91,baseN.z);
   float use=smoothstep(.24,.67,grain)*top;
   if(m==6){
    gloss=mix(gloss,.754,use);
    alb*=1.+use*.72;
   }
   gloss=clamp(gloss+.27*(grain-.47),.22,.879);
  }
  if(m<6&&r>7.6){
   vec3 glow=well(n,r,ao);
   b+=glow*(m==0?.47:.22);
   if(gallery&&r>13.59&&r<15.32&&m==0){
    float inside=max(0.,dot(baseN.xy,-world.xy/r));
    b+=vec3(.121,.19,.234)*(.4+inside*1.55);
   }
  }
  if(r>16.8)b*=vec3(.65,.79,.90)*(.69+.31*smoothstep(.0,.88,abs(mod(world.z+.67,H)-.56)));
  if(gallery&&m==0&&r>13.59&&r<15.32&&!amber)b*=.77;
  if(deep>0.&&m<12){
   // Warm void fill matching the light banks in the vertical Blender study.
   vec3 voidPos=vec3(8.71,5.12,round((world.z-.4)/9.88)*9.88+.4);
   vec3 delta=voidPos-world;
   float f=.21+.79*max(0.,dot(normalize(delta),baseN));
   float radiance=f/(1.+.114*dot(delta,delta));
   b+=deep*vec3(3.95,3.09,2.57)*radiance;
   if(gallery&&r>13.59&&r<15.32&&m==0)b+=deep*vec3(.26,.205,.16)*(.26+.74*max(0.,dot(baseN.xy,-world.xy/r)));
  }
#ifdef PHOTO
  // Dust in recesses, washed-out mineral trails below pour joints, rubbed
  // brass on contact surfaces. Coarse staining follows structural drainage.
  if(m<6){
    vec2 run=vec2(tc.x+seed*3.,world.z);
    float runoff=patinaAt(run*vec2(11.,.79));
    float streaks=smoothstep(.56,.88,.62*runoff+.38*grain);
    float leach=smoothstep(.56,.84,.46*salt+.54*patinaAt(run*vec2(2.7,.61)));
    float vertical=1.-abs(baseN.z);
    float joint=exp(-abs(mod(world.z+.12,H)-.12)*1.7);
    float damp=vertical*streaks*(.23+.84*joint);
    alb*=mix(vec3(1.04,.991,.91),vec3(.882,.971,1.025),seed)*(.824+.29*seed);
    alb*=1.-.38*damp;
    alb+=vec3(.038,.033,.021)*leach*vertical;
    gloss+=damp*.18-leach*.048;
    if(gallery)alb*=.81+.29*job+.14*(batch-.55);
  }
  if(m==9 && r<4.61){
    // Work orders replace enamel in runs of adjacent landings. Preserve the
    // old oxide red near 42. Retain exposed brown iron beneath the repaint.
    float district=mod(floor((rot.z/H+4.5)/9.),4.);
    vec3 finish=district<1.?vec3(1.):district<2.?vec3(.51,1.56,2.34):
                   district<3.?vec3(.71,1.62,1.17):vec3(.91,1.43,.86);
    float peel=smoothstep(.46,.73,grain*.56+streak*.23+filth*.31);
    alb*=mix(finish,vec3(.94,.82,.63),peel);
    gloss*=mix(.58,1.04,seed);
  }
  if(tread){
    float u=fract((az-A+.003)*28./W);
    float track=exp(-sq((r-5.22+.11*grain)/.46))+.85*exp(-sq((r-6.76+.13*grain)/.56));
    float rubber=smoothstep(.24,.79,filth+.22*grain-.18*seed);
    float grit=exp(-5.3*(1.-u))*(.5+.5*grain);
    float repairs=smoothstep(.90,.93,seed);
    float abrasion=track*max(baseN.z,0.)*(1.-grit);
    alb*=.79+.26*seed+.21*repairs+.23*abrasion-.23*grit;
    gloss+=.11*abrasion*grain-.093*rubber-.06*repairs;
    if(m>=5){gloss*=.67;metal*=.62;alb*=.66;}
  }
  if(m==6&&!tread){
    float rub=smoothstep(.25,.9,baseN.z)*(.58+.42*smoothstep(.22,.72,streak));
    gloss=mix(.36+.14*grain,.78,rub);
    alb*=mix(vec3(.52,.61,.53),vec3(1.24,1.08,.87),rub);
  }
#endif
  // Filter the specular lobe on cylindrical trim below a pixel in width.
  float curve=clamp(.5*length(fwidth(baseN)),0.,1.);
  float specWeight=1.-.58*smoothstep(.025,.335,curve);
  gloss=clamp(gloss-(.23*curve+.062*metal),.04,.87);
  vec3 refl=lighting(world,n,view,gloss,metal,ao,m)*specWeight;
  float micro=clamp(1.+dot(n-baseN,normalize(vec3(.37,-.51,.56)))*1.08,.69,1.33);
  c=alb*b*(1.-metal*.64)*micro;
  c+=refl*(m==2?.55:m==6?.79:m==8?.63:m==7?.74:.92);
  if(r<9.6&&m==0&&deep>0.){
   float facing=max(0.,dot(world.xy/r,vec2(.834,.551)));
   c+=deep*vec3(.334,.245,.154)*(1.-smoothstep(7.75,9.6,r))*pow(facing,24.)*max(0.,dot(n.xy,world.xy/r))*exp(-.016*abs(world.z));
  }
  if(m==12)c*=.41;
  if(m==5)c+=vec3(.04,.036,.03);
  if(m==7||m==6)c+=vec3(.003,.004,.005);
#ifdef EXTREME
  // Linear reflectivity and gloss. Unlit emitters leave this attachment at zero.
  float reflectance=m==6?.82:m==9?.31:m==7?.51:m==10?.62:m==8?.49:
    m==4?.148:m==5?.27:m<4?.063:.018;
  surface=vec4(encodeNormal(n),gloss,reflectance);
#ifdef PHOTO
  if(tread){
    if(m>=5){c=.36*c+vec3(.022,.026,.028)*ao;surface.w*=.15;}
    else c+=vec3(.022,.031,.035)*(.46+.54*ao);
  }
#endif
  c*=cavity;
  // Keep a fraction of probe light in reserve for the traced lobe.
  c-=min(.43*c,refl*(.17+.18*metal));
  if(m==9)c*=vec3(.91,.94,1.);
#ifdef PHOTO
  if(m==9&&r<4.6)surface.w*=.29+.62*seed;
  if(tread&&m==4)c*=.85;
  if(!gallery && r>4.21 && r<7.71 && az>A && az<B && (m==7||m==12||m==6) && abs(local.z-H*(az-A)/W)<.21){
    c+=vec3(.018,.024,.028)*(.75+.45*seed);
  }
#endif
  if(m==6||m==7)c*=vec3(.90,.94,.98);
  if(m==4)c*=1.+.12*smoothstep(.38,.62,gloss);
#endif
  if(m==13)c=a.rgb*1.72*(.71+.46*filth);
 }else if(m<=18){
  vec2 uv=vec2(world.x+world.y,world.z);
  float streak=texture(scans,vec3(uv*vec2(.88,.34),1.)).r;
  float patina=texture(scans,vec3(uv*vec2(2.4,.324),3.)).g;
  float f=clamp(.14+streak+patina,.22,1.31);
  c=a.rgb*a.a*f*(m==14?1.24:1.09);
  if(m==14)c*=(.49+.65*max(0.,dot(view,normalize(N))))*mix(vec3(.73,.53,.43),vec3(1.),smoothstep(.31,.58,patina));
  if(m==14){
   float tint=dot(normalize(N),view);
   float glow=.54+.51*smoothstep(.17,.94,tint);
   c*=glow*vec3(.97,.896,.79);
  }
  if(m==16){
   float line=texture(scans,vec3(vec2((world.x+world.y)*2.16,world.z*.14),3.)).r;
   float area=abs(mod(world.z+H*.5,H)-H*.5);
   c*=vec3(1.,.86,.726)*(.46+1.01*line)*(1.-.55*smoothstep(.11,.258,area));
  }
  if(m==16)c*=1.-.941*smoothstep(.17,.28,abs(mod(world.z+H*.5,H)-H*.5)+.104*(patina-.5));
 }else{
  float veil=texture(scans,vec3(world.xy*1.31+vec2(.015,.048)*world.z,3.)).r;
  c=a.rgb*(irradiance.rgb+.014+a.a*(.113+3.1*veil));
  float gleam=texture(scans,vec3(tc*.18,1.)).g;
  c+=vec3(.018,.04,.052)*(.51+.53*cos(world.z*6.1))*(.33+1.42*gleam);
  c+=lighting(world,normalize(N),view,.43,.26,.83,m)*.38;
#ifdef EXTREME
  surface=vec4(encodeNormal(normalize(N)),.76,.52);
#endif
 }
 if(r<7.79&&m<=9&&m!=2&&az>.299&&az<1.786){
  float t=28.*((az-A)/W);
  float j=clamp(floor(t/7.),0.,3.)*7.+3.5;
  float reach=pow(max(0.,1.-abs(t-j)*.37),2.);
  float dt=abs(local.z-(j+.5)*H/28.);
  float dist=abs(7.705-r);
  float cone=(1.-smoothstep(.06,.44,dt))*exp(-4.*dist);
  c+=vec3(.83,.35,.09)*(reach*cone);
  if(m==0&&r>7.55){
   float block=(local.z-(j+.5)*H/28.)/.40;
   float spill=exp(-sq((t-j)*1.44)-sq((block-.74)*2.8))*.34*(1.-smoothstep(.9,1.,block));
   c+=vec3(.025,.024,.019)*exp(-3.*dt)+vec3(.63,.258,.064)*spill;
  }
 }
 if(m<14&&m!=2&&m!=9&&r<12.){
  float level=(world.z-local.z)/H;
  float a=1.-smoothstep(0.,1.,abs(level));
  c*=mix(vec3(.575,.686,.761),vec3(1.),a);
 }
#ifdef PHOTO
 // Reduce sky leakage below the loaded bridges. The ring diffusers light the
 // returns and fittings, not the entire shaft between them.
 if(m<14){
   float down=1.-smoothstep(-.88,.28,normalize(N).z);
   float col=gallery && m==0 ? smoothstep(13.35,13.76,r)*(1.-smoothstep(15.12,15.52,r)):0.;
   float hh=abs(mod(world.z+.5*H,H)-.5*H);
   float nearRing=exp(-3.22*max(0.,hh-.3));
   c*=mix(vec3(.65,.71,.76),vec3(.31,.42,.50),down);
   c*=mix(1.,mix(.42,.182,deep)+.92*nearRing,col);
   if(m==2 && r<4.32){
     float mid=1.-smoothstep(.8,2.4,abs(local.z-4.21));
     c=mix(c,c*.73+vec3(.023,.034,.042),.79*mid);
   }
   if(col>0.) {
     vec2 key=bayId(world,36.,.5);
     vec3 surround=vec3(.142,.106,.084)*(.33+1.09*serial(key+7.631));
     c+=col*surround*exp(-max(0.,hh-.4)*2.41)*(.64+.36*ao);
   }
   if(m<7)c*=mix(.68,1.,smoothstep(.0,.96,abs(dot(normalize(N),view))));
   c*=mix(1.,mix(.6,.49,down),deep);
   if(r<8.1 && r>4.16 && m<6){
    float height=local.z-H*clamp((az-A)/W,0.,1.);
    float rim=exp(-sq((height+.28)*3.));
    c+=deep*vec3(.039,.026,.017)*rim*(.4+.6*ao);
   }
 }
 if(m<6){
   // Reflected light from the deck above catches the curved arris.
   if(!gallery && r>4.2 && r<17.6){
     float h=local.z-clamp((az-A)/W,0.,1.)*H*float(r<8.05);
     float edge=exp(-sq((h+.416)*7.));
     c+=vec3(.104,.081,.062)*edge*(.54+.46*ao)*(.41+.59*deep);
   }
   if(gallery && r>16.6 && r<17.55) {
      c+=vec3(.039,.057,.059)*(.39+.61*ao)*(.33+.67*abs(normalize(N).z));
   }
 }
 if(m==16){
   float dirt=texture(scans,vec3(world.xz*.36,1.)).g;
#ifdef CINEMA
   c=opalLamp(world,normalize(N),view,d,deep);
#else
   c=diffuser(world,normalize(N),view,.77*dirt+.13);
   c*=1.+2.16*smoothstep(13.,78.,d);
#endif
 }
 // Project soft light across the whole tread, including the recess below
 // the nosing and its backing strip. Preserve the two polished footpaths.
 if(!gallery && m<13 && r>4.14 && r<7.74 && az>A-.005 && az<B+.004){
   float rel=local.z-(az-A)*H/W;
   float surfaceWeight=smoothstep(-.08,.012,rel)*(1.-smoothstep(.189,.23,rel));
   float gait=exp(-sq((r-5.34)/.63))+.64*exp(-sq((r-6.87)/.57));
   float diff=serial(vec2(floor((az-A)*28./W),rot.z+rot.y));
   float pathLight=(.39+.31*gait+.22*diff)*smoothstep(4.14,4.95,r)*(1.-smoothstep(7.15,7.76,r));
   vec3 soft=c*.56+vec3(.037,.052,.064)*(.51+pathLight);
   c=mix(c,soft,surfaceWeight*.73);
 }
 if(m==15||m==17){
    float group=serial(bayId(world,36.,.24));
    c*=mix(vec3(.8,.87,.96),vec3(1.,.83,.65),group)*(.43+.74*smoothstep(.02,.22,group));
 }
 if(m>=19){
   vec2 district=bayId(world,54.,.0);
   float id=serial(district);
   float row=mod(world.z,H);
   float lit=.26+1.61*smoothstep(.52,.83,id);
   float shade=smoothstep(2.18,2.31,row+.79*(id-.5));
   float mask=patinaAt(vec2(dot(world.xy,vec2(1.43,-2.17)),world.z*.81));
   if(r<17.22 && gallery) {
     float band=floor((row-.51)/1.295);
     float offset=row-(1.12+band*1.295);
     id=serial(district+vec2(3.71,band*.137));
     // Frosted, wire-reinforced secondary glazing. The blind sits behind
     // the pane so the shadow slides as the observer moves.
     float nv=abs(dot(view,normalize(N)));
     float screen=offset-.09*view.z/max(nv,.24);
     float mesh=smoothstep(.29,.49,abs(fract(tc.x*23.)-.5));
     float diffuse=.36+1.45*smoothstep(.38,.93,id);
     float border=smoothstep(.27,.408,abs(offset));
     float veil=smoothstep(id*.63-.4,id*.63-.1,screen);
     c=mix(c,vec3(.24,.195,.161)*(.24+.94*mask),.5)*diffuse;
     c*=1.-.33*border-.059*mesh-.37*veil;
     c+=vec3(.051,.063,.069)*pow(1.-nv,3.);
     lit=.31+1.43*smoothstep(.35,.94,id);
     shade=0.;
   }
   if(r>19.8 && gallery){
     vec2 tangent=normalize(vec2(-world.y,world.x));
     float ratio=dot(view.xy,tangent)/max(abs(dot(view,normalize(N))),.28);
     float offset=.41*ratio;
     float x=atan(world.y,world.x)*20.52+offset*.23;
     float g=smoothstep(.48,.6,patinaAt(vec2(x*3.3,row*.54+id*13.)));
     float light=exp(-sq((row-2.06-.53*(id-.5))/.41));
     c+=vec3(.213,.148,.084)*light*(.13+.87*g)*smoothstep(.33,.69,id);
   }
   c*=lit*(.72+.44*mask)*(1.-.63*shade)*mix(vec3(.66,.83,1.21),vec3(1.,.84,.72),id);
 }
 if(m==6 && local.z>.91){
   // The narrow polished crown of the handrail picks up the nearest band.
   float top=smoothstep(.12,.81,normalize(N).z);
   float rail=1.-smoothstep(.16,.32,abs(local.z-1.17-H*clamp((az-A)/W,0.,1.)*float(r<8.02)));
   float rub=patinaAt(vec2(tc.x*7.4,tc.y*3.6));
   c+=vec3(.095,.077,.055)*top*rail*(.27+.73*rub);
 }
#ifdef CINEMA
 if(m==14 && r<4.7){
   float lampID=serial(bayId(world,18.,.0)+8.312);
   float soil=patinaAt(vec2(atan(world.y,world.x)*123.,world.z*6.9));
   float glass=texture(largeMaps,vec3(vec2(dot(world.xy,vec2(2.71,-1.23)),world.z*.51),2.)).r;
   c*=mix(vec3(.79,.914,1.),vec3(1.,.84,.649),lampID)*(.54+.64*lampID);
   c*=.76+.19*soil+.26*glass;
 }
 if(gallery && m==14 && r<17.21)c*=.48;
 if(gallery && m<14 && r>17.22) c*=mix(vec3(.76,.91,1.01),vec3(.29,.31,.32),deep);
 if(gallery && m<6 && r>15.55 && r<16.69) {
   float lip=abs(mod(world.z+H*.5,H)-H*.5);
   c=c*.5+vec3(.096,.084,.072)*exp(-3.61*max(lip-.343,0.));
 }
 if(gallery && m<14 && abs(r-14.46)<.69){
   float band=abs(mod(world.z+H*.5,H)-H*.5);
   c*=mix(vec3(.45,.68,.84),vec3(.36,.321,.284),deep);
   c+=mix(vec3(.036,.043,.046),vec3(.135,.094,.062),deep)*exp(-6.*abs(band-.38));
 }
 if(!gallery && m<14 && r<8.11 && d>2.){
   float pitchH=H*clamp((az-A)/W,0.,1.);
   float ht=local.z-pitchH;
   float bounce=exp(-sq((ht+.333)*3.3));
   c+=vec3(.064,.051,.041)*deep*bounce*smoothstep(7.5,7.99,r);
 }
#endif
 if(m==14)c*=.825;
 if(gallery && m==14 && world.z>208.){
    // The last ducts lead to a glazing ring 12 m out from the centre.
    c=vec3(2.2,1.61,1.13)*(.88+.1*cos(atan(world.y,world.x)*36.));
 }
 if((m==0 || m==2) && r<6.2){
   c+=vec3(.227,.177,.129)*exp(-1.05*sq(r-4.12))*coreBounce(world)+vec3(.024,.021,.015)*exp(-sq(r-4.12));
 }
 if(gallery && r>17.22 && m<7){
   float slot=mod(atan(world.y,world.x),PI/18.)-PI/36.;
   float line=abs(mod(world.z+.74+H*.5,H)-H*.5);
   float scatter=exp(-sq(max(abs(r-18.53)-.63,0.)*1.4)-sq(slot*r*1.2)-sq(line*1.9));
   c+=vec3(.16,.143,.121)*scatter*(.47+.53*ao);
 }
 // Ground the step covers in shadow, except for the exposed arris.
 if(!gallery && r<8.04 && m==3 && az>-.345 && az<B+.003){
   float h=local.z-clamp((az-A)/W,0.,1.)*H;
   if(h<-.397){
     float edge=exp(-sq((r-7.95)*13.));
     c=c*.49+vec3(.056,.041,.028)*edge*(.58+.42*ao);
   }
 }
 if(m==18)c*=.63+.22*serial(bayId(world,36.,.08));
 if(m<13 && !gallery && local.x>7.85 && local.x<17.6 && local.z<-.43){
    // Grazing light reflected up from the adjacent parapets enters the
    // black louvers. It is strongest along the rolled lips of each hatch.
    float run=round((local.x-9.28)/3.46);
    float variation=serial(vec2(rot.z/H,run+rot.y*.69));
    float cone=exp(-sq(.54*(local.x-9.28-run*3.46)));
    float dust=patinaAt(vec2(local.x*4.+variation*8.,local.y*2.));
    float edge=exp(-sq((abs(local.y)-.78)*9.));
    c+=vec3(.028,.024,.021)*(.27+1.1*variation)*(.55+.45*ao)*cone*(.47+dust+.83*edge);
    c*=.71+.52*dust;
    if(m<6)c*=.59;
 }
 if(m<14 && gallery && r>17.63){
    // Aiming the strip down the wall creates pools of light while leaving
    // the inside of the balustrade in shadow.
    float arc=mod(atan(world.y,world.x),PI/18.)-PI/36.;
    float row=mod(world.z+.17,H)-.17;
    float circuit=serial(bayId(world,36.,.055));
    float intensity=(.27+.93*smoothstep(.12,.94,circuit));
    float path=exp(-sq(arc*r*.91)-sq((r-19.36)*.53));
    vec3 lamp=mix(vec3(.073,.109,.139),vec3(.153,.117,.081),circuit);
    float face=abs(normalize(N).z);
    c+=lamp*1.35*path*(.48+.52*face)*intensity*(.3+.7*ao)*(.75+.25*smoothstep(.5,3.5,row));
 }
 if(m<6 && r>13.6 && r<15.35 && gallery){
    float lip=abs(mod(world.z+H*.5,H)-H*.5);
    c+=vec3(.024,.027,.028)*exp(-1.66*max(lip-.46,0.))*(.43+.57*ao);
 }
#endif
 // CINEMATIC_TRANSPORT
 if(m<14)c=mix(c,mix(c,dot(c,vec3(.3,.56,.14))*vec3(1.,.847,.693),.83)*.85,deep);
#ifdef CINEMA
 if(gallery && deep>.001 && m<14 && r>16.75){
   // Cool light leaking from an open service bay onto one side of a
   // slab. Adjacent bays remain occluded by the concrete blades.
   float theta=atan(world.y,world.x);
   float z=mod(world.z+.92,H)-.92;
   float circuit=pow(max(0.,cos(3.*theta+1.53)),6.);
   float envelope=exp(-sq((r-17.88)*.86)-sq((z+.38)*1.96));
   float power=.21+.91*serial(bayId(world,18.,.21));
   c*=1.-.56*deep;
   c+=deep*vec3(.136,.174,.201)*circuit*envelope*power*(.41+.59*ao);
 }
 if(m==15||m==17)c*=mix(1.,1.23,deep);
 if(m==16)c*=mix(1.,1.12,deep)*(1.+1.4*smoothstep(24.,58.,d));
 if(gallery && m<14 && r>18.)c*=.76;
 if(deep>.0 && !gallery && r<4.5 && m<13)c*=1.-.59*deep;
 if(deep>.0 && m<14)c*=1.-.09*deep;
 if(!gallery && m==14)c*=1.18;
 if(!gallery && m<14 && r<4.5 && deep>0.)c+=vec3(.019,.014,.011)*deep*ao;
 if(m==17||m==15)c*=(.9+.47*deep)*(1.-.25*smoothstep(32.,84.,d));
 if(gallery && m<13)c*=1.-.23*deep;
 if(gallery && r>17.32 && m<13){
    float under=abs(mod(world.z+.66+H*.5,H)-H*.5);
    float bank=pow(.5+.5*cos(3.*atan(world.y,world.x)+.9),4.);
    c+=vec3(.072,.096,.117)*exp(-sq(under*2.26))*bank*deep*(.32+.68*ao);
 }
 if(m==16)c*=.97+deep*(.19+.53*smoothstep(18.,42.,d));
#endif
 vec3 fogColor=amber?vec3(.107,.087,.069):vec3(.070,.121,.18);
#ifdef PHOTO
 fogColor=mix(vec3(.059,.113,.143),vec3(.056,.049,.044),deep);
 if(r>17.&&m<14&&deep>0.){
   float under=abs(mod(world.z+.79+H*.5,H)-H*.5);
   c+=deep*vec3(.059,.058,.058)*exp(-2.1*under)*(.5+.5*ao);
 }
#endif
 float fog=1.-exp(-max(0.,d-1.6)*(amber?.0108:.0087)*(1.+.11*abs(view.z)));
#ifdef PHOTO
 #ifdef CINEMA
 fog=1.-exp(-max(0.,d-1.3)*mix(.0151,.0094,deep));
#else
 fog=1.-exp(-max(0.,d-1.3)*mix(.0172,.0106,deep));
#endif
 // Air light around the high return gallery, with a cool leaking strip along the perimeter.
 fogColor+=smoothstep(42.,110.,d)*vec3(.006,.005,.004)*deep;
#endif
#ifdef PHOTO
 if(m>=14 && m<=17)fog*=1.-.71*smoothstep(17.,67.,d);
 if(m<14 && deep>0.){
   float band=abs(mod(world.z+H*.5,H)-H*.5);
   c+=deep*vec3(.037,.026,.021)*smoothstep(19.,47.,d)*exp(-2.6*band);
   fog*=1.-.51*smoothstep(31.,92.,d);
 }
 c=mix(c,fogColor,fog);c*=1.-deep*.135*smoothstep(18.,107.,d);
#else
 c=mix(c,fogColor,fog);c*=1.-deep*.38*smoothstep(18.,99.,d);
#endif
 // The fourth-root encoding preserves highlights in a portable 8-bit MSAA buffer.
 if(gallery&&m==0&&r>13.59&&r<15.32){
  float nearBand=abs(mod(world.z+H*.5,H)-H*.5);
  c+=vec3(.056,.046,.028)*exp(-3.3*nearBand)*smoothstep(13.59,13.73,r)*(1.-smoothstep(15.19,15.32,r));
 }
 result=vec4(sqrt(sqrt(clamp(c*.0625,vec3(0.),vec3(1.)))),1.);
}
