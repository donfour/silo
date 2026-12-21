// Fixed asset identities in cylindrical coordinates. Adjacent bays share a
// maintenance cycle, while each circuit, pour or fitting has its own history.
float serial(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
vec2 bayId(vec3 p,float bays,float h){
  return vec2(mod(floor(atan(p.y,p.x)*bays/6.2831853+.5),bays),floor(p.z/4.94+h));
}
float patinaAt(vec2 p){
  vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
  return mix(mix(serial(i),serial(i+vec2(1,0)),t.x),mix(serial(i+vec2(0,1)),serial(i+1.),t.x),t.y);
}
// Follow the upright seam of each laminated opal section. A gasket traps
// ferric runoff near the rim. The whole ring shares an electrical circuit.
vec3 diffuser(vec3 p,vec3 n,vec3 v,float patina){
  vec2 circuit=bayId(p,36.,.5);
  float age=serial(circuit+1.4);
  float h=mod(p.z+2.47,4.94)-2.47;
  // Use position about the spindle for continuous dirt over the joints.
  // The main and secondary lamps are built on different radii.
  float angle=circuit.x*.174532925;
  float R=14.46;
  if(abs(length(p.xy)-14.39)<.62 && (circuit.x==2.||circuit.x==4.||circuit.x==20.||circuit.x==22.)){
    angle+=circuit.x==2.||circuit.x==20.?.045379:-.045379;
    R=14.39;
  }
  vec2 delta=p.xy-R*vec2(cos(angle),sin(angle));
  float phi=atan(delta.y,delta.x)*1.59155+5.;
  float pane=serial(vec2(floor(phi),age*94.));
  float u=fract(phi);
  float flow=patinaAt(vec2(phi*28.+age*71.,h*2.71));
  float spot=patinaAt(vec2(phi*76.+age*11.,h*35.));
  float seal=min(u,1.-u);
  float line=1.-smoothstep(.011,.19,seal+.035*(spot-.5));
  float ridge=smoothstep(.135,.267,abs(h)+.089*(flow-.47));
  // Only a few cracked seals carry a full-length run. Most glazing
  // collects corrosion at the rim, with a clear centre.
  float seep=serial(vec2(circuit.x+8.7,floor(phi)+11.31*circuit.y));
  float dry=.33*flow+.27*spot+.40*patina;
  float streaks=smoothstep(.53,.79,dry+.07*age)*smoothstep(.81,.98,seep)*
      smoothstep(.18-.53*seep,.23,h+.074*spot);
  float oxide=(.18+.86*age)*(.64*ridge*ridge+.37*line)*(.25+1.21*dry)+streaks*.46;
  vec3 milk=mix(vec3(.8,.84,.91),vec3(1.,.715,.45),age);
  float lamp=.75+1.21*serial(circuit+7.631);
  float frost=.75+.31*patina+.1*spot;
  float cover=1.-.34*ridge-.15*line;
  float transmission=mix(.48,1.03,smoothstep(.025,.95,pane));
  return milk*mix(vec3(1.),vec3(.32,.131,.043),min(1.,oxide))*lamp*
         (.72+.57*abs(dot(n,v)))*frost*cover*transmission;
}

// Each course of the core straddles two landings. Lighting in world space
// keeps a single fixture continuous across the horizontal construction joint.
float coreBounce(vec3 p){
  float level=(p.z-2.48)/4.94;
  float a=atan(p.y,p.x);
  float light=0.;
  for(int j=0;j<3;j++){
    float angle=float(j)*.6981317;
    float rise=max(0.,(angle-.342468)/1.409459);
    float k=round(level-rise);
    float arc=mod(a-k*2.094395-angle+1.570796,3.141593)-1.570796;
    vec2 delta=vec2(arc*4.12,(level-k-rise)*3.61);
    light+=exp(-1.16*dot(delta,delta));
  }
  return light;
}
