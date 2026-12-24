// Offline adapter for the real MoveSite function. Centimetres, UE axes.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include <string>
#include <iterator>
#include <limits>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using uint8=unsigned char;
using int32=int;
using TCHAR=char;
#define TEXT(x) x
#define UE_ARRAY_COUNT(x) std::size(x)
constexpr double UE_PI=3.14159265358979323846,UE_HALF_PI=UE_PI*.5,PI=UE_PI;
namespace FMath {
 using std::min; using std::max;
 template<typename T> T Clamp(T x,T a,T b){return std::clamp(x,a,b);}
 template<typename T> T Min(T x,T y){return min(x,y);}
 template<typename T> T Max(T x,T y){return max(x,y);}
 template<typename T> T Lerp(T x,T y,double a){return x+(y-x)*a;}
 double DegreesToRadians(double d){return d*UE_PI/180.;}
 double Sin(double x){return sin(x);}
 double Cos(double x){return cos(x);}
 double Abs(double x){return fabs(x);}
 double Acos(double x){return acos(x);}
 double Atan2(double y,double x){return atan2(y,x);}
 double Sqrt(double x){return sqrt(x);}
 double Square(double x){return x*x;}
 double Asin(double x){return asin(x);}
 double Atan(double x){return atan(x);}
 double Pow(double x,double y){return pow(x,y);}
 double Fmod(double x,double y){return fmod(x,y);}
 int FloorToInt(double x){return int(floor(x));}
 int RoundToInt(double x){return int(round(x));}
 double Sign(double x){return x>0.?1.:x<0.?-1.:0.;}
}
struct FVector {
 double X,Y,Z;
 FVector(double a=0.):X(a),Y(a),Z(a){}
 FVector(double x,double y,double z):X(x),Y(y),Z(z){}
 FVector operator+(FVector v)const{return {X+v.X,Y+v.Y,Z+v.Z};}
 FVector operator-(FVector v)const{return {X-v.X,Y-v.Y,Z-v.Z};}
 FVector operator-()const{return {-X,-Y,-Z};}
 FVector operator*(double s)const{return {X*s,Y*s,Z*s};}
 FVector operator/(double s)const{return *this*(1./s);}
 friend FVector operator*(double s,FVector v){return v*s;}
 FVector& operator+=(FVector v){return *this=*this+v;}
 FVector& operator-=(FVector v){return *this=*this-v;}
 FVector& operator*=(double s){return *this=*this*s;}
 static FVector CrossProduct(FVector a,FVector b){return {a.Y*b.Z-a.Z*b.Y,a.Z*b.X-a.X*b.Z,a.X*b.Y-a.Y*b.X};}
 static double DotProduct(FVector a,FVector b){return a.X*b.X+a.Y*b.Y+a.Z*b.Z;}
 double SizeSquared()const{return DotProduct(*this,*this);}
 double Size()const{return sqrt(SizeSquared());}
 double Size2D()const{return hypot(X,Y);}
 FVector GetSafeNormal()const{return SizeSquared()>1.e-8?*this/Size():FVector();}
 static double DistSquared(FVector a,FVector b){return (a-b).SizeSquared();}
 double GetMax()const{return std::max({X,Y,Z});}
 static const FVector ForwardVector,RightVector,UpVector,ZeroVector,OneVector;
};
const FVector FVector::ForwardVector(1,0,0),FVector::RightVector(0,1,0),FVector::UpVector(0,0,1),FVector::ZeroVector(0),FVector::OneVector(1);
struct FQuat{
 double X,Y,Z,W;
 FQuat(double x=0,double y=0,double z=0,double w=1):X(x),Y(y),Z(z),W(w){}
 FQuat(FVector a,double theta):FQuat(a.X*sin(theta/2),a.Y*sin(theta/2),a.Z*sin(theta/2),cos(theta/2)){}
 FQuat GetNormalized()const{double n=sqrt(X*X+Y*Y+Z*Z+W*W);return {X/n,Y/n,Z/n,W/n};}
 FQuat operator*(FQuat b)const{return {W*b.X+X*b.W+Y*b.Z-Z*b.Y,W*b.Y-X*b.Z+Y*b.W+Z*b.X,W*b.Z+X*b.Y-Y*b.X+Z*b.W,W*b.W-X*b.X-Y*b.Y-Z*b.Z};}
 FVector RotateVector(FVector v)const{FVector a(X,Y,Z),t=FVector::CrossProduct(a,v)*2.;return v+t*W+FVector::CrossProduct(a,t);}
 FVector GetUpVector()const{return RotateVector(FVector::UpVector);}
 FVector GetForwardVector()const{return RotateVector(FVector::ForwardVector);}
 FVector GetRightVector()const{return RotateVector(FVector::RightVector);}
};
struct FRotator {
 double p,y;
 FRotator(double pitch,double yaw,double):p(FMath::DegreesToRadians(pitch)),y(FMath::DegreesToRadians(yaw)){}
 FVector Vector()const{return {cos(y)*cos(p),sin(y)*cos(p),sin(p)};}
};
struct FTransform{
 FQuat q;
 FVector p,s;
 FTransform(FQuat rot={},FVector pos={},FVector scale=FVector(1)):q(rot),p(pos),s(scale){}
 FVector GetLocation()const{return p;}
 FQuat GetRotation()const{return q;}
 FVector GetScale3D()const{return s;}
 void SetLocation(FVector v){p=v;}
 void SetRotation(FQuat v){q=v;}
 void SetScale3D(FVector v){s=v;}
 bool Equals(const FTransform&,double)const{return false;}
};
struct FLinearColor{FLinearColor(float,float,float){}};
enum class ECollisionEnabled{NoCollision,QueryAndPhysics};
enum class ETeleportType{TeleportPhysics};
struct Entry {
 // The proof scene is in deck-local coordinates.
 Entry* DeckFrame=this;
 FVector GetComponentLocation()const{return {};}
 bool bHiddenInGame=false;
 void SetHiddenInGame(bool b,bool){bHiddenInGame=b;}
 bool active=true,visible=true;
 FTransform pose;
 Entry* material=nullptr;
 double clip=-1e9;
 bool IsValid()const{return active;}
 explicit operator bool()const{return active;}
 Entry* Get(){return active?this:nullptr;}
 Entry* operator->(){return this;}
 Entry* GetMaterial(int){return material;}
 void SetMaterial(int,Entry* e){material=e;}
 void SetScalarParameterValue(const char* key,float v){if(!strcmp(key,"WellZ"))clip=v;}
 void SetRelativeLocation(FVector v){pose.p=v;}
 void SetRelativeScale3D(FVector v){pose.s=v;}
 void SetIntensity(float){}
 void SetLightColor(FLinearColor){}
 void SetVisibility(bool v,bool=false){visible=v;}
 bool IsVisible()const{return visible;}
 void SetCollisionProfileName(const char*){}
 ECollisionEnabled GetCollisionEnabled(){return ECollisionEnabled::NoCollision;}
 FVector GetActorLocation()const{return {};}
 FTransform GetRelativeTransform()const{return pose;}
 void SetRelativeTransform(FTransform t,bool,void*,ETeleportType){pose=t;}
 struct Bounds{FVector BoxExtent=FVector(39);};
 Bounds GetBounds()const{return {};}
};
using APawn=Entry;
struct World {
 World* GetFirstPlayerController(){return nullptr;}
 struct NullPawn {APawn* Get(){return nullptr;}};
 NullPawn GetPawn()const{return {};}
};
struct Parts:std::vector<Entry>{int Num()const{return int(size());}};
struct UHighwaterWorld {
 World w;
 World* GetWorld(){return &w;}
 Entry Platform,SitePaint,WellFinish,NeckFinish,TowerFinish,RamFinish,SiteLight,SiteRay,SiteBurst,SiteLens,LegacySphere;
 int SiteRift=0,SiteStage=0,SiteNext=0,SiteFrom=0;
 double SiteDeploy=0,SitePulse=-1000.,SiteLastUpdate=-10000.,SiteFoldSeconds=1.;
 double MastGround=-70.;
 double AnchorGround[4]={-67.,-67.,-67.,-67.},PreviousGround[4]={-67.,-67.,-67.,-67.};
 bool SiteRested=false,bRiftInstalled=false;
 Parts SiteParts;
 std::vector<int> SiteRows;
 void MoveSite(double Now);
 int welds=0;
 void UpdateWelds(double,const FVector* pts,int count,double);
 #include "duration.inc"
};
#include "motion.inc"
void UHighwaterWorld::UpdateWelds(double,const FVector* pts,int count,double){
  if(count<0||count>24)std::abort();
  for(int i=0;i<count;++i)if(!std::isfinite(pts[i].Size())||pts[i].Z<0.)std::abort();
  welds=count;
  if(!count||!std::getenv("OT_WELD_LOCAL"))return;
  using namespace HWInduction;
  for(int k=0;k<count;k++){
   bool found=false;
   for(int i=0;i<SiteParts.Num();i++){
    const auto& row=Rows[SiteRows[i]];
    const auto& part=SiteParts[i];
    if(!part.visible)continue;
    const bool drum=row.Rig==ERiftRig::Shield&&row.Index>=8;
    const bool cheek=row.Rig==ERiftRig::Scute;
    const bool jacket=row.Rig==ERiftRig::Shroud&&row.Index>=1500;
    if(!drum&&!cheek&&!jacket)continue;
    const auto& q=part.pose.q;
    const FVector v=FQuat(-q.X,-q.Y,-q.Z,q.W).RotateVector(pts[k]-part.pose.p);
    if(drum&&(fabs(v.Z-68.3)>.01||fabs(v.Size2D()-191.8-(row.Index-8)%3*8.1)>.01||v.X<180))continue;
    if(cheek&&(fabs(v.X-3.015)>.01||fabs(v.Y)>46||fabs(v.Z)>85))continue;
    if(jacket&&(fabs(v.X+1.15)>.01||fabs(fabs(v.Y)-6.)>.01||v.Z<54.9||v.Z>575))continue;
    printf("trace %d %s %.6f %.6f %.6f\n",row.Index,row.Name,v.X,v.Y,v.Z);
    found=true;
    break;
   }
   if(!found){fprintf(stderr,"No visible panel at weld %d in Rift %d\n",k,SiteRift);std::abort();}
  }
 }
int main(int argc,char** argv){
 using namespace HWInduction;
 if(argc<4)return 2;
 int stage=atoi(argv[1]),adjacent=atoi(argv[2]);
 if(stage<0||stage>8||adjacent<0||adjacent>8)return 2;
 const bool stroke=!strcmp(argv[3],"--stroke");
 const bool binary=!strcmp(argv[3],"--binary");
#ifdef _WIN32
 if(binary)_setmode(_fileno(stdout),_O_BINARY);
#endif
 for(int k=(stroke||binary)?4:3;k<argc;++k){
  UHighwaterWorld site;
  const int orders[]={1,9,14,18,21,23,25,27,28};
  site.SiteRift=stage;
  site.bRiftInstalled=stage!=0;
  site.SiteStage=orders[stage];
  site.SiteNext=site.SiteFrom=adjacent;
  site.SiteFoldSeconds=adjacent<stage?site.RiftSeconds(stage)*.63:4.;
  site.SiteLens.active=false;
  site.LegacySphere.active=false;
  // BuildSite places the platform at At.Z+55. Work in platform-local cm.
  site.WellFinish.clip=11.-55.;
  site.NeckFinish.clip=3454.-55.;
  double t=std::stod(argv[k]);
  for(int i=0;i<int(std::size(Rows));i++){
   const auto& row=Rows[i];
   if((row.Level!=stage&&!Parked(row,stage))||row.Rig==ERiftRig::Deck||row.Rig==ERiftRig::Jack||row.Rig==ERiftRig::Shoe||row.Rig==ERiftRig::Well)continue;
   site.SiteRows.push_back(i);
   auto& item=site.SiteParts.emplace_back();
   item.pose=row.Pose();
   item.material=site.SitePaint.Get();
   if(!stage&&row.Rig==ERiftRig::Console)item.visible=false;
   if(row.Rig==ERiftRig::Bay)item.visible=row.Index<Bays(site.SiteStage);
  }
  site.MoveSite(t<0?t*site.SiteFoldSeconds:t*site.RiftSeconds(stage));
  if(std::getenv("OT_CHECK_WELDS")){printf("%d %.8f %d\n",stage,t,site.welds);continue;}
  for(int i=0;i<site.SiteParts.Num();i++){
   if(stroke){
    const auto& r=Rows[site.SiteRows[i]];
    using R=ERiftRig;
    if(r.Rig!=R::Brace&&r.Rig!=R::Crown&&r.Rig!=R::Stay&&r.Rig!=R::Spar&&r.Rig!=R::TopPlate&&!(r.Rig==R::Seat&&!r.Index))continue;
   }
   const auto& part=site.SiteParts[i];
   auto [q,p,s]=part.pose;
   if(!std::isfinite(q.X+q.Y+q.Z+q.W+p.X+p.Y+p.Z+s.X+s.Y+s.Z))return 3;
   if(binary){
    const double record[]={t,double(site.SiteRows[i]),double(part.visible),p.X,p.Y,p.Z,q.X,q.Y,q.Z,q.W,s.X,s.Y,s.Z,part.material?part.material->clip:-1e9};
    if(fwrite(record,sizeof(record),1,stdout)!=1)return 4;
    continue;
   }
   printf("%d %d %.12g %d %d %.10f %.10f %.10f %.12f %.12f %.12f %.12f %.10f %.10f %.10f %.6g\n",
    stage,adjacent,t,site.SiteRows[i],int(part.visible),p.X,p.Y,p.Z,q.X,q.Y,q.Z,q.W,s.X,s.Y,s.Z,part.material?part.material->clip:-1e9);
  }
 }
}
