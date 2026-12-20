precision highp sampler2DArray;
uniform sampler2DArray baseMaps, surfaces;
uniform highp sampler3D bounceVolume;
uniform float roomLength,pierPitch;
uniform sampler2D signs, lightmap, propMap;
uniform highp sampler2D shadowDepth;
uniform mat4 shadowProjection;
uniform float shadowEnabled;
uniform float H,R,B,I,S,bay,limit,mech;
varying vec3 wp,wn,tint;
varying vec4 data;
varying vec2 vuv;
#include <well>
const vec3 amber=vec3(1.,.53,.227);
const vec3 sky=vec3(.46,.654,.744);
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
float hsh(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(u),hsh(u+vec2(1,0)),f.x),mix(hsh(u+vec2(0,1)),hsh(u+1.),f.x),f.y);}
mat3 tangent(vec3 n, vec3 pos, vec2 uv){
 vec3 a=dFdx(pos), b=dFdy(pos);
 vec2 c=dFdx(uv), d=dFdy(uv);
 vec3 x=cross(b,n),y=cross(n,a);
 vec3 t=x*c.x+y*d.x, u=x*c.y+y*d.y;
 return mat3(t*inversesqrt(max(dot(t,t),1e-16)),u*inversesqrt(max(dot(u,u),1e-16)),n);
}
vec3 illuminate(vec3 delta,vec3 source,vec3 n,vec3 v,vec3 diffuse,float rough,vec3 F){
 float ds=dot(delta,delta);
 vec3 l=delta*inversesqrt(ds+.00001);
 vec3 halfV=normalize(v+l);
 float nl=sat(dot(n,l)),nh=sat(dot(n,halfV)),nv=sat(dot(n,v));
 float a=max(.015,pow(rough,4.));
 float denom=nh*nh*(a-1.)+1.;
 float D=a/(denom*denom+.00005);
 float k=(rough+1.)*(rough+1.)*.125;
 vec3 spec=mix(F,vec3(1),pow(1.-sat(dot(l,halfV)),5.))*D/(4.*mix(nl,1.,k)*mix(nv,1.,k)+.001);
 return (diffuse*(nl+.09)+spec*nl)*source/(.5+ds);
}
#include <stair>
float visibility(vec3 pos){
 if(shadowEnabled<.5)return 1.;
 vec4 coord=shadowProjection*vec4(pos,1.);
 vec3 p=coord.xyz/coord.w*.5+.5;
 if(coord.w<=0.||p.z>=1.||min(p.x,p.y)<.003||max(p.x,p.y)>.997)return 1.;
 float result=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   float z=texture2D(shadowDepth,p.xy+vec2(float(i),float(j))*.0025).x;
   result+=smoothstep(-.0008,.0008,z-p.z+.00104);
 }
 return .22+.78*result/9.;
}
float openCone(vec3 eye){return pow(max(0.,dot(eye,normalize(vec3(-.33,-.53,1.)))),8.);}
void main(){
 int id=int(data.x+.5);
 float dist=distance(cameraPosition,wp);
 vec3 n=normalize(wn)*(gl_FrontFacing?1.:-1.);
 vec3 v=normalize(cameraPosition-wp);
 float r=max(.001,length(wp.xz)),theta=atan(wp.x,wp.z);
 vec3 outD=vec3(wp.x/r,0.,wp.z/r),side=vec3(outD.z,0.,-outD.x);
 float floorId=floor((wp.y+.37)/H);
 float y=wp.y-floorId*H;
 float phi=mod(theta+.5*bay,bay)-.5*bay, x=sin(phi)*r;
 float wall=r*cos(phi);
 vec2 seed=vec2(floor(theta/bay+.5),floorId);
 float q=hsh(seed);
 float t=dot(wp.xz,vec2(.81,.58));
 vec2 proj=abs(n.y)>.62?wp.xz:vec2(dot(wp.xz,normalize(vec2(n.z,-n.x)+.0001)),wp.y);
 vec3 rgb=vec3(0),base=tint;float rough=.7,metal=0.,alpha=1.;
 #ifdef PROP
 vec4 readColor=texture2D(propMap,vuv);
 if(readColor.a<.48)discard;
 base=readColor.rgb;
 #else
 if(id==29){
   float trim=abs(dot(n,v));
   float grunge=noise(wp.xz*9.1+vec2(wp.y,0.))*.19;
   rgb=tint*(.36+.41*trim+grunge)*(.87+.13*cos(theta*3.+wp.y*.7));
 }else if(id==20){
   vec2 st=vec2(vuv.x*4.9,vuv.y);
   float grime=noise(st*vec2(9.,2.2))*.54+noise(st*49.)*.22;
   float dirt=texture(baseMaps,vec3(st*.78,7.)).g;
   float run=smoothstep(.40,.94,noise(vec2(st.x*7.,.45))+noise(st*vec2(22.,2.))*.23);
   float mottle=smoothstep(.16,.68,grime+vuv.y*.23-.21);
   float patina=run*pow(sat(vuv.y),2.1)*mottle;
   // Mineral deposits behind the sealing bar of each light drum.
   float seal=abs(fract(vuv.x*10.+.036)-.5);
   if(r>R-4.6&&r<R-1.7)patina+=smoothstep(.26,.5,seal)*(.46+.39*grime)*smoothstep(.06,.82,vuv.y);
   float edge=smoothstep(.23,.49,abs(vuv.y-.5));
   if (r>R-4.8&&r<R-1.7){
     float bevel=smoothstep(.31,.5,abs(fract(vuv.x*10.)-.46))*edge;
     edge=clamp(.68*edge+.45*bevel,0.,1.);
   }
   patina=smoothstep(.18,.84,patina+.37*run*edge+grime*.17);
   float face=pow(abs(dot(n,v)),.44);
   float rib=r<I+1.?0.:step(.946,fract(vuv.x*10.));
   float old=1.-smoothstep(.5,.91,grime+.38*edge);
   rgb=tint*(.48+.34*old)*(.53+.45*face)*(.968-.29*edge)*(.99-rib*.65);
   rgb*=mix(vec3(.86,.88,.9),vec3(.19,.075,.025),patina)*(.84+.38*dirt);
   if(r>R-1.7)rgb*=1.21;

   else if(r>R-4.6)rgb*=.67+.27*face;
   if(r<I+1.)rgb*=2.51;
   if(r>R-4.8&&r<R-1.65&&abs(n.y)>.8)rgb*=.39;
   if(r>R-4.8&&r<R-1.7){
      float rivulet=smoothstep(.50,.85,noise(vec2(st.x*14.,4.))+noise(st*vec2(72.,3.))*.25);
      float drips=smoothstep(.62,1.05,rivulet*(.52+.49*vuv.y)+grime*.26);
      rgb*=mix(vec3(1.),vec3(.65,.37,.14),drips*.71);
      rgb*=mix(vec3(.94,.87,.78),vec3(1.04),1.-edge);
   }
 }else if(id==11){
   rgb=tint*mix(1.44,2.97,smoothstep(B-.5,B+.8,r));
 }else if(id==23){
    base=tint*(.69+.24*noise(proj*79.)+.21*noise(proj*29.));
    rough=.91;
 }else if(id==10){
   vec2 st=vuv;
   // Interior mapping behind the glass. Near mullions are real geometry.
   // Intersect the viewing ray with a curtain and a recessed service alcove.
   vec3 right=vec3(n.z,0.,-n.x);
   float nv=max(.15,dot(n,v));
   vec2 slope=vec2(dot(v,right)*.52,v.y)/nv;
   vec2 back=st-slope*(.12+data.w*.21);
   float face=smoothstep(0.,.07,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
   float reveal=smoothstep(-.08,.06,min(min(back.x,1.-back.x),min(back.y,1.-back.y)));
   float slats=1.-.66*smoothstep(.71,.86,fract(back.y*11.+.2*data.w));
   float curtain=.74+.17*cos(back.x*86.+data.w*16.)+.09*sin(back.x*47.);
   float gauze=mix(slats,curtain,smoothstep(.31,.41,data.w));
   float shade=1.-smoothstep(.33+data.w*.3,.52+data.w*.31,back.y+.04*cos(back.x*8.));
   vec2 src=back-vec2(.12+data.w*.75,.53+data.w*.34);
   float lamp=exp(-length(src*vec2(13.,15.)));
   float shadow=1.-smoothstep(.035,.119,abs(back.x-.47))*(1.-smoothstep(.12,.5,back.y))*.45;
   rgb=tint*face*(.017+(.017+.215*lamp+.071*shade)*(.54+data.w)*reveal*gauze*shadow);
   vec3 ray=reflect(-v,n);
   float glass=pow(1.-nv,3.)*.87+.088;
   float band=exp(-abs(fract(ray.y*2.4+wp.y/H)-.49)*9.);
   rgb+=sky*glass*(.044+.064*band)*(.56+.39*noise(proj*16.));
   rgb+=vec3(.062,.058,.047)*band*glass*smoothstep(.85,.99,abs(sin(atan(ray.x,ray.z)*6.)));
   rgb*=.87+.26*noise(proj*vec2(81.,6.2));
 }else if(id==12){
   vec2 st=(vec2(mod(data.w,16.),15.-floor(data.w/16.))+.02+vuv*.96)/16.;
   vec4 signTex=texture2D(signs,st);
   #ifdef LABEL
   if(signTex.a<.47||noise(proj*157.)<.075)discard;
   #endif
   base=signTex.rgb*tint*mix(.47,1.,noise(proj*28.));
 }else if(id==13||id==19){
   vec2 st=(vuv-.5)*2.;
   float k=sat(1.-dot(st,st));
   alpha=id==13?k*k*.86:smoothstep(.62,.95,k*.71+noise(st*6.)*.46+noise(st*16.)*.13)*.79;
   base=vec3(.012,.009,.007);rough=.24;
 }else{
   int layer=id;
   if(id==21||id==22||id==27)layer=7;
   if(id==24||id==28||id==30)layer=2;
   if(id==25||id==26)layer=3;
   // Unfold along the circumference instead of restarting the same sample
   // on every small wedge. Riser and tread coordinates meet at the nosing.
   if(id==27 || (id==21 && r<S+.15)) {
     if(abs(n.y)<.62)proj=vec2(theta*(id==27?I:S),wp.y);
   }
   if(id==24 && abs(n.y)<.6)proj=vec2(r+wp.y*.19,wp.y);
   if(id==25)proj=vec2(r,wp.y+theta*5.);
   if(id==26)proj=vec2(theta*r,wp.y+r);
   if(id==28)proj=wp.xz;
   if(id==23)layer=5;
   if(id==14||id==15||id==16)layer=3;
   if(id==17)layer=7;
   if(id==18)layer=8;
   float scl=layer==0?6.7:layer==8?1.0:layer==7?2.35:layer==2?2.85:2.1;
   if(id==22&&abs(n.y)<.6)proj=vec2(vuv.x*3.87,vuv.y*H);
   if(layer==6&&abs(n.y)>.6)proj=vec2(x,wall);
   vec2 st=proj/scl+vec2(id>=24||id==21?0.:floorId*.271,0.);
   vec3 scan=texture(baseMaps,vec3(st,layer)).rgb;
   vec3 surf=texture(surfaces,vec3(st,layer)).rgb;
   float lum=dot(scan,vec3(.29,.59,.12));
   float grain=lum*(layer==2?13.:layer==4?8.:layer==3?6.3:layer==5?7.:layer==6?7.1:layer==7?3.6:layer==8?3.1:2.42);
   base*=mix(.22,1.,min(1.8,grain));
   if(layer==8)base=mix(vec3(.097,.038,.016),tint,smoothstep(.03,.39,lum));
   if(layer==3||layer==8||layer==4||layer==9){
     metal=id==14||id==16?.04:id==15?.76:layer==4?.26:.57;
     base=mix(base,scan*.64,layer==3?.22:.09);
   }
   rough=clamp(surf.b*(layer==2?.63:id==15?.54:.81)+.09,.24,.93);
   if(id==16)rough=.88;
   if(id==17)base=mix(base,tint,.42);
   if(id==30){
     vec2 q=(vuv-.5)*vec2(3.32,2.84);
     vec2 cell=abs(fract(q*vec2(2.65,2.37)+.5)-.5);
     float diamond=cell.x+cell.y;
     float border=min(1.66-abs(q.x),1.42-abs(q.y));
     float trim=1.-smoothstep(.019,.049,abs(diamond-.386));
     float stripe=smoothstep(.152,.17,border)*(1.-smoothstep(.244,.26,border));
     float warp=noise(proj*vec2(125.,28.))*.27+noise(proj*14.)*.23;
     base=mix(tint,vec3(.087,.077,.053),stripe+trim*.52);
     base=mix(base,vec3(.471,.328,.174),trim*.29+.44*(1.-smoothstep(.03,.12,diamond)));
     base*=.59+warp+.19*noise(proj*343.);
     rough=.97;
   }
   if(id==24) {
     float up=step(.62,n.y);
     float traffic=smoothstep(.18,.95,min(r-I,S-r));
     float edge=mix(vuv.y,hand<0.?vuv.x:1.-vuv.x,up);
     float joint=mix(1.-vuv.y,1.-edge,up);
     float grime=noise(proj*4.1+noise(proj*12.))*.68+noise(proj*38.)*.32;
     float grit=noise(proj*135.);
     float speckle=smoothstep(.74,.93,grit)*.31-smoothstep(.77,.94,1.-grit)*.58;
     base=mix(tint*vec3(.86,.86,.845),base,.64)*(.71+.52*grime+speckle);
     base*=.69+.31*traffic;
     // Inside corner and underside of the metal nosing.
     base*=mix(.48+.52*smoothstep(.19,.49,vuv.y),.61+.39*smoothstep(.0,.24,edge),up);
     base*=mix(.49+.51*smoothstep(.033,.19,joint),1.,up);
     rough=mix(.79,.42+.23*grime,traffic*up);
   }
   if(id==25||id==26){
     float upper=clamp(n.y*.6+.72,0.,1.);
     float rub=smoothstep(.37,.79,noise(proj*6.4)*.39+noise(proj*38.)*.28+.34*upper);
     vec3 patina=vec3(.083,.051,.032)*(.61+.9*grain);
     base=mix(patina,tint*vec3(.78,1.02,1.23),rub);
     rough=.57-.27*rub;
     metal=.72;
     if(id==25){
       float u=abs(vuv.x-.5);
       float channel=1.-smoothstep(.02,.05,abs(u-.224));
       float socket=length(vec2(fract((r-I+.08)*2.52)-.5,(vuv.x-.5)*.191));
       base*=1.-.64*channel;
       base*=.26+.74*smoothstep(.014,.022,socket);
     }
   }
   if(id==28){
     base=mix(base,tint,.55)*(.53+.43*noise(proj*16.));
     rough=.43;
   }
   vec2 m=(surf.rg-.5)*vec2(2.,2.)*(layer==7?1.25:1.);
   n=normalize(tangent(n,wp,st)*vec3(m,sqrt(max(.08,1.-dot(m,m)))));
   if(dist<39.){
    float cloud=noise(wp.xz*.7+wp.y*.16);
    float streaks=noise(proj*vec2(18.,.71)+cloud);
    float leak=smoothstep(.44,.88,streaks*cloud+.18*noise(proj*4.));
    if(id>=24||abs(n.y)>.72||id==17)leak*=.19;
    if(id==17){
     base=mix(base,tint,.54);
     base*=.86+.165*noise(proj*5.67)+.108*noise(proj*91.);
     rough=.79;
    }
    if((id==3||id==4||id==15)&&dist<16.){
      float scuff=noise(vec2((wp.x+wp.z)*34.,wp.y*166.));
      float rub=smoothstep(.65,.85,scuff+.27*noise(proj*9.2));
      float flake=smoothstep(.66,.83,noise(proj*37.)*.47+noise(proj*12.)*.67);
      base=mix(base,vec3(.163,.13,.105),.18*rub+.27*flake);
      rough=clamp(rough+.086*(scuff-.5)-rub*.14,.23,.84);
    }
    base*=.83+.28*cloud;
    base=mix(base,base*vec3(.39,.23,.15),leak*.86);
    if(id==2||id==0||id==7||id==27)base+=vec3(.084,.078,.071)*smoothstep(.68,.94,cloud*streaks+.13);
    rough=clamp(rough-.14*leak+.11*cloud,.16,.97);
    if((id==1||id==7||id==0||id==27)&&abs(n.y)<.64){
      vec2 mount=fract(proj*vec2(1.7,1.38))-.5;
      float pit=length(mount);
      base*=.36+.64*smoothstep(.013,.03,pit);
      base*=mix(.7,1.,smoothstep(.0,.008,abs(fract(proj.y*.69)-.5)));
    }
    if(id==27){
      float seam=abs(fract(theta*18./PI+.5)-.5);
      base*=.54+.46*smoothstep(.006,.029,seam);
      base*=.68+.26*cloud+.19*noise(proj*6.);
    }
    if(id==21||id==22){
      if(id==21 && r<S+.16 && abs(n.y)<.53) {
        // A radial saw cut along each precast unit. Feather thin lines in
        // screen space, especially on the overhead flights.
        float cut=theta*7.64;
        float gap=abs(fract(cut+.5)-.5);
        float aa=max(.0015,fwidth(cut));
        base*=1.-.71*(1.-smoothstep(.0,.007+aa,gap))*min(1.,.011/aa);
      }
      // Small aggregate, mineral bloom and surface runoff vary independently
      // of the fineness of mesh tessellation.

      float f=noise(proj*vec2(2.1,.48))*.62+noise(proj*vec2(3.1,1.67))*.38;
      float runoff=noise(proj*vec2(28.,.46))*.72+noise(proj*vec2(70.,1.6))*.28;
      float seam=abs(vuv.y-.5);
      base=mix(base,vec3(.195,.185,.167),.36);
      base*=.78+.43*f+.164*(noise(proj*53.)-.5);
      base*=1.-.13*smoothstep(.49,.86,noise(proj*6.)*noise(proj*43.)+.24);
      // The edge of a casting is polished at hand height and rough lower down.
      base*=.926+.124*noise(proj*vec2(11.,.83));
      base*=1.-.259*smoothstep(.56,.77,runoff)*smoothstep(.16,.67,seam+f*.17);
      rough=.69+f*.28;
    }
    if(id==1 && n.y>.5 && r>S && r<R){
      // Dirt torn up by carts at the joints. Offset each pour to break up scan repetition.
      float seam=abs(fract(wall*.62+.321)-.5);
      base=mix(base,vec3(.152,.141,.128),.79);
      base*=.68+.33*noise(wp.xz*3.)+.13*noise(wp.xz*16.);
      base*=.69+.31*smoothstep(.003,.016,seam);
      rough=.604+.21*cloud;
    }
    if(id==2){
      vec2 p=proj+floorId;
      float damp=clamp((noise(p*1.6)+.5*noise(p*4.)-.81)*2.5,0.,1.);
      base*=1.-.36*damp;
      rough=mix(rough,.23,damp);
    }
   }
 }
 #endif
 #ifndef PROP
 if(id!=11&&id!=10&&id!=20&&id!=29){
 #endif
 vec3 F=mix(vec3(.047),base,metal),albedo=base*(1.-metal*.72);
 // Approximate inter-deck sky occlusion and reflected light.
 float outer=smoothstep(R-.6,R+2.5,r);
 float openSky=1.-outer*.86;
 float contact=.49+.51*smoothstep(0.,.58,min(abs(y),abs(y-H+.6)));
 contact=mix(contact,1.,abs(n.y)*.82);
 float day=.49+.19*cos(theta*3.+floorId*.13);
 vec3 ambient=sky*openSky*(.28+.2*n.y)*day+vec3(.045,.046,.041);
 ambient*=mix(1.,.43,smoothstep(H-1.24,H-.53,y));
 rgb=base*ambient*contact;
 vec3 lightColor=q<.19?vec3(.51,.92,1.):amber;
 if(r>R-3.){
  if(mech>.5&&r<R+.2){
    float lateral=mod(theta-floorId*hand*2.*PI/3.+bay*2.+PI,PI*2.)-PI;
    vec3 spot=outD*(R-2.23-r)+side*(-1.33-lateral*r)+vec3(0.,2.47-y,0.);
    rgb+=illuminate(spot,amber*5.86,n,v,albedo,rough,F);
  }
  float brightness=(q>.69?.084:.76)*(.78+.31*hsh(seed+2.));
  float z=B-(B-R)*.49;
  vec3 d=outD*(z-wall)-side*x+vec3(0.,H-1.27-y,0.);
  float baked=texture2D(lightmap,vec2(.5+phi/bay,sat((r-R)/(B-R)))).r;
  float pool=mix(.92,clamp(baked*1.6,.19,1.29),sat(n.y)*smoothstep(.0,.35,1.-abs(y)));
  rgb+=illuminate(d,lightColor*brightness*6.8*pool,n,v,albedo,rough,F);
  rgb+=illuminate(outD*(B-.31-wall)-side*(x-.91)+vec3(0.,1.85-y,0.),amber*(.16+q*.61),n,v,albedo,rough,F);
  float pier=mod(theta,2.*bay)-bay*.5;
  vec3 b=outD*((r<R+.49?R-.69:R+1.75)-r)-side*pier*r+vec3(0.,2.86-y,0.);
  rgb+=illuminate(b,amber*2.09,n,v,albedo,rough,F);
  rgb*=mix(1.,.39,smoothstep(H-1.14,H-.41,y));
  if(wall>B+.34){
   float depth=wall-B;
   vec3 localZ=outD*cos(phi)-side*sin(phi);
   vec3 localX=side*cos(phi)+outD*sin(phi);
   float w=B*tan(bay*.5)-.11;
   float L=mix(7.,roomLength,mech);
   vec3 coord=vec3(.5+x/(2.*w),y/(H-.71),(.5*mech+.5*clamp(depth/L,.019,.981)));
   vec3 bounce=texture(bounceVolume,coord).rgb;
   bounce*=bounce;
   rgb=base*(bounce*.83+vec3(.015,.019,.024))*(.74+.26*contact);
   float vis=visibility(wp+n*.012);
   if(mech>.5){
     vec3 utility=localZ*(3.94-depth)+localX*(2.02-x)+vec3(0.,2.06-y,0.);
     rgb+=illuminate(utility,amber*1.92,n,v,albedo,rough,F);
     for(int j=0;j<4;j++){
       float dz=2.+3.89*float(j);
       vec3 src=localZ*(dz-depth)+localX*(clamp(x,-.48,.48)-x)+vec3(0.,3.08-y,0.);
       float light=(.12+.88*smoothstep(-.22,.42,src.y))*(.21+.79*vis);
       rgb+=illuminate(src,(j==2?amber*1.57:sky*(j==3?4.95:6.21))*light,n,v,albedo,rough,F);
     }
   }else{
     vec3 src=localZ*(4.49-depth)+localX*(.33-x)+vec3(0.,2.65-y,0.);
     vec3 entry=localZ*(1.43-depth)+localX*(-.59-x)+vec3(0.,2.65-y,0.);
     vec3 table=localZ*(6.23-depth)+localX*(2.29-x)+vec3(0.,1.52-y,0.);
     vec3 warm=vec3(1.,.638,.365);
     float shade=.245+.755*smoothstep(-.24,.86,src.y);
     rgb+=illuminate(src,warm*4.32*shade*vis,n,v,albedo,rough,F);
     rgb+=illuminate(entry,warm*2.13*shade,n,v,albedo,rough,F);
     rgb+=illuminate(table,amber*1.31,n,v,albedo,rough,F);
     rgb+=base*vec3(.021,.046,.077)*exp(-abs(depth)*.34);
   }

   float trim=min(abs(abs(x)-w),abs(L-depth));
   if(metal>.16){
     vec3 ray=reflect(-v,n);
     vec3 reflected=vec3(.056,.067,.079)*(.25+.75*smoothstep(-.11,.63,ray.y));
     float bars=exp(-abs(fract((depth+ray.z*1.25)/3.89)-.51)*12.);
     rgb+=F*reflected*(1.-rough)*(.3+bars*2.54);
   }
   float edge=abs(n.y)>.66?trim: min(min(abs(y),abs(H-.71-y)),max(abs(abs(x)-w),abs(L-depth)));
   rgb*=.55+.45*smoothstep(.015,.38,edge);
  }
 }else{
  float along=mod(theta+PI,2.*PI/3.)-PI/3.;
  float lane=mod(theta+PI/9.,2.*PI/9.)-PI/9.;
  float stairY=H*(floorId+along*hand/(2.*PI/3.));
  float dy=mod(stairY+2.38-wp.y+H*.5,H)-.5*H;
  vec3 src=outD*(I+.79-r)-side*lane*r+vec3(0.,dy,0.);
  rgb+=illuminate(src,amber*3.47,n,v,albedo,rough,F);
  vec3 crosslight=outD*(S-.72-r)-side*lane*r+vec3(0.,1.83,0.);
  rgb+=illuminate(crosslight,sky*1.31,n,v,albedo,rough,F);
  vec3 bridge=side*(sign(along)*1.77-along*r)+outD*((r<(S+R)*.5?S+.53:R-1.12)-r)+vec3(0.,1.52-y,0.);
  rgb+=illuminate(bridge,amber*3.25,n,v,albedo,rough,F);
  if(r>S && abs(along)*r<2.6){
    float strip=sin((r-S)*2.19);
    float across=abs(along)*r;
    rgb+=albedo*amber*.15*exp(-abs(across-1.72)*1.6)*(.7+.3*strip);
    if(n.y>.76)rgb*=.55+.45*(1.-smoothstep(1.38,1.81,across));
  }
 }
 if(r>R-.8){
   float edge=min(abs(y-.01),abs(y-H+.64));
   float wallDistance=wall<B?abs(B-.13-wall):min(abs(abs(x)-B*tan(bay*.5)+.2),abs(B+6.78-wall));
   float seam=mix(wallDistance,edge,sat(1.-abs(n.y)));
   float pierD=length(vec2(max(abs(mod(theta,2.*bay)-bay*.5)*r-.6,0.),max(abs(r-R-.56)-.85,0.)));
   float foot=min(seam,mix(5.,pierD,sat(n.y)));
   rgb*=.45+.55*smoothstep(.0,.61,foot);
  }
  vec3 ceramic=wellLight(base,n,wp,r,float(id));
  float street=smoothstep(R-.5,B+.55,r);

  float warm=depthZone(wp.y);
  // Shade the back of the drum, underside of the stair and expansion joints.
  float axis=theta;
  float landingPhase=hand*axis*1.5/PI;
  float slope=fract(2.*(landingPhase/3.-wp.y/(3.*H)));
  float shade=1.-.69*exp(-min(slope,1.-slope)*29.)*(1.-smoothstep(I+.2,I+1.7,r));
  if(id==22){
    float idx=mod(floor(theta*6./PI),3.);
    float stepY=warm>.5?H:H*2.;
    float y1=mod(wp.y-(idx==1.?H+.125:(warm>.5?.64:.414))+stepY*.5,stepY)-stepY*.5;
    float joint=abs(abs(y1)-mix(.64,.48,warm));
    ceramic*=.51+.53*smoothstep(0.,.86,joint);
    ceramic+=mix(vec3(.059,.067,.076),vec3(.117,.098,.068),warm)*exp(-joint*3.3)*base;
    ceramic+=vec3(.043,.041,.04)*exp(-joint*.74)*base;
    ceramic*=.81+.21*abs(dot(v,n))+.19*pow(abs(dot(side,n)),4.);
    ceramic+=vec3(.09,.069,.037)*base*exp(-abs(joint-.12)*17.);

  }
  if(id==21){
    float d=abs(vuv.y-.5);
    float slopeWear=.85+.23*noise(vec2(theta*r*.77,wp.y*1.61));
    ceramic*=slopeWear;
    ceramic*=.796-.26*smoothstep(.36,.5,d);
    float railRim=smoothstep(.43,.5,d)*smoothstep(.72,.95,1.-abs(n.y));
    ceramic+=vec3(.27,.273,.275)*base*railRim;
    if(r<S+.15)ceramic+=base*vec3(.162,.146,.136)*smoothstep(.395,.49,d)*(.31+.69*warm);
    ceramic+=vec3(.079,.082,.079)*exp(-sat(vuv.y)*17.)*base;
    // Reflected light just under the coping, shielded by the concrete web.
    ceramic+=base*warm*vec3(.162,.13,.109)*smoothstep(.79,.99,vuv.y);
    // Worn arrises catch a thin line of reflected light at both seams.
    ceramic+=base*vec3(.105,.106,.107)*smoothstep(.44,.5,d);
    ceramic*=.91+.09*sin(theta*14.+wp.y*.48);
  }
  if(id==27 && warm>.65)ceramic*=.73;
  float lid=smoothstep(.37,.96,-n.y);
  if(r<S+.21){
    float rim=smoothstep(S-.61,S+.02,r);
    if(id==1)ceramic*=.63+.93*rim;
    if(id==2)ceramic*=.55;
   if(id==24)ceramic*=.89;
   if(id==26||id==25)ceramic*=.67;
    if(id==21)ceramic+=base*vec3(.041,.042,.044)*rim;
    ceramic+=base*rim*lid*vec3(.071,.063,.051);
  } else if(r<R-3.5){
    ceramic*=mix(.62,.97,smoothstep(S+.12,R-4.,r));
    if(id==1)ceramic*=.66;
  }
  // The cove opposite a soffit catches spill from adjacent radial lights.
  if(r>R-1.8 && r<R+1.35) {
    float k=exp(-abs(y-.84)*1.06);
    ceramic+=base*vec3(.052,.073,.103)*k;
  }
  vec3 key=rgb*mix(.032,.92,street*street);
  if(r<I+1.4) key+=rgb*.047*max(0.,dot(n,outD));
  if(r<S+1.49 && id!=23){
    float body=id==24?.47:id==25?.31:id==26?.51:id==21?.38:id==1?.45:1.;
    if(r>S-.2 && id==21)body=.016;
    key+=body*stairLight(wp,n,v,albedo,F,rough,float(id),r,theta);
    if(id==25||id==26){
      // Broad reflected gallery light above the swept metal edge.
      vec3 refl=reflect(-v,n);
      vec3 hue=mix(vec3(.37,.69,.8),vec3(.72,.49,.27),warm);
      float high=pow(max(0.,refl.y),5.);
      float band=exp(-abs(refl.y-.34)*11.);
      key+=F*(id==25?.098:.43)*(hue*(.09+.85*high+.54*band)+vec3(.12,.079,.043)*max(0.,-dot(refl,outD)));
    }
  }
  if(id==23){
    ceramic*=1.59;
    ceramic+=base*vec3(.093,.114,.124)*max(0.,n.y);
    ceramic*=.88+.16*noise(proj*vec2(17.,51.)+q);
    ceramic+=base*vec3(.35,.29,.22)*max(0.,dot(n,normalize(vec3(-.25,1.,-.35))))*pow(1.-sat(dot(n,v)),1.3);
  }
  if(id==21 && r>S+.11 && r<R-.52){
    float seam=abs(fract((r-S)/1.84)-.5);
    ceramic*=.8+.2*smoothstep(.0,.019,seam);
    ceramic*=.87+.16*noise(proj*.94);
  }
  if(r<S+2. && id!=23){
    float facing=sat(dot(outD,n));
    float lip=smoothstep(.96,1.,facing);
    ceramic+=.02*base*lip;
  }

  // Emission from the closest opal collar, with shielding by the casings.
  // Use continuous wrap in azimuth. The piers and lamps are fixed in world space.
  if(r>R-7.1&&r<R+1.35){
    float column=floor(theta/pierPitch);
    float phi=(column+.5)*pierPitch-theta;
    float period=warm>.5?H:2.*H;
    float origin=mod(column,3.)==1.?(warm>.5?.125:H+.125):(warm>.5?.64:.414);
    float dh=mod(origin-wp.y+period*.5,period)-period*.5;
    vec3 diff=(outD*cos(phi)+side*sin(phi))*(R-3.18)-r*outD;
    float radius=length(diff);
    vec3 nearest=diff*max(.12,1.-.742/max(.1,radius))+vec3(0.,dh,0.);
    float edge=1.-smoothstep(.33,.52,abs(phi)/pierPitch);
    float incident=sat(dot(n,normalize(nearest)));
    float influence=edge*(1.-smoothstep(2.6,4.17,abs(dh)))*(1.-smoothstep(R+.22,R+1.34,r));
    vec3 lamp=mix(vec3(.639,.78,.89),vec3(.99,.713,.43),warm);
    float scatter=(.071+incident*.67)*influence/(.78+dot(nearest,nearest));
    if(id==22)scatter*=.42;
    ceramic+=lamp*base*scatter;
    float facing=sat(dot(normalize(nearest),reflect(-v,n)));
    ceramic+=lamp*F*(.43+.57*incident)*influence*pow(facing,mix(72.,8.,rough))*.6/(.92+radius);
  }
  if(id==1&&r>S+.4&&r<R-1.05&&n.y>.57) {
    // Bridge traffic polish and diffuse occlusion at the parapets.
    float x=abs(sin(mod(theta+PI/6.,PI/3.)-PI/6.))*r;
    float edge=smoothstep(.87,1.68,x);
    ceramic*=.86-.47*edge;
    ceramic+=base*vec3(.024,.035,.042)*(1.-edge)*pow(1.-sat(dot(n,v)),2.);
  }
  vec3 shaft=ceramic*shade*mix(1.,.2,street)+key;
  shaft+=F*mix(vec3(.044,.078,.097),vec3(.06,.051,.04),warm)*pow(1.-sat(dot(n,v)),3.)*(1.-.71*rough);
  rgb=mix(shaft,rgb,smoothstep(B-.3,B+.59,r));
 #ifndef PROP
 }
 #endif
 rgb=veil(rgb,wp,float(id));
 gl_FragColor=vec4(rgb,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
