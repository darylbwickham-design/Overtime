// Small doubles for the Unreal types used by the included production methods.
// This executable exercises the synchronous build transaction, not the gun UI.
#include <algorithm>
#include <array>
#include <cassert>
#include <functional>
#include <iostream>
#include <set>
#include <string>
#include <vector>
using int32 = int;
constexpr int INDEX_NONE=-1;
template<class T> using TFunctionRef=std::function<T>;
template<class T> struct TGuardValue {
 T& ref;
 T saved;
 TGuardValue(T& value,T current):ref(value),saved(value){ref=current;}
 ~TGuardValue(){ref=saved;}
};
struct Id {
 std::string value;
 bool IsEmpty() const{return value.empty();}
 void Reset(){value.clear();}
 bool operator==(const Id&) const=default;
};
struct Owners : std::array<Id,8> {
 bool IsValidIndex(int i) const{return i>=0 && i<8;}
 bool Contains(const Id& id) const{return std::find(begin(),end(),id)!=end();}
 Id* FindByKey(const Id& id){auto i=std::find(begin(),end(),id);return i==end()?nullptr:&*i;}
};
struct Holds : std::set<int> {
 bool Contains(int id) const{return contains(id);}
 void Add(int id){assert(insert(id).second);}
 void Remove(int id){assert(erase(id)==1);}
};
struct AHWLogbook {
 Owners DriveOwners;
 Holds HeldDrives,HeldSeats;
 AHWLogbook* GetWorld(){return this;}
 void ForceNetUpdate(){}
};
AHWLogbook* WorkshopBook(AHWLogbook* book){return book;}
int Capacity(AHWLogbook*){return 8;}
template<class T> bool IsValid(T* obj){return obj!=nullptr;}
struct AHWCompactDrill;
struct AHWFieldDrill { static int StaticClass(){return 2;} };
struct AHWFieldStand {
 static int StaticClass(){return 1;}
 static void Reconcile(AHWLogbook*){}
 AHWLogbook* book;
 Id name;
 int Slot=-1;
 void Release();
 void InstallDrive(bool value){assert(!value);}
 Id SlotName(){return name;}
 AHWLogbook* GetWorld(){return book;}
};
struct ClassType {
 int kind;
 bool IsChildOf(int id){return kind==id||(kind==2&&id==3);}
};
struct AActor {
 int kind;
 Id name;
 bool destroyed=false;
 template<class T> bool IsA(){return kind==T::StaticClass();}
 Id GetName(){return name;}
 bool IsActorBeingDestroyed(){return destroyed;}
};
bool HWDrillSite(AHWLogbook*,int location,bool){return location>=0;}
struct FHWWorkshopReservation;
struct AHWWorksPreview {
 AHWLogbook* world;
 ClassType type;
 int seat;
 bool available=true;
 FHWWorkshopReservation* PendingReservation=nullptr;
 bool WithWorkshopReservation(TFunctionRef<void()>);
 ClassType* GetBuildClass(){return &type;}
 bool HasAuthority(){return true;}
 AHWLogbook* GetWorld(){return world;}
 int GetActorLocation(){return seat;}
 bool WorkshopSeat(int& result){result=seat;return available;}
};
struct Item {int ItemClass;};
struct Products:std::vector<Item>{int Num() const{return int(size());}};
struct UFGRecipe {
 Products products;
 const Products& GetProducts() const{return products;}
};
template<class T> struct TSubclassOf {
 T* value;
 T* GetDefaultObject() const{return value;}
 operator bool() const{return value!=nullptr;}
};
struct OutputTray {
 int filter=0,stack=0,changes=0;
 int GetSizeLinear(){return 1;}
 int GetAllowedItemOnIndex(int){return filter;}
 void SetAllowedItemOnIndex(int,int item){filter=item;++changes;}
 bool IsEmpty(){return stack==0;}
};
struct Choices:std::vector<int>{
 bool IsEmpty() const{return empty();}
 bool Contains(int value) const{return std::find(begin(),end(),value)!=end();}
};
Choices ores;
Choices HWLocalOres(int,int,bool,int){return ores;}
struct AHWCompactDrill {
 static int StaticClass(){return 3;}
 int current=0;
 OutputTray* mOutputInventory;
 bool HasAuthority(){return true;}
 OutputTray* GetOutputInventory(){return mOutputInventory;}
 int GetWorld(){return 0;}
 int GetActorLocation(){return 0;}
 int BoundOreNode(){return 0;}
 int GetCurrentRecipe(){return current;}
 void SetRecipe(int id){current=id;}
 template<class T> bool IsA(){return true;}
 void SyncOreOutput(TSubclassOf<UFGRecipe>);
 void DetectOre();
};
#include <cmath>
namespace HWOutpostFootprint { constexpr double DeckRise=135.; }
struct FVector {
 double X=0,Y=0,Z=0;
 FVector operator+(FVector b) const{return {X+b.X,Y+b.Y,Z+b.Z};}
 FVector operator-(FVector b) const{return {X-b.X,Y-b.Y,Z-b.Z};}
};
struct FRotator{double Pitch=0,Yaw=0,Roll=0;};
struct FTransform{
 FRotator rotation{};
 FVector origin{};
 FTransform operator*(FTransform other) const{return other;}
 FVector TransformPosition(FVector p) const{
  double a=rotation.Yaw*3.141592653589793/180.;
  return origin+FVector{p.X*cos(a)-p.Y*sin(a),p.X*sin(a)+p.Y*cos(a),p.Z};
 }
};
struct FMath{
 template<class T>static T Max(T a,T b){return std::max(a,b);}
 static int CeilToInt(double val){return int(ceil(val));}
 static double Lerp(double a,double b,double t){return a+t*(b-a);}
};
struct Box{FVector Min,Max; FVector GetSize() const{return Max-Min;}};
struct Region{Box ClearanceBox; FTransform RelativeTransform;};
struct AHWOutpostFoundation{
 std::vector<Region> SurfaceRegions() const{return {{{{-1620,-1620,1},{1620,1620,715}}, {}}};}
};
template<class T> T* GetDefault(){static T value;return &value;}
#define SCENE_QUERY_STAT(x) 0
struct FCollisionQueryParams{
 FCollisionQueryParams(int,bool,void*){}
 void AddIgnoredActor(AActor*){}
};
enum EComponentMobility {Static,Movable};
enum ETeleportType {TeleportPhysics};
constexpr int ECC_Visibility=0;
struct AFGBuildable{};
template<class T> T* Cast(T* actor){return actor;}
struct FHitResult{
 EComponentMobility Mobility=Static;
 FVector ImpactPoint{};
 bool bStartPenetrating=false;
 FHitResult* GetComponent(){return this;}
 AFGBuildable* GetActor(){return nullptr;}
};
struct AHWOutpostPreview{
 double lip=0,yaw=0;
 FVector origin{};
 AHWOutpostPreview* GetWorld(){return this;}
 FVector GetActorLocation(){return origin;}
 FRotator GetActorRotation(){return {0,yaw,0};}
 std::vector<AActor*> GetHologramChildren(){return {};}
 bool SetActorLocation(FVector at,bool,void*,ETeleportType){origin=at;return true;}
 bool LineTraceSingleByChannel(FHitResult& hit,FVector top,FVector bottom,int,FCollisionQueryParams){
  hit.ImpactPoint.Z=(top.X>1200&&top.Y>500)?lip:0.;
  return hit.ImpactPoint.Z<=top.Z&&hit.ImpactPoint.Z>=bottom.Z;
 }
 bool FitTerrain(bool);
};
#include "ClassicMethods.inl"

int main(){
 for(double yaw:{0.,45.,90.,180.,270.}){
  AHWOutpostPreview terrain{0.,yaw};
  assert(terrain.FitTerrain(true)&&terrain.origin.Z==0.);
  terrain.lip=380.;
  assert(!terrain.FitTerrain(false)&&terrain.origin.Z==0.);
  assert(terrain.FitTerrain(true)&&terrain.origin.Z+190.-terrain.lip==40.);
  assert(terrain.FitTerrain(false)&&terrain.origin.X==0.&&terrain.origin.Y==0.);
  terrain.lip=2500.;
  assert(!terrain.FitTerrain(true));
 }
 std::cout<<"PASS flat, 380 cm ridge, 40 cm floor gap, locked recheck and cliff rejection at five rotations\n";
 AHWLogbook book{};
 AHWWorksPreview stand{&book,{1},3}, other{&book,{1},3}, drill{&book,{2},-1};
 auto reject=[](){assert(false);};
 assert(!drill.WithWorkshopReservation(reject));
 stand.available=false;
 assert(!stand.WithWorkshopReservation(reject));
 stand.available=true;
 assert(stand.WithWorkshopReservation([&]{stand.PendingReservation->Commit(nullptr);}));
 assert(book.HeldDrives.empty()&&book.HeldSeats.empty()&&!stand.PendingReservation);
 for(int i=1;i<8;++i)book.DriveOwners[i]={"original"+std::to_string(i)};
 auto saved=book.DriveOwners;
 for(int i=0;i<23;++i){
  AActor actor{1,{(i%2?"press":"kiln")+std::to_string(i)}};
  assert(stand.WithWorkshopReservation([&]{
   assert(book.HeldDrives.contains(0)&&book.HeldSeats.contains(3));
   assert(!other.WithWorkshopReservation(reject));
   assert(!stand.WithWorkshopReservation(reject));
   stand.PendingReservation->Commit(&actor);
  }));
  assert(book.HeldDrives.empty()&&book.HeldSeats.empty());
  assert(book.DriveOwners[0]==actor.name);
  assert(!stand.WithWorkshopReservation(reject));
  auto owners=book.DriveOwners;
  book=AHWLogbook{owners};
  AHWFieldStand built{&book,actor.name,0};
  built.Release();
  built.Release();
  assert(book.DriveOwners==saved);
 }
 drill.seat=1;
 AActor portable{2,{"drill"}};
 assert(drill.WithWorkshopReservation([&]{drill.PendingReservation->Commit(&portable);}));
 assert(book.DriveOwners[0]==portable.name&&!stand.WithWorkshopReservation(reject));
 std::cout<<"PASS 23 alternating kiln/press owner cycles, hold cancellation, invalid/occupied rejection, shared capacity and owner-array roundtrip\n";
 OutputTray tray{1,31};
 AHWCompactDrill machine{0,&tray};
 ores.assign({3,2});
 machine.DetectOre();
 assert(machine.current==0);
 tray.stack=0;
 machine.DetectOre();
 assert(machine.current==3);
 machine.current=2;
 machine.DetectOre();
 assert(machine.current==2);
 for(int ore:{3,1,2,4,5,6,7,8,9,10}){
  UFGRecipe job;
  job.products.push_back({ore});
  tray.stack=19;
  machine.SyncOreOutput({&job});
  int before=tray.changes;
  machine.SyncOreOutput({&job});
  machine.SyncOreOutput({nullptr});
  job.products.push_back({100});
  machine.SyncOreOutput({&job});
  assert(tray.filter==ore&&tray.stack==19&&tray.changes==before);
 }
 std::cout<<"PASS 10 product filters, preserved stacks, repeated sync, empty and multi-product jobs, local selection\n";
}
