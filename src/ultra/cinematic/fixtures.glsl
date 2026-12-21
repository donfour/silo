// See circuitOutput in modules.js. Keep IDs fixed under camera motion.
float circuitOutput(vec2 id){
 float q=mod(id.x*31.+(id.y+101.)*59.,127.);
 float load=mod(q*q+q*17.+11.,113.)/113.;
 return load<.083?.145:.46+1.02*load;
}
// Glass in cast-iron carriers. Aged elastomer darkens the perimeter;
// leaching at a failed seal follows gravity rather than the camera.
vec3 opalLamp(vec3 p, vec3 N, vec3 V, float depth, float low) {
 float theta=atan(p.y,p.x);
 float angle=mod(theta+PI*.5,PI)-PI*.5;
 bool west=abs(angle+.63879)<.073;
 bool small=west||length(p.xy)>15.32;
 float a=round(theta*5.729578)*.1745329252;
 if(small) a=round(theta/PI)*PI+(mod(theta,PI)<PI/6.?.39444441:.65275314);
 if(west)a=round(theta/PI)*PI-.63879;
 vec2 delta=p.xy-(west?14.89:small?16.11:14.46)*vec2(cos(a),sin(a));
 vec2 circuit=vec2(mod(round(a*5.729578),36.),round(p.z/H));
 float h=(p.z-H*circuit.y-(west?.12:0.))/(small?1.:.825);
 float service=serial(circuit+7.631);
 float phi=(atan(delta.y,delta.x)+(west?.63879:0.))*1.5915494+5.;
 vec2 key=circuit*vec2(31.,13.)+vec2(floor(phi),17.33);
 float age=serial(key);
 float gasket=abs(fract(phi)-.5);
 float edge=.5-gasket;
 vec2 at=vec2(fract(phi),h)+fract(key*vec2(.3217,.1331));
 vec3 mineral=texture(largeMaps,vec3(at*vec2(.36,.255),2.)).rgb;
 float spots=patinaAt(at*56.);
 float seep=patinaAt(at*vec2(62.,4.));
 float flow=patinaAt(at*vec2(16.,2.4));
 float dirt=clamp(.47*spots+.26*seep+.37*flow+.61*(.49-mineral.g),0.,1.);
 float fringe=.273-abs(h);
 float seal=min(fringe*2.,edge);
 float failed=smoothstep(.59,.91,age)*smoothstep(.42,.85,dirt)*
       exp(-5.*abs(fract(phi)-serial(key+14.19)))*smoothstep(-.275,.23,h+.33*seep);
 float oxide=clamp((1.-smoothstep(.004,.062+.15*age,seal+.076*(.5-dirt)))*(.21+.5*dirt)+1.1*failed,0.,1.);
 if(west)oxide+=.56*smoothstep(.35,.72,flow*.58+seep*.28+spots*.24)*
   (1.-smoothstep(.02,.22,edge))*(.19+.84*age);
 oxide=clamp(oxide,0.,1.);
 float scatter=.72+.25*abs(dot(N,V));
 vec3 milk=mix(vec3(.85,.91,1.),vec3(1.,.739,.481),.17+.7*age);
 float uneven=.89+.14*sin(phi*6.283+.76)+.093*(seep-.5);
 float energy=mix(1.08,1.73,service)*(.79+.43*serial(key+4.1))*circuitOutput(circuit);
 if(service<.06)energy*=.78;
 if(west){
    energy*=.67;
    float leak=exp(-sq((fract(phi)-.102)*13.))*(.37+.68*seep);
    oxide+=.76*leak*smoothstep(-.25,.15,h+.12*flow);
 }
 // A narrow bright bore under the pane, softened by the opal glass.
 energy*=(.78+.39*exp(-10.*(fract(phi)-.54)*(fract(phi)-.54)))*(.86+.16*edge);
 energy*=.94+.71*(age-.5);
 energy*=1.+.29*low*exp(-sq((abs(h)-.18)*9.));
 oxide=clamp(oxide+.74*(1.-smoothstep(.0,.14,seal))*smoothstep(.37,.64,seep)*(.41+.68*age),0.,1.);
 energy*=.73+.52*smoothstep(.12,.77,age);
 vec3 illuminated=milk*scatter*uneven*energy*(1.18-.36*dirt)*mix(vec3(1.),vec3(.27,.182,.103),oxide);
 return illuminated*mix(1.,1.45,low)*(1.+2.16*smoothstep(13.,78.,depth));
}
