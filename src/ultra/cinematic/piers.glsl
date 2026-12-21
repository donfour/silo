// Scale the cast drums, their hardware and opal rings about their axes.
// Keep the gallery returns and the walkable surface stationary.
if(castPier && abs(length(rawP.xy)-14.46)<.87){
 float t=round(atan(rawP.y,rawP.x)*5.72957795);
 float a=t*.174532925;
 vec2 C=14.46*vec2(cos(a),sin(a));
 if(distance(rawP.xy,C)<.87){
   rawP.xy=C+(rawP.xy-C)*.658;
   float h=rawP.z-4.94*round(rawP.z/4.94);
   // Shallower lamp housings at the floor joint.
   rawP.z-=h*.175*(1.-smoothstep(.46,.91,abs(h)));
 }
}
// Recess the service tray inside the slab section.
if(!gallery && rawP.x>7.57 && abs(rawP.y)<1.8 && rawP.z<-.474)
 rawP.z=-.474+(rawP.z+.474)*.568;
// Lift the top rail on its welded shoes, maintaining both tubes around the
// curve. Ignore the independent lamp hardware and the drum's handrail.
float radius=length(rawP.xy);
if((p.w==6.||p.w==7.||p.w==10.) &&
   (gallery ? radius>17.32&&radius<17.85 : radius>7.72)){
 float slope=gallery?0.:4.94*clamp((atan(rawP.y,rawP.x)-.34246818)/1.40945874,0.,1.);
 float height=rawP.z-slope;
 if(height>.992 && height<1.39) rawP.z+=.113*smoothstep(.994,1.168,height);
}
// Stepped mould at the abutments. Only pinch the walking lane. Preserve
// the wall thickness, the landing arc, and the curved return at either end.
if(!gallery && rawP.x>7.44 && abs(rawP.y)<2.64){
 float lateral=abs(rawP.y);
 float inset=.349*min(1.,lateral/1.342)*(1.-smoothstep(1.79,2.64,lateral));
 rawP.y-=sign(rawP.y)*inset*smoothstep(7.44,7.76,rawP.x);
}
