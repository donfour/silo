// Finite spill from opal collars, wall sconces and the return above a flight.
// Distances are measured on the recipient surfaces, not in screen space.
{
 float a=atan(world.y,world.x);
 float R=length(world.xy);
 float h=mod(world.z+.5*H,H)-.5*H;
 vec3 nn=normalize(N);
 float upright=1.-abs(nn.z);
 if(gallery && m<13){
   if(R>16.56 && R<17.71){
      float t=mod(a+PI/18.,PI/9.)-PI/18.;
      float edge=abs(t*R-.87);
      float glow=exp(-sq(edge*1.88)-sq((mod(world.z,H)-2.42)*.97));
      c+=vec3(.21,.163,.113)*glow*(.35+.65*ao);
   }
   float housing=abs(h)-(R<15.32?.327:.383);
   if(abs(R-14.46)<.72||(R>15.15&&R<16.72)){
      vec2 key=bayId(world,36.,.5);
      float outputLevel=circuitOutput(key);
      float strength=(.48+.73*serial(key+7.631))*outputLevel;
      c*=1.+(outputLevel-1.)*.84*exp(-max(.0,housing)*3.);
      float face=dot(nn.xy,world.xy/R);
      float spill=exp(-max(0.,housing)*3.69);
      vec3 tint=mix(vec3(.091,.092,.084),vec3(.182,.126,.082),deep);
      c+=tint*strength*spill*(.43+.38*upright)*(.88-.49*face);
      c+=vec3(.011,.024,.031)*(1.-deep)*(.61-.38*face);
      c+=vec3(.046,.036,.029)*deep*(.56+.41*dot(nn.xy,vec2(.66,.74)))*(.87-.52*abs(face));
      vec2 pour=vec2(a*R,world.z);
      float runs=texture(largeMaps,vec3(pour*vec2(.81,.132),2.)).r;
      float form=texture(largeMaps,vec3(pour*.35,0.)).r;
      float seep=patinaAt(vec2(a*R*9.8,world.z*.65));
      c*=.43+.53*runs+.35*form+.20*seep;
      if(R>15.15)c*=mix(vec3(.32,.39,.47),vec3(.76,.79,.83),deep)*(1.-.24*smoothstep(.61,.87,seep));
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
          c*=.47+.28*cone+.15*foot;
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
         c+=vec3(.17,.129,.088)*l*power*(.14+.86*face);
       }
       if(ht<.02&&ht>-.85){
         float falloff=exp(-sq((ht+.43)*4.7));
         float wash=.17+.78*pow(.5+.5*cos(5.*a-1.6*world.z),2.);
         float pores=texture(largeMaps,vec3(world.xy*.44,2.)).g;
         float joint=exp(-sq(sin(f*7.*PI)*17.))*step(.001,f)*step(f,.999);
         c*=(.48+.49*wash)*(.62+.86*pores)*(1.-.43*joint);
         c+=vec3(.036,.028,.022)*upright*exp(-sq((ht+.31)*8.))*wash;
         c+=vec3(.095,.065,.041)*falloff*wash*smoothstep(7.3,7.98,R)*(.43+.57*deep);
       }
    }
    if(R>7.76 && m<=4){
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
          c+=vec3(.030,.024,.017)*(.24+g)*(.43+.57*well)*smoothstep(0.,.022,joint);
          c+=vec3(.059,.043,.029)*exp(-sq((rim-.619)*16.))*(.32+.64*abs(nn.y));
       }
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
    c*=.51+.83*smoothstep(.12,.86,night);
    float residue=texture(largeMaps,vec3(tc*.33+window,2.)).g;
    float streak=patinaAt(vec2(tc.x*22.+window,world.z*1.31));
    float reflection=pow(1.-cosine,4.);
    c*=.48+.42*residue+.18*streak+.36*window;
    c+=vec3(.056,.076,.081)*reflection*(.28+.72*residue);
    surface.z=mix(.62,.86,residue);
 }
 if(!gallery && m==6){
    float polish=patinaAt(vec2(dot(world.xy,vec2(.91,1.36)),world.z*.84));
    surface.z*=.84+.16*polish;
    surface.w*=.67+.31*polish;
 }
 float air=1.-exp(-max(.0,d-7.5)*(.0025+.0038*particulate));
 if(m>=14&&m<=18)air*=.21;
 c=mix(c,scattering,air);
}
