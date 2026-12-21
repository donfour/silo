// Finite spill from opal collars, wall sconces and the return above a flight.
// Distances are measured on the recipient surfaces, not in screen space.
{
 float a=atan(world.y,world.x);
 float R=gallery?length(world.xy):length(local.xy);
 float h=mod(world.z+.5*H,H)-.5*H;
 vec3 nn=normalize(N);
 float upright=1.-abs(nn.z);
 if(gallery && m<13){
   if(R>16.56 && R<17.71){
      float t=mod(a+PI/18.,PI/9.)-PI/18.;
      float edge=abs(t*R-.87);
      float glow=exp(-sq(edge*2.57)-sq((mod(world.z,H)-2.42)*.97));
      c+=vec3(.37,.263,.161)*glow*(.35+.65*ao);
   }
   float housing=abs(h)-(R<15.32?.327:.383);
   if(abs(R-14.46)<.72||(R>15.15&&R<16.72)){
      vec2 key=bayId(world,36.,.5);
      float outputLevel=circuitOutput(key);
      float strength=(.48+.73*serial(key+7.631))*outputLevel;
      c*=1.+(outputLevel-1.)*.84*exp(-max(.0,housing)*3.);
      float face=dot(nn.xy,world.xy/R);
      float spill=exp(-max(0.,housing)*4.65);
      vec3 tint=mix(vec3(.091,.092,.084),vec3(.182,.126,.082),deep);
      c+=tint*strength*spill*(.43+.38*upright)*(.88-.49*face);
      c+=vec3(.010,.018,.024)*(1.-deep)*(.61-.38*face);
      c+=vec3(.046,.036,.029)*deep*(.56+.41*dot(nn.xy,vec2(.66,.74)))*(.87-.52*abs(face));
      vec2 pour=vec2(a*R,world.z);
      float runs=texture(largeMaps,vec3(pour*vec2(.81,.132),2.)).r;
      float form=texture(largeMaps,vec3(pour*.35,0.)).r;
      float seep=patinaAt(vec2(a*R*9.8,world.z*.65));
      float split=smoothstep(.022,.12,abs(sin(a*92.+key.x*.221)));
      float stain=smoothstep(.39,.76,.65*seep+.35*runs);
      c*=.34+.54*runs+.38*form+.29*seep;
      c*=.66+.18*split+.17*stain;
      c+=vec3(.007,.016,.019)*stain*(1.-deep);
      if(R>15.15 || abs(mod(a+PI*.5,PI)-PI*.5+.63879)<.07)c*=mix(vec3(.32,.39,.47),vec3(.76,.79,.83),deep)*(1.-.24*smoothstep(.61,.87,seep));
      c*=.81+.31*patinaAt(vec2(a*164.,world.z*2.06));
   }
   if(R>16.81){
     // Compressed light leaking around a return and bounced from the apron.
     float t=mod(a+PI/18.,PI/9.)-PI/18.;
     float aperture=exp(-sq(t*R*.75));
     float z=mod(world.z,H);
     float lamp=serial(bayId(world,18.,.021)+.93);
     // Spill from the under-deck fluorescent strips onto passage floors,
     // with directional occlusion in the gap behind the projecting pier.
     float strip=exp(-sq((abs(t)-.086)*16.)-sq((R-18.72)*.77));
     float strength=.17+.83*lamp;
     c+=mix(vec3(.122,.181,.217),vec3(.218,.183,.156),lamp)*
        strip*strength*(.24+.76*ao)*(.42+.58*max(0.,nn.z))*exp(-.39*z);
     c+=vec3(.034,.055,.067)*upright*strength*exp(-sq((R-20.16)/.75));
     float door=aperture*exp(-sq((z-2.64)/2.11))*smoothstep(17.6,20.4,R);
     c+=mix(vec3(.066,.11,.148),vec3(.23,.153,.089),lamp)*(.11+lamp)*door*(.34+.63*ao);
     c*=mix(1.,.32,deep*(1.-smoothstep(12.,60.,d))*(.62+.37*upright));
   }
 }
 if(!gallery && m<13){
    float f=clamp((az-A)/W,0.,1.);
    float ht=local.z-H*f;
    float side=abs(local.y);
    float hot=serial(vec2(floor((az+.349066)/.698132),floor(rot.z/H)+rot.x*6.32));
    float face=max(0.,dot(nn.xy,world.xy/R));
    if(R<8.09 && R>4.11 && az>-.35 && az<B+.003){
       // Soft longitudinal troughs between wall fixtures. The nearest
       // segment of the opal tube lights both horizontal and vertical faces.
       float t=.6981317*clamp(round(az/.6981317),0.,2.);
       float arc=(az-t)*R;
       float level=local.z-H*clamp((t-A)/W,0.,1.);
       float dz=clamp(level,1.88,3.06)-level;
       vec3 L=vec3(4.39*vec2(cos(t),sin(t))-local.xy,dz);
       L.xy=mat2(rot.x,rot.y,-rot.y,rot.x)*L.xy;
       float ndl=max(0.,dot(nn,normalize(L)));
       float foot=exp(-sq((R-5.16)/1.79));
       float cone=exp(-sq(arc/(.94+.62*foot)));
       float dirt=patinaAt(vec2(world.z*7.,a*17.));
       float power=(.49+1.53*hot)*(.71+.49*dirt);
       if(R>4.21 && ht<.24 && ht>-.05 && m==4){
          // Distinct pools below the inner wall lights and the four low
          // step markers. The outer tread has no direct sight of the tube.
          float nearestStep=mod(f*28.,7.)-3.5;
          float marker=exp(-sq(nearestStep/1.49)-sq((R-7.59)/.77));
          c*=.27+.18*cone+.15*foot;
          c+=vec3(.101,.066,.044)*marker*(.26+.74*max(nn.z,0.));
       }
       if(m<=5 && ht>-.061 && ht<1.46 && R>4.24){
         c*=.47+.24*foot;
         if(m==4) {
           float j=clamp(round(local.z*28./H-.10),1.,28.);
           float u=(az-A)*28./W-j+1.;
           float mouth=1.-smoothstep(.66,.965,u);
           float lip=exp(-sq((local.z-j*H/28.+.06)*31.));
           float concrete=texture(largeMaps,vec3(fract(world.xy*vec2(.43,.39)),0.)).r;
           float vintage=serial(vec2(j*.771,rot.z+rot.x));
           float grain=patinaAt(vec2(3.1*R,vintage*33.+u*.31));
           float polish=exp(-sq((R-5.4+.17*(grain-.55))/.53));
           surface.z=clamp(surface.z+.18*(vintage-.5)+.2*polish-.14*grain,.15,.92);
           c*=.55+.24*mouth+.58*(concrete-.47)+.27*grain+.12*(vintage-.41);
           c*=1.-.48*lip*upright;
           c+=vec3(.013,.019,.022)*max(0.,nn.z)*mouth;
         }
         c+=vec3(.357,.304,.229)*power*cone*(.08+.92*ndl)*(.2+.8*ao)*min(.67,3.63/(1.7+dot(L,L)));
         float lane=exp(-sq((R-6.31)/1.45));
         if(m==4)c+=vec3(.013,.023,.031)*lane*(.23+.77*max(nn.z,0.));
       }
       if(m==2 || (m<=6 && R<4.2)){
         float l=exp(-sq(arc/.76)-sq(dz/.9));
         float halo=exp(-sq(arc/.364)-sq(dz/.49));
         c+=vec3(.151,.119,.078)*l*power*(.14+.86*face);
         c+=vec3(.316,.241,.162)*halo*(.47+.47*power)*ao;
       }
       if(ht<.02&&ht>-.85){
         float falloff=exp(-sq((ht+.43)*4.7));
         float wash=.17+.78*pow(.5+.5*cos(5.*a-1.6*world.z),2.);
         float pores=texture(largeMaps,vec3(world.xy*.44,2.)).g;
         float joint=exp(-sq(sin(f*7.*PI)*17.))*step(.001,f)*step(f,.999);
         c*=(.48+.49*wash)*(.62+.86*pores)*(1.-.43*joint);
         c+=vec3(.036,.028,.022)*upright*exp(-sq((ht+.31)*8.))*wash;
         c+=vec3(.023,.018,.012)*falloff*wash*smoothstep(7.3,7.98,R)*(.43+.57*deep);
       }
    }
    if(az>A && az<B && R>4.17 && R<7.82 && ht>-.05 && ht<.236){
       // Reflected sky from the gallery reaches both the nosing and riser.
       float band=smoothstep(.04,.26,abs(nn.z));
       float traffic=patinaAt(vec2(local.z*.52,R*2.1));
       c*=mix(vec3(.38,.54,.67),vec3(.21,.35,.43),band)*(.68+.55*traffic);
       c+=vec3(.011,.027,.034)*(.62+.51*traffic)*(.57+.43*band);
       float wash=exp(-sq((az-.698)*2.42)-sq((R-4.68)/2.24));
       c+=vec3(.043,.046,.037)*wash*(.39+.61*band)*ao;
       float travel=exp(-sq((R-5.65)/.54));
       c*=.57+.12*travel+.07*band;
       c+=vec3(.009,.016,.022)*(.61+traffic);
       float localLight=exp(-sq((az-.6981317*round(az/.6981317))*R/1.02)-sq((R-4.51)/1.43));
       c+=vec3(.051,.044,.032)*localLight*(.61+.39*band)*(.49+1.53*hot);
       c+=vec3(.005,.009,.012)*travel;
       if(m==4 && nn.z>.45) {
          // The castings project about 34 mm over the riser. Shade the
          // grit strip and contact at the foot of the following tread
          // after adding indirect light so it does not bury the profile.
          float id=clamp(round((local.z-.016)*28./H),1.,28.);
          float run=(f*28.-id+1.)*R*W/28.;
          float front=run+.034;
          float back=R*W/28.-front;
          float footprint=max(.001,fwidth(az)*R);
          float grit=texture(largeMaps,vec3(world.xy*.76,2.)).g;
          float dust=patinaAt(vec2(R*12.7,run*27.+id));
          float treadAge=serial(vec2(id*.353,rot.z+rot.y));
          float recess=(1.-smoothstep(.008,.030+footprint,abs(front-.058)));
          float wear=exp(-sq((front-.017)/(.013+footprint)));
          float grime=exp(-max(0.,back)*31.);
          c*=clamp(.54+.51*grit+.27*dust+.25*treadAge,.62,1.29);
          c*=1.-.51*grime;
          c*=1.-.36*recess*(.011/(.011+footprint));
          c+=vec3(.028,.027,.022)*wear*(.42+.67*traffic)*(.018/(.018+footprint));
       }
    }
    if(R<7.68 && R>4.37 && az<A && abs(local.z)<.04 && m==4) {
        float contact=exp(-sq((R-4.31)/.54));
        c*=vec3(.53,.67,.74)*(1.-.46*contact);
    }
    if(R>7.63 && R<8.12 && m<=7 && ht<.02){
       c*=.36+.32*patinaAt(vec2(world.z*1.7,a*42.));
    }
    if(R>7.42 && R<8.1 && ht<.18 && ht>-.71){
        // Low reflected light from the gallery on the cast stringer.
        float pores=texture(largeMaps,vec3(vec2(a*R*.32,world.z*.65),2.)).b;
        float spill=.42+.58*pow(.5+.5*cos(a*6.+.76),3.);
        c+=vec3(.073,.061,.049)*deep*spill*(.38+pores)*(.35+.65*upright);
    }
    if(R>7.76 && m<=4){
       // Occlusion under the upper return, adjacent to the drum.
       if(az<A && local.z<.24 && local.z>-.08)c*=.68+.32*smoothstep(6.8,8.,R);
       float raking=patinaAt(vec2((world.x*.68+world.y*1.32)*4.,world.z*.59));
       float chip=texture(largeMaps,vec3(tc*vec2(.41,.55),2.)).r;
       float fault=smoothstep(.52,.84,raking*.56+chip*.56);
       c*=.85+.45*chip-.33*fault;
       c*=1.-.32*upright*exp(-sq((ht-.89)/.173));
    }
    if(local.x>8.1 && side<1.83){
       if(local.z<-.47){
          float end=max(0.,abs(abs(local.x-12.73)-2.29)-1.51);
          float rim=length(vec2(end,max(0.,side-.66)));
          float well=1.-smoothstep(.42,.63,rim);
          c*=1.-.49*well;
          float g=texture(largeMaps,vec3(local.xy*.41+vec2(rot.z*.13),2.)).r;
          float joint=abs(mod(local.x-.02,1.884)-.942);
          c+=vec3(.051,.039,.027)*(.24+g)*(.43+.57*well)*smoothstep(0.,.022,joint);
          c+=vec3(.101,.077,.051)*exp(-sq((rim-.619)*16.))*(.32+.64*abs(nn.y));
       }
       if(local.z>-.47) c*=.61+.16*patinaAt(vec2(local.x*4.3,local.z*1.57));
       else c+=vec3(.049,.034,.024)*exp(-sq((side-1.13)*11.))*(.76+.21*sin(local.x*2.6));
       float pool=exp(-sq((local.x-14.23)/1.41));
       float lambert=clamp(nn.z*.66+side*.33,.0,1.);
       float spot=exp(-sq((local.x-8.02)/1.82));
       if(local.z>-.442){
          c*=mix(vec3(.54,.74,.82),vec3(1.),pool*.55+spot*.44);
          c+=vec3(.075,.092,.094)*pool*lambert*(.31+.61*ao)*(.28+.61*side);
       }else{
          c*=mix(.42,.97,pool*.36+spot*.42+.12*side);
          c+=vec3(.052,.039,.029)*exp(-sq((side-1.46)*6.))*(.23+.77*pool);
       }
    }
 }
 // Distribution of dirty air within each service run. Backscatter at the
 // centre of the well is cooler than near the mechanical levels.
 if(deep>0. && !gallery && m<12 && R>7.71 && R<8.09){
    float lip=local.z-H*clamp((az-A)/W,0.,1.);
    float light=exp(-sq((lip+.408)*11.4));
    float rough=.27+.66*patinaAt(vec2(47.*a,world.z*2.1));
    float shaft=pow(.5+.5*cos(a*6.+.12*world.z),3.);
    c+=vec3(.115,.103,.089)*light*rough*deep*(.53+.91*shaft);
    c*=.81+.23*rough;
 }
 float particulate=patinaAt(vec2(dot(world.xy,vec2(.112,.083)),world.z*.263));
 vec3 scattering=mix(vec3(.085,.14,.161),vec3(.061,.051,.039),deep);
 scattering+=vec3(.009,.021,.032)*deep*smoothstep(16.5,19.8,R)*(.28+particulate);
 if(gallery && R>17.22 && m<13){
    float st=abs(mod(a+PI/18.,PI/9.)-PI/18.);
    float level=serial(vec2(floor(world.z/H+.2),floor((a+PI/18.)*9./PI)));
    float cold=pow(max(0.,cos(a*3.+.31)),8.)*smoothstep(7.,21.,d);
    vec3 white=mix(vec3(.018,.031,.039),vec3(.045,.072,.094),cold);
    c+=deep*white*(.09+.72*level)*exp(-sq((st-.087)*19.));
    c*=mix(.76,1.09,level);
 }
 if(gallery && R>16.94 && m>=19){
    // Transmission through dirty wired lights, with rubbed borders and
    // a dim reflected view of the fluorescent strip in the reveal.
    float cosine=abs(dot(nn,view));
    vec2 address=bayId(world,72.,.04);
    float window=serial(address+vec2(13.43,floor(world.z*.8)*.22));
    float tube=serial(address+vec2(10.77,7.38));
    float night=serial(address-.77);
    c*=mix(vec3(.54,.86,1.24),vec3(1.11,.938,.767),smoothstep(.11,.52,tube));
    c*=.31+.79*smoothstep(.19,.97,night);
    c=mix(c,vec3(dot(c,vec3(.21,.68,.11))),.14);
    float residue=texture(largeMaps,vec3(tc*.33+window,2.)).g;
    float streak=patinaAt(vec2(tc.x*22.+window,world.z*1.31));
    float reflection=pow(1.-cosine,4.);
    c*=.48+.42*residue+.18*streak+.36*window;
    c+=vec3(.056,.076,.081)*reflection*(.28+.72*residue);
    surface.z=mix(.62,.86,residue);
 }
 if(!gallery && m==6){
    float polish=patinaAt(vec2(dot(world.xy,vec2(.91,1.36)),world.z*.84));
    polish=smoothstep(.20,.80,polish);
    surface.z*=.84+.16*polish;
    surface.w*=.27+.36*polish;
    c*=.38+.68*polish;
 }
 float air=1.-exp(-max(.0,d-7.5)*(.0019+.0026*particulate));
 if(m>=14&&m<=18)air*=.21;
 c=mix(c,scattering,air);
}
