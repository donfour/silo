// Unwrap the closest of the two helices. One floor is a third of a turn,
// and the service flight passes each azimuth one and a half floors later.
// Sample only its three lantern stations. A station leaving the arc wraps
// to the neighbouring landing, so the pool is continuous across the joint.
vec3 stairLight(vec3 p,vec3 n,vec3 v,vec3 diffuse,vec3 F,float rough,float id,float r,float a){
 const float sector=2.09439510239;
 float len=1.82/S;
 float sweep=sector-2.*len;
 float spin=a*hand/sector;
 float index=floor((spin-p.y/H+.36)/1.5+.5);
 float arc=spin-1.5*index;
 float f=floor(arc);
 float angle=fract(arc)*sector;
 float climb=clamp((angle-len)/sweep,0.,1.);
 float height=p.y-(f+climb)*H;
 float deep=depthZone(p.y);
 vec3 forward=vec3(p.x,0.,p.z)/r;
 vec3 side=vec3(forward.z,0.,-forward.x);
 vec3 sum=vec3(0.);
 vec3 vellum=mix(vec3(.58,.68,.73),vec3(1.,.552,.263),deep);
 // Aged opal glass scatters most light at the wall. The cooler diffuse
 // field dominates the open walk, especially on residential levels.
 float closeWall=1.-smoothstep(I+.22,I+.94,r);
 vec3 lamp=mix(vellum,vec3(1.,.716,.47),.84*closeWall);
 float inside=1.-smoothstep(S-.68,S+1.48,r);
 float onRise=smoothstep(.0,.09,climb)*(1.-smoothstep(.91,1.,climb));
 for (int j=0;j<3;j++){
   float station=(float(j)+.5)/3.;
   float gap=len+sweep*station-angle;
   float wrap=floor(gap/sector+.5);
   float da=gap-wrap*sector;
   float dh=(f+station-wrap)*H-p.y;
   float gate=1.-smoothstep(.60,1.0,abs(da));
   float ca=cos(da),sa=sin(da)*hand;
   vec3 axis=forward*ca+side*sa;
   // The nearest point on a vertical tube broadens the source on metal.
   vec3 d=axis*(I+.46)-forward*r;
   d.y=dh+2.24;
   d.y-=clamp(d.y,-.52,.52);
   float broad=1.-smoothstep(.08,.55,max(0.,I+.12-r*ca));
   float mask=gate*broad*(.73+.24*cos((f-wrap+station)*11.51));
   float face=dot(n,axis);
   float ds=dot(d,d);
   vec3 l=d*inversesqrt(.03+ds);
   float nl=max(0.,dot(n,l));
   float pool=(nl+.078+.031*max(0.,face))*mask/(.74+ds);
   sum+=diffuse*lamp*pool*(.39+.97*closeWall);
   // Short halo in the rough concrete at each end of the glass.
   float upper=length(vec2(da*(I+.38),abs(dh+2.24)-.73));
   sum+=lamp*diffuse*exp(-5.1*upper)*closeWall*max(0.,face)*.81;
   #ifndef LITE
   if(rough<.75)sum+=illuminate(d,lamp*mask*.23,n,v,vec3(0.),max(.31,rough),F);
   #endif
   // Seat the hood slightly forward of the wall. The lip cuts off the top
   // of the beam, and the low incidence gives a raking highlight on each lip.
   vec3 gd=axis*(S-.319)-forward*r;
   gd.y=dh+.431;
   float ds2=dot(gd,gd);
   float cut=smoothstep(-.06,.19,gd.y)*gate*(1.-smoothstep(.5,1.,abs(da)));
   float ledge=max(0.,dot(n,normalize(gd)));
   sum+=diffuse*vec3(1.,.521,.21)*cut*(ledge+.18)*.149/(.126+ds2*1.33);
   #ifndef LITE
   if(rough<.64)sum+=illuminate(gd,vec3(.16,.097,.055)*cut,n,v,vec3(0.),max(.33,rough),F);
   #endif
 }
 // The numbered bay sits on main landings and only at the service exits.
 float deck=floor(arc+.5);
 if (mod(index,2.)==0. || mod(deck,3.)==0. || originLevel-deck<=1. || originLevel-deck>=floorTotal){
   float gap=(deck-arc)*sector*hand;
   vec3 front=forward*cos(gap)+side*sin(gap);
   vec3 across=vec3(front.z,0.,-front.x);
   vec3 d=front*(I+.82)-forward*r;
   float z=deck*H-p.y;
   float rail=dot(front,forward)*r;
   float gate=(1.-smoothstep(.3,.87,abs(gap)))*smoothstep(I-.44,I+.19,rail);
   vec3 src=d+vec3(0.,3.05+z,0.);
   float pool=gate*smoothstep(.0,.49,src.y);
   sum+=vellum*diffuse*pool*(.14+max(0.,dot(n,normalize(src))))*1.64/(.53+dot(src,src));
   d.y=z+2.23;
   d.y-=clamp(d.y,-.65,.65);
   for(int j=-1;j<=1;j+=2){
     vec3 l=d+across*float(j)*.86;
     sum+=vellum*diffuse*gate*(.08+max(0.,dot(n,normalize(l))))*.33/(.78+dot(l,l));
   }
 }
 // Contact at the outer curb and inner string, and occlusion from the
 // wall-mounted grip. Keep the grip itself out of its own shadow.
 float edge=min(r-I-.104,S-.177-r);
 float ao=1.-.52*exp(-abs(edge)*8.)*exp(-abs(height-.08)*4.);
 if(id==27.)ao*=1.-onRise*.46*exp(-abs(height-1.)*12.);
 if(id==24.)ao*=.76+.24*smoothstep(0.,.24,edge);
 float shield=(1.-smoothstep(3.,4.43,height))*smoothstep(-.38,-.045,height);
 shield*=1.-smoothstep(.635,.749,abs(arc-p.y/H+.36));
 return sum*inside*ao*shield;
}
