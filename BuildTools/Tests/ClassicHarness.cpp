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
#include <type_traits>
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
 bool LexicalLess(const Id& other) const{return value<other.value;}
};
using FString=Id;
template<class T> struct TArray:std::vector<T>{
 int Num() const{return int(this->size());}
 void SetNum(int size){this->resize(size);}
 bool IsEmpty() const{return this->empty();}
 void Add(T value){this->push_back(value);}
 T& Last(){return this->back();}
 template<class... Args>void Emplace(Args... args){this->emplace_back(args...);}
 template<class Compare>void Sort(Compare cmp){
  std::sort(this->begin(),this->end(),[&](T a,T b){return cmp(*a,*b);});
 }
};
struct Owners : TArray<Id> {
 bool IsValidIndex(int i) const{return i>=0 && i<Num();}
 bool Contains(const Id& id) const{return std::find(begin(),end(),id)!=end();}
 Id* FindByKey(const Id& id){auto i=std::find(begin(),end(),id);return i==end()?nullptr:&*i;}
 template<class Test> int IndexOfByPredicate(Test test) const{
  auto found=std::find_if(begin(),end(),test);return found==end()?-1:int(found-begin());
 }
 int IndexOfByKey(const Id& id) const{return IndexOfByPredicate([&](const Id& a){return a==id;});}
};
struct Holds : std::set<int> {
 bool IsEmpty() const{return empty();}
 int Num() const{return int(size());}
 bool Contains(int id) const{return contains(id);}
 void Add(int id){assert(insert(id).second);}
 void Remove(int id){assert(erase(id)==1);}
};
struct AHWFieldDrill;
struct AHWFieldStand;
constexpr int NM_Client=1;
struct AHWLogbook {
 Owners DriveOwners;
 Holds HeldDrives,HeldSeats;
 int Expedition=0;
 int GetNetMode(){return 0;}
 std::vector<AHWFieldStand*> stands;
 std::vector<AHWFieldDrill*> drills;
 AHWLogbook* GetWorld(){return this;}
 void ForceNetUpdate(){}
};
using UWorld=AHWLogbook;
template<class T> struct TActorIterator{
 std::vector<T*>* actors;
 size_t idx=0;
 TActorIterator(UWorld* world){
  if constexpr(std::is_same_v<T,AHWFieldStand>)actors=&world->stands;
  else actors=&world->drills;
 }
 operator bool() const{return idx<actors->size();}
 void operator++(){++idx;}
 T* operator*(){return actors->at(idx);}
 T* operator->(){return actors->at(idx);}
};
AHWLogbook* WorkshopBook(AHWLogbook* book){return book;}
template<class T> bool IsValid(T* obj){return obj!=nullptr;}
struct AHWCompactDrill;
struct AHWFieldDrill {
 static int StaticClass(){return 2;}
 Id name;
 bool Retired=false,installed=false;
 bool IsActorBeingDestroyed(){return false;}
 bool GetIsDismantled(){return Retired;}
 bool GetIsPendingDismantleRemoval(){return false;}
 void ReserveDrive(AHWLogbook*,int);
 void SetDrive(bool enabled){installed=enabled;}
 Id GetName(){return name;}
};
struct AHWFieldStand {
 static int StaticClass(){return 1;}
 static void Reconcile(AHWLogbook*);
 static bool HasFreeDrive(UWorld*,int&,int&);
 AHWLogbook* book;
 Id name;
 int Slot=-1;
 bool installed=false,dismantled=false,ChangingOrder=false;
 struct Count{int Load() const{return 0;}} Batches;
 TArray<int> PendingJobs;
 bool IsProductionPaused(){return false;}
 void StartNextOrder(){assert(false);}
 bool GetIsDismantled(){return dismantled;}
 bool GetIsPendingDismantleRemoval(){return false;}
 bool IsActorBeingDestroyed(){return false;}
 bool HasActorBegunPlay(){return true;}
 Id GetFName() const{return name;}
 void Release();
 void InstallDrive(bool value){installed=value;}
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
struct FVector {
 double X=0,Y=0,Z=0;
 FVector operator+(FVector b) const{return {X+b.X,Y+b.Y,Z+b.Z};}
 FVector operator-(FVector b) const{return {X-b.X,Y-b.Y,Z-b.Z};}
};
struct FRotator{
 double Pitch=0,Yaw=0,Roll=0;
 FRotator Quaternion() const{return *this;}
};
struct FTransform{
 FRotator rotation{};
 FVector origin{};
 void SetRotation(FRotator value){rotation=value;}
 FTransform operator*(FTransform other) const{
  return {{0.,rotation.Yaw+other.rotation.Yaw,0.},other.TransformPosition(origin)};
 }
 FVector TransformPosition(FVector p) const{
  double a=rotation.Yaw*3.141592653589793/180.;
  return origin+FVector{p.X*cos(a)-p.Y*sin(a),p.X*sin(a)+p.Y*cos(a),p.Z};
 }
};
struct FMath{
 static double Abs(double n){return std::abs(n);}
 template<class T>static T Max(T a,T b){return std::max(a,b);}
 static int CeilToInt(double val){return int(ceil(val));}
 static double Lerp(double a,double b,double t){return a+t*(b-a);}
};
struct Box{FVector Min,Max; FVector GetSize() const{return Max-Min;}};
struct Region{Box ClearanceBox; FTransform RelativeTransform;};
using FFGClearanceData=Region;
using FBox=Box;
struct FInventoryStack{int count,type;};
struct UHWOutpostKit{static int StaticClass(){return 17;}};
struct AHWOutpostFoundation;
struct RiftDisplay{
 struct Link{
  AHWOutpostFoundation* owner;
  AHWOutpostFoundation* Get(bool) const{return owner;}
 } Foundation;
 int released=0;
 void ReleaseDisplay(){++released;}
};
struct UHighwaterWorld{
 struct Link{
  RiftDisplay* ptr=nullptr;
  void Reset(){ptr=nullptr;}
  operator bool(){return ptr!=nullptr;}
  RiftDisplay* operator->(){return ptr;}
 } Lance;
 template<class T> T* GetSubsystem(){return this;}
};
struct AHWOutpostFoundation{
 AHWOutpostFoundation();
 TArray<Region> mClearanceData;
 const TArray<Region>& SurfaceRegions() const{return mClearanceData;}
 UHighwaterWorld* world=nullptr;
 UHighwaterWorld* GetWorld(){return world;}
 void ReleaseRiftDisplay();
 void GetDismantleRefund_Implementation(TArray<FInventoryStack>&,bool) const;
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
namespace Miner {
 struct AHWGridDrill{static int StaticClass(){return 4;}};
 struct AFGResourceNode{
  FVector GetActorLocation(){return {30.,20.,10.};}
  FVector GetPlacementLocation(FVector origin){return origin+FVector{20.,-30.,55.};}
  FRotator GetPlacementRotation(FVector){return {0.,31.5,0.};}
 };
 struct FHitResult{
  FVector ImpactPoint{};
  AFGResourceNode* actor=nullptr;
  AFGResourceNode* GetActor() const{return actor;}
 };
 AFGResourceNode* HWPoweredNode(UWorld*,FVector,AFGResourceNode* target){return target;}
 struct Base{static int GetRotationStep(){return 90;}};
 struct AHWWorksPreview{
  using Super=Base;
  ClassType* mBuildClass;
  void *mSnappedBuilding,*mSnappedFloor,*mSnappedWall;
  FVector at;
  FRotator orientation;
  double scroll;
  int32 GetRotationStep() const;
  bool TrySnapToActor(const FHitResult&);
  UWorld* GetWorld(){return nullptr;}
  double ApplyScrollRotationTo(double base){return base+scroll;}
  void SetActorLocationAndRotation(FVector p,FRotator r){at=p;orientation=r;}
 };
}
struct AHWOutpostPreview{
 double lip=0,yaw=0;
 FVector origin{};
 bool isolated=false;
 FVector peak{};
 AHWOutpostPreview* GetWorld(){return this;}
 FVector GetActorLocation(){return origin;}
 FRotator GetActorRotation(){return {0,yaw,0};}
 std::vector<AActor*> GetHologramChildren(){return {};}
 bool SetActorLocation(FVector at,bool,void*,ETeleportType){origin=at;return true;}
 bool LineTraceSingleByChannel(FHitResult& hit,FVector top,FVector bottom,int,FCollisionQueryParams){
  bool ridge=isolated?std::hypot(top.X-peak.X,top.Y-peak.Y)<100.:(top.X>1200&&top.Y>500);
  hit.ImpactPoint.Z=ridge?lip:0.;
  return hit.ImpactPoint.Z<=top.Z&&hit.ImpactPoint.Z>=bottom.Z;
 }
 bool FitTerrain(bool);
};
namespace HWInduction{
 enum class ERiftRig{Bay};
 struct FRow{
  int Level;
  ERiftRig Rig;
  int Index;
  const char* name;
  double X,Y,Z,qx,qy,qz,qw,sx,sy,sz;
 };
}
#define TEXT(a) a
#define UE_LOG(...)
struct AFGPlayerController{
 bool playing=true;
 bool IsPlayingIntroSequence() const{return playing;}
};
enum class EIntroTutorialSteps{ITS_INTRO,ITS_DISMANTLE_POD};
struct IntroState{
 EIntroTutorialSteps LegacyID=EIntroTutorialSteps::ITS_INTRO;
 bool done=false,completed=false;
 bool GetIsTutorialCompleted() const{return completed;}
 bool GetIsIntroSequenceDone() const{return done;}
 IntroState* GetCurrentOnboardingStep(){return this;}
};
struct Flags{bool bOutpostKitIssued=false,bKitAnnounced=false,bLandingAnnounced=false;};
struct Messages:std::vector<std::string>{void Remove(const char* key){std::erase(*this,key);}};
struct Intro {
 IntroState* Intro;
 Flags* Book;
 AFGPlayerController pc;
 bool Order=false,Skip=false,KitSpoken=false,LandingSpoken=false;
 Messages Inbox;
 AFGPlayerController* GetFirstPlayerController(){return &pc;}
 auto GetWorld(){return this;}
 void Queue(const char* key){Inbox.push_back(key);}
 void Poll();
};
#include "ClassicMethods.inl"
#include "RadioHarness.inl"

int main(){
 RadioTest::Test();
 ClassType grid{4},normal{1};
 Miner::AFGResourceNode resource;
 Miner::AHWWorksPreview miner{&grid};
 assert(miner.GetRotationStep()==0&&!miner.TrySnapToActor({}));
 for(double degrees:{0.,15.,37.5,90.,181.,-22.5}){
  miner.scroll=degrees;
  miner.mSnappedBuilding=miner.mSnappedFloor=miner.mSnappedWall=&resource;
  assert(miner.TrySnapToActor({{800.,800.,800.},&resource}));
  assert(miner.at.X==50.&&miner.at.Y==-10.&&miner.at.Z==65.);
  assert(miner.orientation.Yaw==31.5+degrees);
  assert(!miner.mSnappedBuilding&&!miner.mSnappedFloor&&!miner.mSnappedWall);
 }
 miner.mBuildClass=&normal;
 assert(miner.GetRotationStep()==90);
 std::cout<<"PASS Powered Miner node socket, cleared building snaps, six scroll offsets and normal step delegation\n";
 IntroState tutorial;
 Flags flags;
 Intro cues{&tutorial,&flags};
 cues.Poll();
 tutorial.done=true;
 cues.Poll();
 cues.pc.playing=false;
 cues.Poll();
 assert(cues.Inbox.empty());
 tutorial.LegacyID=EIntroTutorialSteps::ITS_DISMANTLE_POD;
 cues.Poll();
 cues.Poll();
 assert(cues.Inbox.size()==1&&cues.Inbox.front()=="Exp33");
 flags.bOutpostKitIssued=true;
 cues.Poll();
 cues.Poll();
 assert(cues.Inbox.size()==1&&cues.Inbox.front()=="Exp34");
 flags.bKitAnnounced=true;
 Intro reload{&tutorial,&flags};
 reload.pc.playing=false;
 reload.Poll();
 assert(reload.Inbox.empty());
 flags={};
 reload.Skip=true;
 reload.Poll();
 assert(reload.Inbox.empty());
 std::cout<<"PASS intro state gating, single landing cue, pending cue replacement, saved kit flag, skipped tutorial\n";
 static_assert(std::size(HWInduction::Rows)==12);
 for(const auto& row:HWInduction::Rows){
  FVector seat{row.X,row.Y,row.Z+7.};
  assert(HWWorkshopSeat(seat,1.,1.)==&row);
  seat.X+=15.;
  assert(HWWorkshopSeat(seat,99.,22.)==&row&&!HWWorkshopSeat(seat,1.,1.));
 }
 std::cout<<"PASS all 12 Classic pad origins and misaligned placements\n";
 AHWOutpostFoundation platform,replacement;
 UHighwaterWorld site;
 replacement.world=platform.world=&site;
 RiftDisplay crane{{&platform}};
 site.Lance.ptr=&crane;
 replacement.ReleaseRiftDisplay();
 assert(site.Lance.ptr==&crane&&crane.released==0);
 platform.ReleaseRiftDisplay();
 platform.ReleaseRiftDisplay();
 assert(!site.Lance.ptr&&crane.released==1);
 TArray<FInventoryStack> refund;
 platform.GetDismantleRefund_Implementation(refund,true);
 assert(refund.IsEmpty());
 platform.GetDismantleRefund_Implementation(refund,false);
 assert(refund.Num()==1&&refund[0].count==1&&refund[0].type==UHWOutpostKit::StaticClass());
 std::cout<<"PASS Rift owner protection, idempotent display release, kit refund and no-cost mode\n";
 assert(platform.SurfaceRegions().Num()==12);
 for(double yaw:{0.,45.,90.,180.,270.}){
  AHWOutpostPreview terrain{0.,yaw};
  assert(terrain.FitTerrain(true)&&terrain.origin.Z==0.);
  terrain.lip=380.;
  assert(!terrain.FitTerrain(false)&&terrain.origin.Z==0.);
  assert(terrain.FitTerrain(true)&&terrain.origin.Z+190.-terrain.lip==40.);
  assert(terrain.FitTerrain(false)&&terrain.origin.X==0.&&terrain.origin.Y==0.);
  terrain.lip=2500.;
  assert(!terrain.FitTerrain(true));
  for(const auto& region:platform.SurfaceRegions()){
   terrain.origin={};
   terrain.isolated=true;
   terrain.lip=380.;
   terrain.peak=(region.RelativeTransform*FTransform{{0.,yaw,0.},{}}).TransformPosition(region.ClearanceBox.Max);
   assert(terrain.FitTerrain(true)&&terrain.origin.Z==230.);
  }
 }
 std::cout<<"PASS 12 clearance regions at five rotations, flat, 380 cm ridge, 40 cm floor gap, locked recheck and cliff rejection\n";
 AHWLogbook book{};
 int used=0,total=0;
 for(int chapter:{0,8,9,17,18,25,26}){
  book.Expedition=chapter;
  AHWFieldStand::Reconcile(&book);
  assert(AHWFieldStand::HasFreeDrive(&book,used,total)&&used==0);
  assert(total==book.DriveOwners.Num()&&total==(chapter>=26?12:chapter>=18?10:chapter>=9?9:8));
 }
 book=AHWLogbook{};
 AHWFieldStand::Reconcile(&book);
 assert(book.DriveOwners.Num()==8);
 std::cout<<"PASS drive capacity at all campaign boundaries\n";
 AHWWorksPreview stand{&book,{1},3}, other{&book,{1},3}, drill{&book,{2},-1};
 auto reject=[](){assert(false);};
 assert(!drill.WithWorkshopReservation(reject));
 stand.available=false;
 assert(!stand.WithWorkshopReservation(reject));
 stand.available=true;
 assert(stand.WithWorkshopReservation([&]{
  assert(!other.WithWorkshopReservation(reject)); // seven free drives, same seat
  other.seat=4;
  assert(other.WithWorkshopReservation([&]{assert(book.HeldDrives.size()==2);}));
  other.seat=3;
 }));
 assert(stand.WithWorkshopReservation([&]{stand.PendingReservation->Commit(nullptr);}));
 assert(book.HeldDrives.empty()&&book.HeldSeats.empty()&&!stand.PendingReservation);
 for(int i=1;i<8;++i)book.DriveOwners[i]={"original"+std::to_string(i)};
 auto saved=book.DriveOwners;
 for(int i=0;i<23;++i){
  AActor actor{1,{(i%2?"press":"kiln")+std::to_string(i)}};
  AHWFieldStand built{&book,actor.name};
  assert(stand.WithWorkshopReservation([&]{
   assert(book.HeldDrives.contains(0)&&book.HeldSeats.contains(3));
   assert(!AHWFieldStand::HasFreeDrive(&book,used,total)&&used==8);
   assert(!other.WithWorkshopReservation(reject));
   assert(!stand.WithWorkshopReservation(reject));
   book.stands.push_back(&built);
   AHWFieldStand::Reconcile(&book);
   assert(!built.installed&&book.DriveOwners[0].IsEmpty());
   stand.PendingReservation->Commit(&actor);
  }));
  assert(book.HeldDrives.empty()&&book.HeldSeats.empty());
  assert(book.DriveOwners[0]==actor.name&&built.installed&&built.Slot==0);
  assert(!stand.WithWorkshopReservation(reject));
  auto owners=book.DriveOwners;
  book=AHWLogbook{owners};
  built.Slot=-1;
  built.installed=false;
  book.stands.push_back(&built);
  AHWFieldStand::Reconcile(&book);
  assert(built.Slot==0&&built.installed);
  built.Release();
  built.dismantled=true;
  AHWFieldStand::Reconcile(&book);
  built.Release();
  assert(!built.installed&&book.DriveOwners==saved);
  book.stands.clear();
 }
 drill.seat=1;
 AActor portable{2,{"drill"}};
 AHWFieldDrill field{portable.name};
 assert(drill.WithWorkshopReservation([&]{
  book.drills.push_back(&field);
  drill.PendingReservation->Commit(&portable);
 }));
 assert(field.installed&&book.DriveOwners[0]==portable.name&&!stand.WithWorkshopReservation(reject));
 AHWFieldStand stale{&book,{"recalled"},0,true};
 book.stands.push_back(&stale);
 AHWFieldStand::Reconcile(&book);
 assert(!stale.installed&&field.installed&&book.DriveOwners[0]==portable.name);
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
