// Scale the cast drums, their hardware and opal rings about their axes.
// Keep the gallery returns and the walkable surface stationary.
if(castPier && abs(length(rawP.xy)-14.46)<.87){
 float t=round(atan(rawP.y,rawP.x)*5.72957795);
 float a=t*.174532925;
 vec2 C=14.46*vec2(cos(a),sin(a));
 if(distance(rawP.xy,C)<.87){
   rawP.xy=C+(rawP.xy-C)*.608;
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
 // Interpolate around the return by arc angle to avoid a corner
 // in the soffit where a straight bridge runs into a circular casting.
 float ease=1.-smoothstep(1.79,2.64,lateral);
 if(rawP.x<8.864 && lateral>1.78){
    float angle=atan(3.16-lateral,8.864-rawP.x);
    ease=smoothstep(.34246818,1.57079633,angle);
 }
 float inset=section_inset*min(1.,lateral/1.342)*ease;
 rawP.y-=sign(rawP.y)*inset*smoothstep(7.44,7.76,rawP.x);
}

// The passing bays open early on the ascent. Both ends are tangent
// to the circular landing. Transfer services stay in survey coordinates.
vec2 adjusted=n.xy;
if(!gallery){
 float phi=atan(rawP.y,rawP.x);
 float f=clamp((phi-.34246818)/1.40945874,0.,1.);
 float fan=smoothstep(section_shoulder,section_peak,f)*(1.-smoothstep(section_peak,section_end,f));
 float row=mod(round(rot.z/4.94),6.);
 float expansion=section_bay*(row==1.?1.:row==4.?section_smaller:0.);
 float outside=section_outer+expansion*fan;
 // Keep the thickness of the cast wall. Only the treads and the slab
 // span the two cylindrical sections.
 float dr=mix((section_core-1.)*min(radius,4.51),(outside-1.)*max(radius,7.69),
               clamp((radius-4.51)/3.18,0.,1.));
 // Inverse transpose of the polar map for the cast face and handrail.
 // Otherwise the highlights would follow the old circular stair.
 if(expansion*fan>0. && radius>4.51){
   float span=f<section_peak?section_peak-section_shoulder:section_end-section_peak;
   float u=f<section_peak?(f-section_shoulder)/span:(section_end-f)/span;
   float rate=(f<section_peak?1.:-1.)*6.*u*(1.-u)/(span*1.40945874);
   float da=expansion*rate*max(7.69,radius)*clamp((radius-4.51)/3.18,0.,1.);
   float drad=radius<7.69?1.+((outside-1.)*7.69-(section_core-1.)*4.51)/3.18:outside;
   vec2 radial=rawP.xy/radius,tangent=vec2(-radial.y,radial.x);
   float nr=dot(n.xy,radial)/drad;
   adjusted=nr*radial+tangent*(dot(n.xy,tangent)*radius-da*nr)/(radius+dr);
 }
 rawP.xy*=1.+dr/max(radius,.01)*(1.-smoothstep(vec2(8.09,15.88),vec2(17.30),vec2(rawP.x)));
}
