#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp sampler2D;
in vec3 world,N,local;
in vec2 tc;
in vec4 irradiance;
flat in int M;
out vec4 result;
uniform sampler2DArray scans,largeMaps;
uniform sampler2D bounce,drum,probe;
uniform vec3 eye;
uniform bool amber;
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
 if(m==0&&r<18.1&&abs(local.y)<3.62&&local.x>7.25){
  float y=abs(local.y),s=local.y>0.?46.:0.;
  float x=(local.x-8.87)/6.89;
  float away=max(0.,max(-x,x-1.))*6.89;
  bool inside=dot(n.xy,vec2(0.,sign(local.y)))<0.;
  if(away<.03)inside=y<1.69;
  float edge=smoothstep(-.14,1.16,away);
  vec3 face=lightAt(vec2(x,inside?(z+.006)/.97:(z+.467)/1.459),vec4(584.,(inside?932.:840.)+s,440,46));
  return mix(face+vec3(.047,.071,.097),vec3(.27,.39,.48)+.38*base,edge);
 }
 if(m==0&&r>13.4&&r<15.36){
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
vec3 lighting(vec3 p,vec3 n,vec3 v,float gloss,float metal,float ao,int m){
 float NV=clamp(dot(n,v),.0,1.);vec3 refl=reflect(-v,n);
 float fres=pow(1.-NV,5.);
 vec3 F0=m==6||m==8?vec3(.33,.203,.129):vec3(.15,.17,.177);
 vec3 F=mix(mix(vec3(.031),F0,metal),vec3(.74),fres);
 float angle=atan(refl.y,refl.x);
 float lobe=.17+.44*max(refl.z,0.)+.8*pow(max(0.,dot(refl,vec3(.475,-.57,.671))),3.);
 vec3 env=vec3(.207,.365,.532)*lobe;
 env+=vec3(.7,.835,1.)*pow(max(0.,refl.z),14.)*.7;
 env+=vec3(.31,.22,.146)*max(0.,-refl.z);
 float strip=exp(-sq((refl.z-.14)/(.08+.24*(1.-gloss))))*(.6+.4*cos(angle*18.));
 env+=strip*vec3(.67,.69,.72)*(.21+.53*gloss);
 // Integrate the closest vertical fluorescent along its axis for a broad reflected highlight.
 float t=atan(p.y,p.x),k=floor((p.z-.175)/H);
 float a=k*2.094395+round((t-k*2.094395)/PI)*PI;
 a+=clamp(round((t-a)/.698132),0.,2.)*.698132;
 vec3 L=vec3(cos(a)*4.51,sin(a)*4.51,k*H+2.48+clamp((mod(a-k*2.094395+.03,PI)-A)/W,0.,1.)*H)-p;
 float dr=dot(L.xy,refl.xy)/max(.04,dot(refl.xy,refl.xy));
 L.z+=clamp(dr*refl.z-L.z,-.66,.66);
 vec3 h=normalize(normalize(L)+v);
 float al=.055+.47*sq(1.-gloss);
 float ndh=max(0.,dot(h,n));
 float hi=sq(al/max(.002,(1.-ndh*ndh)+al*al));
 env+=vec3(1.,.716,.478)*min(4.,hi*(.034+.075*metal)/(1.+.094*dot(L,L)))*smoothstep(-.1,.3,dot(n,normalize(L)));
 vec2 uv=vec2(.5-atan(refl.y,refl.x)/6.2831853,.5+asin(clamp(refl.z,-1.,1.))/PI);
 vec3 ir=textureLod(probe,uv,1.6+4.2*(1.-gloss)).rgb;
 ir=ir*ir; ir=ir*ir*8.;
 env=env*.62+ir*(.54+.57*metal);
 return env*F*(.17+.83*ao)*(.40+.80*gloss);
}
void main(){
 int m=clamp(M,0,25);
 vec3 path=world-eye;
 float d=max(length(path),.001),r=length(local.xy);
 vec3 view=-path/d;
 vec4 a=pigments[m];
 float az=atan(local.y,local.x);
 float ao=irradiance.a;
 vec3 c;
 if(m<14){
  float k=float(layer[m]);
  vec2 st=tc/a.a;
  // Panel seams are independent from the continuous grain on the concrete drum.
  if(m==2&&r<4.32)st=vec2(atan(world.y,world.x)*4.121,world.z)/3.4;
  vec2 dx=dFdx(st),dy=dFdy(st);
  float hd=k==0.?0.:k==2.?1.:k==3.?2.:k==5.?3.:-1.;
  vec3 tex=hd>=0.?textureGrad(largeMaps,vec3(st,hd),dx,dy).rgb:textureGrad(scans,vec3(st,k),dx,dy).rgb;
  vec3 nr=textureGrad(scans,vec3(st,k+7.),dx,dy).rgb;
  vec3 alb=a.rgb*pow(max(tex,vec3(.001)),vec3(2.2));
  if(m==8||m>=12)alb=a.rgb;
  vec3 n=normalize(N);
  if(dot(n,view)<0.)n=-n;
  vec3 dp1=dFdx(world),dp2=dFdy(world);
  vec3 basisX=cross(dp2,n),basisY=cross(n,dp1);
  vec3 u=basisX*dx.x+basisY*dy.x,v=basisX*dx.y+basisY*dy.y;
  float sc=inversesqrt(max(max(dot(u,u),dot(v,v)),1.e-16));
  n=normalize(n+((nr.x-.5)*u+(nr.y-.5)*v)*sc*(m<6?1.47:.8));
  float gloss=1.-mix((m==4||m==5?.39:m<6?.73:m==6?.23:.38),nr.b,.42);
  float metal=m>=6&&m<12?(m==9?.26:.75):0.;
  vec3 b=field(m,normalize(N),r,az,irradiance.rgb,ao);
  float grime=texture(scans,vec3((world.xy+world.zz*vec2(.17,.9))*.194,3.)).g;
  float streak=texture(scans,vec3(vec2((world.x+world.y)*.47,world.z*.12),1.)).r;
  float worn=clamp((grime-.52)*.97+(streak-.36)*.39+.76,.24,1.07);
  if(m<6||m==9)alb*=worn;
  if(m==9)alb*=vec3(.73,.91,1.);
  if(m==9)alb=mix(alb,vec3(.041,.009,.0025),.38*smoothstep(.6,.73,grime));
  vec3 refl=lighting(world,n,view,gloss,metal,ao,m);
  c=alb*b*(1.-metal*.64)*clamp(1.+dot(n-normalize(N),normalize(vec3(.27,-.41,.67)))*.9,.75,1.24);
  c+=refl;
  if(m==12)c*=.51;
  if(m==5)c+=vec3(.051,.046,.037);
  if(m==7||m==6)c+=vec3(.006,.007,.01);
  if(m==0&&r>7.66&&r<8.22&&n.z<.04)c+=vec3(.015,.018,.024);
  if(m==13)c=a.rgb*1.69*(.88+.22*grime);
 }else if(m<=18){
  vec2 uv=vec2(world.x+world.y,world.z);
  float streak=texture(scans,vec3(uv*vec2(.88,.34),1.)).r;
  float patina=texture(scans,vec3(uv*vec2(2.4,.324),3.)).g;
  float f=clamp(.14+streak+patina,.22,1.31);
  c=a.rgb*a.a*f*(m==14?1.24:1.09);
  if(m==14)c*=(.49+.65*max(0.,dot(view,normalize(N))))*mix(vec3(.73,.53,.43),vec3(1.),smoothstep(.31,.58,patina));
  if(m==16)c*=1.-.941*smoothstep(.17,.28,abs(mod(world.z+H*.5,H)-H*.5)+.104*(patina-.5));
 }else{
  float veil=texture(scans,vec3(world.xy*1.31+vec2(.015,.048)*world.z,3.)).r;
  c=a.rgb*(irradiance.rgb+.021+a.a*(.061+2.59*veil));
  float gleam=texture(scans,vec3(tc*.18,1.)).g;
  c+=vec3(.018,.04,.052)*(.51+.53*cos(world.z*6.1))*(.33+1.42*gleam);
  c+=lighting(world,normalize(N),view,.43,.26,.83,m)*.38;
 }
 if(r<7.79&&m<=9&&m!=2&&az>.299&&az<1.786){
  float t=28.*((az-A)/W);
  float j=clamp(floor(t/7.),0.,3.)*7.+3.5;
  float reach=pow(max(0.,1.-abs(t-j)*.37),2.);
  float dt=abs(local.z-(j+.5)*H/28.);
  float dist=abs(7.705-r);
  float cone=(1.-smoothstep(.06,.44,dt))*exp(-4.*dist);
  c+=vec3(.42,.193,.048)*(reach*cone);
  if(m==0&&r>7.55)c+=vec3(.025,.024,.019)*exp(-3.*dt);
 }
 if(m<14&&m!=2&&m!=9&&r<12.){
  float level=(world.z-local.z)/H;
  float a=1.-smoothstep(0.,1.,abs(level));
  c*=mix(vec3(.575,.686,.761),vec3(1.),a);
 }
 if(amber&&m<14)c=mix(c,dot(c,vec3(.3,.56,.14))*vec3(1.,.818,.683),.84)*.78;
 vec3 fogColor=amber?vec3(.107,.087,.069):vec3(.070,.121,.18);
 float fog=1.-exp(-max(0.,d-1.6)*(amber?.014:.0105));
 c=mix(c,fogColor,fog);
 // The fourth-root encoding preserves highlights in a portable 8-bit MSAA buffer.
 if(m==0&&r>13.59&&r<15.32&&abs(local.y)>1.93){
  float nearBand=abs(mod(world.z+H*.5,H)-H*.5);
  c+=vec3(.10,.077,.045)*exp(-3.3*nearBand)*smoothstep(13.59,13.73,r)*(1.-smoothstep(15.19,15.32,r));
 }
 result=vec4(sqrt(sqrt(clamp(c*.0625,vec3(0.),vec3(1.)))),1.);
}
