// Offline light transport for the repeating core. Input is export.mjs's little-endian module stream.
// The first three floors are surrounded by extra geometry so vertical rays can cross the tile seam.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

constexpr int W=216, D=72, samples=32;
constexpr float floorH=4.94f, pitch=floorH/24, pi=3.14159265f;
struct Vec {
  float x,y,z;
  Vec operator+(Vec b)const {return {x+b.x,y+b.y,z+b.z};}
  Vec operator*(float k)const {return {x*k,y*k,z*k};}
};
struct Vertex {int16_t p[4];int8_t normal[4];int16_t uv[2];uint8_t light[4];};
static_assert(sizeof(Vertex)==20);
struct Mesh {vector<Vertex> verts;vector<unsigned> faces;};
struct Probe {Vec air, wall;float distance;};
RTCScene scene;
Mesh modules[3];
vector<Mesh*> geometry;

template<class T>void load(FILE* f,vector<T>& v){
  uint32_t size;
  if(fread(&size,4,1,f)!=1||size>3000000)abort();
  v.resize(size); if(fread(v.data(),sizeof(T),size,f)!=size)abort();
}
void add(RTCDevice device,Mesh& mesh,int level,float angle){
  auto g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
  Vec *p=(Vec*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,mesh.verts.size());
  const float x=cosf(angle)/1300,y=sinf(angle)/1300;
  for(auto &v:mesh.verts){
    *p++={x*v.p[0]-y*v.p[1],y*v.p[0]+x*v.p[1],v.p[2]/1300.f+floorH*level};
  }
  rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,mesh.faces.data(),0,12,mesh.faces.size()/3);
  rtcCommitGeometry(g);
  auto id=rtcAttachGeometry(scene,g);
  geometry.resize(id+1);geometry[id]=&mesh;
  rtcReleaseGeometry(g);
}
// Approximate exitant radiance from the vertex irradiance, material reflectance and luminous glass.
Vec radiance(RTCHit const& hit){
  auto &m=*geometry[hit.geomID];
  auto ix=m.faces.data()+3*hit.primID;
  auto &a=m.verts[ix[0]], &b=m.verts[ix[1]], &c=m.verts[ix[2]];
  int mat=a.p[3];
  if(mat>=14){
    static const Vec light[]={{7.4,5.1,3.1},{3.1,2.47,1.87},{3.,2.4,1.81},{3.3,3.78,4.16},{5.,2.2,.64},
      {.012,.019,.023},{.052,.03,.016},{.081,.045,.024},{.147,.075,.032},{.22,.121,.05},{.37,.171,.063},{.08,.109,.126}};
    return light[min(mat-14,11)];
  }
  static const Vec albedo[]={{.34,.33,.31},{.205,.21,.19},{.232,.252,.258},{.138,.16,.178},{.212,.199,.176},
    {.26,.228,.158},{.113,.074,.045},{.042,.043,.048},{.38,.192,.048},{.222,.052,.017},{.151,.144,.132},
    {.047,.081,.071},{.015,.014,.014},{.76,.641,.43}};
  auto channel=[&](int i){
    float v=((1-hit.u-hit.v)*a.light[i]+hit.u*b.light[i]+hit.v*c.light[i])/255.f;
    return 5.f*v*v;
  };
  Vec tint=albedo[mat];
  return {tint.x*(channel(0)+.089f),tint.y*(channel(1)+.135f),tint.z*(channel(2)+.175f)};
}
Probe estimate(Vec p, unsigned seed){
  Vec sky={0,0,0}, wall={0,0,0};
  float nearest=20.f,wt=0;
  float a=(seed*2654435761u)*(2*pi/4294967296.f);
  for(int i=0;i<samples;i++){
    float z=2.f*(i+.5f)/samples-1, r=sqrtf(1-z*z);
    a+=2.39996323f;
    RTCRayHit rh{};
    rh.ray={p.x,p.y,p.z,.0001f,r*cosf(a),r*sinf(a),z,0,19.f,~0u,0,0};
    rh.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&rh);
    if(rh.hit.geomID==RTC_INVALID_GEOMETRY_ID){
      sky=sky+Vec{.092,.177,.266}; continue;
    }
    float d=rh.ray.tfar;
    nearest=min(nearest,d);
    auto c=radiance(rh.hit);
    sky=sky+c;
    if(d<.24f){
      float w=.24f-d;
      wall=wall+c*w;wt+=w;
    }
  }
  return {sky*(1.f/samples),wall*(1.f/max(wt,.00001f)),nearest};
}
int main(int argc,char** argv){
  if(argc!=3)return 1;
  FILE* f=fopen(argv[1],"rb");if(!f)return 1;
  for(auto &m:modules){load(f,m.verts);load(f,m.faces);}
  fclose(f);
  auto device=rtcNewDevice("threads=4");
  scene=rtcNewScene(device);
  for(int k=-3;k<6;k++){
    float a=k*2*pi/3;
    add(device,modules[0],k,a);add(device,modules[0],k,a+pi);
    add(device,modules[1+abs(k)%2],k,a);
  }
  rtcCommitScene(scene);
  vector<Probe> result(W*W*D);
  #pragma omp parallel for schedule(dynamic,2)
  for(int j=0;j<W*D;j++)for(int i=0;i<W;i++){
    Vec p={(i+.5f-W/2)*pitch,(j%W+.5f-W/2)*pitch,(j/W+.5f)*pitch};
    float r2=p.x*p.x+p.y*p.y;
    int n=j*W+i;
    if(r2<12.25f||r2>22*22)result[n]={{},{},0};
    else result[n]=estimate(p,n);
  }
  rtcReleaseScene(scene);rtcReleaseDevice(device);
  f=fopen(argv[2],"wb");if(!f)return 1;
  bool ok=fwrite(result.data(),sizeof(Probe),result.size(),f)==result.size();
  fclose(f);return ok?0:1;
}
