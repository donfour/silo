// Optical depth and lamp falloff are shared by all detail levels.
uniform float originLevel, floorTotal, hand;
float depthZone(float y) {
  return smoothstep(.48,.71,(originLevel-y/H)/floorTotal);
}
vec3 veil(vec3 c, vec3 pos, float id){
 float s=length(cameraPosition-pos);
 float h=pos.y-cameraPosition.y;
 float deep=depthZone(mix(cameraPosition.y,pos.y,1.-smoothstep(6.*H,13.*H,abs(h))));
 float r=length(pos.xz);
 float core=smoothstep(I+.5,S,r)*(1.-smoothstep(R-.45,R+2.5,r));

 float facing=clamp(dot(pos.xz,vec2(.44,-.815))/max(r,.1),-1.,1.);
 vec3 air=mix(vec3(.018,.037,.051),vec3(.0125,.0109,.0092),deep);
 float light=1.+.26*sin(pos.x*.41+pos.z*.2+pos.y*.062);
 float extinction=s*(.018+.005*light-.011*deep);
 float edge=1.-smoothstep(0.,3.,abs(r-R));
 float sun=1.-smoothstep(-.9,.2,dot(normalize(pos.xz),vec2(-.52,.85)));
 // Soft reflected pools under the outside galleries.
 air*=.85+edge*sun*.51+(.22*light-.25)*core;
 // Separate the dim inter-deck volume from the denser dusty outer annulus.
 float skirt=exp(-pow(abs(r-(R-.93))*mix(.637,.82,deep),2.));
 float reflected=skirt*(.42+.58*max(0.,facing))*(.65+.35*cos(pos.y*.76+pos.z*.38));
 float luminous=step(19.5,id)*(1.-step(20.5,id));
 float window=(1.-smoothstep(.0,1.,abs(id-10.)));
 float house=smoothstep(B-.75,B+.7,r);
 vec3 tint=mix(vec3(.81,.82,.91),vec3(.865,.869,.86),deep);
 c*=mix(tint,vec3(1.),max(house,window));
 if(luminous>.5){
    // Fresnel transmission through cast opal diffusers.
    float lit=mix(.762,1.078,deep);
    if (r>R-1.51) c*=mix(.77,1.12,deep);
    else if(r>R-4.72)c*=lit*(.74+.25*abs(sin(pos.x*3.14+pos.z*.82)));
    else c*=2.03;
    c*=1.04+.115*sin(pos.x*3.+pos.z+pos.y*.88);
 }else if(r<S+.34){
    c*=mix(.91,.75,deep);
 }
 if (id==29.) {
    // Baffles at the outer gallery attenuate long views of the strips.
    float route=length(pos.xz-cameraPosition.xz);
    float shield=smoothstep(12.,52.,abs(h))*(1.-.26*smoothstep(7.,22.,route));
    c*=mix(1.17,1.045-.79*shield,deep);
 }
 // Scattered blue-green fill in the higher inhabited decks. Shield the
 // adjacent rooms so their practicals remain the dominant source.
 float fill=(1.-deep)*(1.-house);
 vec3 outColor=mix(c,air,1.-exp(-extinction));
 outColor+=fill*vec3(.0024,.0037,.0042)*(.53+.47*light);
 outColor*=1.-.123*fill*smoothstep(.017,.057,outColor.g)*(1.-smoothstep(.106,.29,outColor.g));
 outColor+=reflected*(1.-exp(-.061*s))*mix(vec3(.016,.019,.02),vec3(.044,.05,.059),deep);
 outColor+=mix(vec3(.0015,.0028,.0035),vec3(.0015,.0011,.001),deep);

 vec3 black=mix(vec3(.025,.042,.048),vec3(.013,.011,.009),deep);
 return mix(outColor,black,smoothstep(limit*.54,limit,abs(h)));
}
// A cool residential light well fades into warmer, darker service galleries.
vec3 wellLight(vec3 base, vec3 N, vec3 p, float r,float id) {
 float deep=depthZone(p.y);
 float up=max(0.,N.y);
 float openFace=dot(N.xz,p.xz)/max(r,.01);
 float floorWeight=clamp(.65+.3*openFace+.44*up+.42*N.y,.09,1.5);
 float phase=atan(p.x,p.z);
 float day=.718+.327*cos(phase*3.+p.y*.064);
 day*=.94+.211*cos(phase*5.-p.y*.171)+.085*sin(phase*9.+p.y*.51);
 vec3 incident=mix(vec3(.105,.241,.317),vec3(.091,.073,.059),deep);
 float cove=exp(-abs(r-R+.94)*1.15);
 float bayEnergy=.5+.5*cos(phase*5.+p.y*.076);
 float indirect=.22+.93*bayEnergy*bayEnergy;
 vec3 spill=mix(vec3(.023,.046,.063),vec3(.061,.066,.073),deep);
 vec3 irradiance=incident*(.281+day*floorWeight)+spill*indirect*cove;
 // Light reflected up from the worn return at each strip in the service
 // well. The azimuthal ripple follows the actual pitch of the luminaires.
 if(deep>0. && r>R-1.36 && r<R+.49 && (id==1. || id==28.)){
   float lip=exp(-abs(r-R+1.062)*5.);
   float strip=.74+.26*cos(phase*6.2831853/(.5*bay)+3.14159);
   float grazing=1.-smoothstep(.015,.44,abs(mod(p.y+H*.5+.551,H)-H*.5));
   irradiance+=deep*lip*grazing*strip*(.68+.6*indirect)*vec3(.18,.153,.132);
 }
 return base*irradiance;
}
