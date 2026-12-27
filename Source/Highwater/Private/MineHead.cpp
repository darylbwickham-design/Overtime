#include "MineHead.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
#include "WorksCatalog.h"
#include "FGRecipeManager.h"
#include "Registry/ModContentRegistry.h"
#include "Buildables/FGBuildableResourceExtractorBase.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "FGInventoryComponent.h"
#include "Net/UnrealNetwork.h"
#include "TimerManager.h"
#include "UObject/UnrealType.h"

namespace HWMine
{
 constexpr double Reach=2400.;
 // Count the Field Drill's footplate when the cursor is on a ledge at
 // the edge of a deposit. Powered heads still need a centred connection.
 static bool Nearby(FVector Here,FVector Node,bool Portable){
  const double Radius=Portable?750.:450.;
  const double Height=Portable?350.:240.;
  return FMath::Abs(Here.Z-Node.Z)<=Height&&FVector::DistSquared2D(Here,Node)<=Radius*Radius;
 }
 static int32 Debit(const UFGRecipe* Plan,bool Dry)
 {
  const auto& Goods=Plan->GetProducts();
  if(Dry)return Goods.Num()==1&&Plan->GetIngredients().IsEmpty()?Goods[0].Amount:0;
  if(Goods.Num()!=2||Goods[0].Amount<=0||Goods[1].Amount<=0)return 0;
  return Goods[0].Amount+Goods[1].Amount;
 }
 static bool Enough(AFGResourceNode* Node,int32 Amount)
 {
  if(!Node->HasAnyResources())return false;
  if(Node->GetResourceAmount()==RA_Infinite)return true;
  // The SDK exposes formatted text but no numeric getter for a finite
  // node. Never drain a short last batch that could not produce its ore.
  const auto* Left=FindFProperty<FIntProperty>(Node->GetClass(),TEXT("mResourcesLeft"));
  return Left&&Left->GetPropertyValue_InContainer(Node)>=Amount;
 }
 static bool HasStockExtractor(AFGResourceNode* Node)
 {
  for(TActorIterator<AFGBuildableResourceExtractorBase> It(Node->GetWorld());It;++It)
   if(!It->GetIsDismantled()&&It->GetExtractableResource().GetObject()==Node)return true;
  return false;
 }
}

void AHWMineHeadBase::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
 Super::GetLifetimeReplicatedProps(OutLifetimeProps);
 DOREPLIFETIME(AHWMineHeadBase,HeadGrade);
}
void AHWMineHeadBase::ApplyGrade()
{
 mManufacturingSpeed=NodeFactor()*(IsA<AHWGridDrill>()?1.5f:1.f);
}
int32 AHWMineHeadBase::ReservedOre() const
{
 return FPlatformAtomics::AtomicRead(&ChargeInDrill);
}
FString AHWMineHeadBase::MineStatus() const
{
 if(IsA<AHWCompactDrill>()&&!HeadGrade)return TEXT("Place the drill on an unlocked ore node.");
 if(!GetCurrentRecipe())return TEXT("Select the ore under the drill.");
 if(!HeadGrade)return TEXT("No free matching node within 24 m. Check the ore and clear other miners.");
 const TCHAR* Grade=HeadGrade==1?TEXT("Impure"):HeadGrade==4?TEXT("Pure"):TEXT("Normal");
 return FString::Printf(TEXT("%s node connected   %.0f ore/min at 100%%"),Grade,(IsA<AHWFieldDrill>()?40.f:IsA<AHWGridDrill>()?60.f:180.f)*NodeFactor());
}
void AHWMineHeadBase::BeginPlay()
{
 Super::BeginPlay();
 if(!HasAuthority())return;
 mCurrentRecipeChanged.AddUniqueDynamic(this,&AHWMineHeadBase::JobChanged);
 GetWorldTimerManager().SetTimer(ServiceHandle,this,&AHWMineHeadBase::ServiceDrill,.25f,true,.5f);
}
void AHWMineHeadBase::EndPlay(const EEndPlayReason::Type Reason)
{
 StopDrill();
 Super::EndPlay(Reason);
}
void AHWMineHeadBase::Dismantle_Implementation()
{
 StopDrill();
 Super::Dismantle_Implementation();
}
void AHWMineHeadBase::StopDrill()
{
 if(!HasAuthority())return;
 GetWorldTimerManager().ClearTimer(ServiceHandle);
 mCurrentRecipeChanged.RemoveDynamic(this,&AHWMineHeadBase::JobChanged);
 ReleaseDrill(false);
}
void AHWMineHeadBase::ReleaseDrill(bool Forget)
{
 HeadGrade=0;
 ApplyGrade();
 auto* Former=OreNode.Get();
 OreNode.Reset();
 if(!IsA<AHWFieldDrill>()&&IsValid(Former)&&Former->IsOccupied()&&!HWMine::HasStockExtractor(Former))
  Former->SetIsOccupied(false);
 if(Forget){
  HasSeam=false;
  BoreJob=nullptr;
  FPlatformAtomics::InterlockedExchange(&ChargeInDrill,0);
 }
 ScanAfter=0.;
}
void AHWMineHeadBase::JobChanged(TSubclassOf<UFGRecipe> Job)
{
 if(IsInGameThread()&&HasAuthority()&&BoreJob!=Job)ReleaseDrill(true);
}
AFGResourceNode* AHWMineHeadBase::SelectSeam(UClass* Kind,int32 Charge) const
{
 const FVector Here=GetActorLocation();
 AFGResourceNode* Best=nullptr;
 double Limit=HWMine::Reach*HWMine::Reach;
 for(TActorIterator<AFGResourceNode> It(GetWorld());It;++It){
  auto* N=*It;
  const double D=FVector::DistSquared(Here,N->GetActorLocation());
  if(IsA<AHWCompactDrill>()&&!HWMine::Nearby(Here,N->GetActorLocation(),IsA<AHWFieldDrill>()))continue;
  if(D>Limit||N->GetResourceClass().Get()!=Kind||(!IsA<AHWFieldDrill>()&&N->IsOccupied())||
     !N->CanBecomeOccupied()||!N->CanPlaceResourceExtractor())continue;
  if(HasSeam&&!N->GetActorLocation().Equals(SeamLocation,2.))continue;
  if(!ReservedOre()&&!HWMine::Enough(N,Charge))continue;
  // When loading several heads, a waiting head must not steal the seam
  // of a saved neighbour whose first service timer has not fired yet.
  if(IsA<AHWFieldDrill>()){Best=N;Limit=D;continue;}
  bool Taken=false;
  for(TActorIterator<AHWMineHeadBase> Other(GetWorld());Other;++Other){
   if(*Other==this||Other->IsA<AHWFieldDrill>()||Other->GetIsDismantled()||!Other->HasSeam)continue;
   if(Other->SeamLocation.Equals(N->GetActorLocation(),2.)&&
      (!HasSeam||Other->BoundOreNode()==N||Other->GetName()<GetName())){Taken=true;break;}
  }
  if(Taken||HWMine::HasStockExtractor(N))continue;
  if(!Best||D<Limit||N->GetName()<Best->GetName()){Best=N;Limit=D;}
 }
 return Best;
}
void AHWMineHeadBase::ServiceDrill()
{
 if(!HasAuthority()||GetIsDismantled()||GetIsPendingDismantleRemoval())return;
 if(auto* Compact=Cast<AHWCompactDrill>(this)){
  if(!OreNode.IsValid()&&GetWorld()->GetTimeSeconds()>=ScanAfter){
   Compact->DetectOre();
   if(!GetCurrentRecipe()){ScanAfter=GetWorld()->GetTimeSeconds()+2.;return;}
  }
 }
 const auto Job=GetCurrentRecipe();
 if(Job!=BoreJob){ReleaseDrill(true);BoreJob=Job;}
 if(!Job)return;
 const auto* Recipe=Job->GetDefaultObject<UFGRecipe>();
 const bool Dry=IsA<AHWCompactDrill>();
 const int32 Amount=HWMine::Debit(Recipe,Dry);
 if(Amount<=0)return;
 if(IsA<AHWFieldDrill>()&&!Factory_HasPower()){
  if(OreNode.IsValid())ReleaseDrill(false);
  return;
 }
 auto* Kind=Recipe->GetProducts()[0].ItemClass.Get();
 auto* N=OreNode.Get();
 if(!N||N->GetResourceClass().Get()!=Kind||(!IsA<AHWFieldDrill>()&&!N->IsOccupied())||
    FVector::DistSquared(N->GetActorLocation(),GetActorLocation())>HWMine::Reach*HWMine::Reach){
  if(N||HeadGrade)ReleaseDrill(false);
  const double Now=GetWorld()->GetTimeSeconds();
  if(Now<ScanAfter)return;
  ScanAfter=Now+1.25;
  N=SelectSeam(Kind,Amount);
  if(!N)return;
  if(!IsA<AHWFieldDrill>()){
   N->SetIsOccupied(true);
   if(!N->IsOccupied())return;
  }
  OreNode=N;HasSeam=true;SeamLocation=N->GetActorLocation();
  HeadGrade=N->GetResourcePurity()==RP_Pure?4:N->GetResourcePurity()==RP_Inpure?1:2;
  ApplyGrade();
  ForceNetUpdate();
 }
 // A one-item cycle can finish between service ticks. On an infinite seam
 // each portable drill may pay for one more item while the first is in flight.
 // Never take extra ore from a finite deposit or reserve another tool batch.
 const bool BufferNext=IsA<AHWFieldDrill>()&&Amount==1&&N->GetResourceAmount()==RA_Infinite;
 const int32 Pending=ReservedOre();
 if(Pending>0&&(!BufferNext||Pending>=2))return;
 if(!HWMine::Enough(N,Amount)){ReleaseDrill(true);return;}
 if(!HasPower()||IsProductionPaused()||(!Dry&&!mInputInventory)||!mOutputInventory)return;
 for(const auto& Cost:Recipe->GetIngredients())
  if(mInputInventory->GetNumItems(Cost.ItemClass)<Cost.Amount)return;
 TArray<FInventoryStack> Result;
 for(const auto& Part:Recipe->GetProducts())Result.Emplace(Part.Amount+Pending,Part.ItemClass);
 if(!mOutputInventory->HasEnoughSpaceForStacks(Result))return;
 // Only this server-side game-thread routine can extract ore. The factory
 // thread consumes paid batches without touching the node or the world.
 const int32 Mined=N->ExtractResource(Amount);
 if(Mined>=Amount)FPlatformAtomics::InterlockedAdd(&ChargeInDrill,Amount);
 else ReleaseDrill(true);
}
bool AHWMineHeadBase::HasCharge() const
{
 return HeadGrade!=0&&BoreJob&&BoreJob==GetCurrentRecipe()&&ReservedOre()>0;
}
bool AHWMineHeadBase::CanProduce_Implementation() const
{
 return HasCharge()&&Super::CanProduce_Implementation();
}
void AHWMineHeadBase::Factory_TickProducing(float DeltaSeconds)
{
 if(!HasCharge())return;
 // The shortest compact cycle is 0.5 s on a pure powered node.
 Super::Factory_TickProducing(FMath::Min(DeltaSeconds,.5f));
}
void AHWMineHeadBase::Factory_ProductionCycleCompleted(float Rate)
{
 // Use the manufacturer's actual completion event. Progress can wrap
 // between samples and the game thread may refill the buffer concurrently.
 if(IsA<AHWFieldDrill>()){
  for(int32 Paid=ReservedOre();Paid>0;Paid=ReservedOre())
   if(FPlatformAtomics::InterlockedCompareExchange(&ChargeInDrill,Paid-1,Paid)==Paid)break;
 }else{
  FPlatformAtomics::InterlockedExchange(&ChargeInDrill,0);
 }
 Super::Factory_ProductionCycleCompleted(Rate);
}

namespace HWMine
{
 constexpr const TCHAR* DrillHelp=TEXT("Place on or beside an unlocked ore node, within 7.5 m of its centre. Uses one shared drive. Collect ore by hand. Stops when full. 20 / 40 / 80 per minute by purity.");
 constexpr const TCHAR* GridHelp=TEXT("Snaps to the centre of a free ore node. Rotate to aim the conveyor output. Requires 5 MW. 30 / 60 / 120 per minute by purity.");
 struct FFieldJob {int32 Gate;UClass* Plan;UClass* Ore;const TCHAR* Title;};
 static const TArray<FFieldJob>& Jobs()
 {
  static const TArray<FFieldJob> List={
   {1,UHWDrillSiderite::StaticClass(),UHWPartSiderite::StaticClass(),TEXT("Drill Siderite")},
   {1,UHWDrillChalcopyrite::StaticClass(),UHWPartChalcopyrite::StaticClass(),TEXT("Drill Chalcopyrite")},
   {1,UHWDrillMarl::StaticClass(),UHWPartMarl::StaticClass(),TEXT("Drill Chalk")},
   {9,UHWDrillShale::StaticClass(),UHWPartShale::StaticClass(),TEXT("Drill Bituminous Coal")},
   {6,UHWDrillQuartzite::StaticClass(),UHWPartQuartzite::StaticClass(),TEXT("Drill Quartzite")},
   {6,UHWDrillBrimstone::StaticClass(),UHWPartBrimstone::StaticClass(),TEXT("Drill Native Sulfur")},
   {6,UHWDrillAuriferite::StaticClass(),UHWPartAuriferite::StaticClass(),TEXT("Drill Calaverite")},
   {6,UHWDrillBreccia::StaticClass(),UHWPartBreccia::StaticClass(),TEXT("Drill Fluorite")},
   {18,UHWDrillLaterite::StaticClass(),UHWPartLaterite::StaticClass(),TEXT("Drill Laterite")},
   {22,UHWDrillVeinstone::StaticClass(),UHWPartVeinstone::StaticClass(),TEXT("Drill Uraninite")},
  };
  return List;
 }
 static bool PrepareDrill()
 {
  if(!GetDefault<UHWPlaceFieldDrill>()->GetProducts().IsEmpty())return true;
  auto* Gun=LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Equipment/BuildGun/BP_BuildGun.BP_BuildGun_C"));
  if(!Gun)return false;
  GetMutableDefault<UHWBuildFieldDrill>()->Setup(AHWFieldDrill::StaticClass(),TEXT("FieldDrill"),TEXT("Field Drill"),DrillHelp,1,UHWSectionExtraction::StaticClass(),false);
  GetMutableDefault<UHWPlaceFieldDrill>()->Setup(TEXT("Field Drill"),{},{FItemAmount(UHWBuildFieldDrill::StaticClass(),1)},1,Gun);
  GetMutableDefault<UHWBuildGridDrill>()->Setup(AHWGridDrill::StaticClass(),TEXT("GridDrill"),TEXT("Powered Miner"),GridHelp,2,UHWSectionExtraction::StaticClass(),false);
  GetMutableDefault<UHWPlaceGridDrill>()->Setup(TEXT("Powered Miner"),{{UHWPartSheet::StaticClass(),6},{UHWPartRivets::StaticClass(),12},{UHWProductWire::StaticClass(),8}},{{UHWBuildGridDrill::StaticClass(),1}},1,Gun);
  for(const auto& Entry:Jobs())
   Entry.Plan->GetDefaultObject<UHWPlan>()->Setup(Entry.Title,{},{FItemAmount(Entry.Ore,1)},1.5f,AHWFieldDrill::StaticClass(),nullptr,AHWGridDrill::StaticClass());
  return true;
 }
}
void HWRegisterDrillRecipes(UModContentRegistry* Registry)
{
 // Saved producers validate their recipe during PostLoadGame. Register the
 // definitions before that check. HWFieldDrillPlans still controls unlocks.
 if(!HWMine::PrepareDrill())return;
 Registry->RegisterRecipe(TEXT("Highwater"),UHWPlaceFieldDrill::StaticClass());
 Registry->RegisterRecipe(TEXT("Highwater"),UHWPlaceGridDrill::StaticClass());
 for(const auto& Job:HWMine::Jobs())Registry->RegisterRecipe(TEXT("Highwater"),Job.Plan);
}
// One entry per unlocked ore, even when multiple nodes have the same grade.
static FPlans HWLocalOres(UWorld* W,FVector Here,bool Portable,const AFGResourceNode* Own)
{
 FPlans List;
 auto* RM=W?AFGRecipeManager::Get(W):nullptr;
 if(!RM)return List;
 double Best=DBL_MAX;
 for(TActorIterator<AFGResourceNode> It(W);It;++It){
  auto* N=*It;
  if(!HWMine::Nearby(Here,N->GetActorLocation(),Portable)||!N->CanPlaceResourceExtractor()||
     !N->CanBecomeOccupied()||!N->HasAnyResources()||(!Portable&&N!=Own&&N->IsOccupied()))continue;
  for(const auto& Entry:HWMine::Jobs()){
   if(N->GetResourceClass().Get()!=Entry.Ore||!RM->GetAllAvailableRecipes().Contains(Entry.Plan))continue;
   List.AddUnique(Entry.Plan);
   const double D=FVector::DistSquared(Here,N->GetActorLocation());
   if(D<Best){Best=D;List.Swap(0,List.IndexOfByKey(Entry.Plan));}
   break;
  }
 }
 return List;
}
// Use the same extraction socket for aim assistance, locked holograms and
// construction. Never move an existing miner when it is restored from a save.
AFGResourceNode* HWPoweredNode(UWorld* W,FVector At,AFGResourceNode* Direct)
{
 if(!W)return nullptr;
 auto* RM=AFGRecipeManager::Get(W);
 if(!RM)return nullptr;
 auto Open=[&](AFGResourceNode* Node){
  if(!IsValid(Node)||Node->IsOccupied()||!Node->CanBecomeOccupied()||
     !Node->CanPlaceResourceExtractor()||!Node->HasAnyResources())return false;
  for(const auto& Job:HWMine::Jobs())
   if(Job.Ore==Node->GetResourceClass().Get()&&RM->GetAllAvailableRecipes().Contains(Job.Plan))return true;
  return false;
 };
 if(Direct)return Open(Direct)?Direct:nullptr;
 AFGResourceNode* Best=nullptr;
 double Distance=DBL_MAX;
 for(TActorIterator<AFGResourceNode> It(W);It;++It){
  auto* Node=*It;
  if(!HWMine::Nearby(At,Node->GetActorLocation(),true))continue;
  const double D=FVector::DistSquared(At,Node->GetPlacementLocation(Node->GetActorLocation()));
  if(D<Distance&&Open(Node)){Best=Node;Distance=D;}
 }
 return Best;
}
bool HWDrillSite(UWorld* W,FVector At,bool Portable){
 if(Portable)return !HWLocalOres(W,At,true,nullptr).IsEmpty();
 auto* Node=HWPoweredNode(W,At,nullptr);
 return Node&&At.Equals(Node->GetPlacementLocation(Node->GetActorLocation()),2.)&&
        HWMine::Nearby(At,Node->GetActorLocation(),false);
}
void HWFilterDrillRecipes(const AFGBuildableManufacturer* Machine,FPlans& Recipes)
{
 if(auto* Drill=Cast<AHWCompactDrill>(Machine)){
  auto Choices=HWLocalOres(Drill->GetWorld(),Drill->GetActorLocation(),Drill->IsA<AHWFieldDrill>(),Drill->BoundOreNode());
  Recipes.Reset();
  if(Choices.Num()>1)Recipes=MoveTemp(Choices);
 }
}
void AHWCompactDrill::DetectOre()
{
 auto Choices=HWLocalOres(GetWorld(),GetActorLocation(),IsA<AHWFieldDrill>(),BoundOreNode());
 if(Choices.IsEmpty()||Choices.Contains(GetCurrentRecipe()))return;
 if(mOutputInventory&&!mOutputInventory->IsEmpty())return;
 SetRecipe(Choices[0]);
}
extern int HWTraining(UWorld* World);
void HWFieldDrillPlans(UWorld* World,int Order)
{
 if(!World||!HWMine::PrepareDrill()||World->GetNetMode()==NM_Client)return;
 auto* RM=AFGRecipeManager::Get(World);
 if(!RM)return;
 const auto& Available=RM->GetAllAvailableRecipes();
 TArray<TSubclassOf<UFGRecipe>> Retired;
 auto Grant=[&](UClass* Plan,int Gate){
  if(Available.Contains(Plan)){
   if(Order<Gate)Retired.Add(Plan);
  }else if(Order>=Gate){
   if(Plan==UHWPlaceFieldDrill::StaticClass())RM->AddAvailableItemDescriptor(UHWBuildFieldDrill::StaticClass());
   RM->AddAvailableRecipe(Plan);
  }
 };
 Grant(UHWPlaceFieldDrill::StaticClass(),1);
 const int Course=HWTraining(World);
 Grant(UHWPlaceGridDrill::StaticClass(),Course>=4?1:MAX_int32);
 for(const auto& Job:HWMine::Jobs()){
  const int Required=Job.Plan==UHWDrillChalcopyrite::StaticClass()?4:Job.Plan==UHWDrillMarl::StaticClass()?5:0;
  Grant(Job.Plan,Course>=Required?Job.Gate:MAX_int32);
 }
 if(Retired.Num())RM->RemoveAvailableRecipes(Retired);
}

AHWCompactDrill::AHWCompactDrill()
{
 const bool Powered=IsA<AHWGridDrill>();
 InitWorks(Powered?TEXT("GridDrill"):TEXT("FieldDrill"),Powered?TEXT("Powered Miner"):TEXT("Field Drill"),Powered?HWMine::GridHelp:HWMine::DrillHelp,504,468,470,Powered?5:0,0,Powered?1:0,0,0);
 auto Part=[this](const TCHAR* Label,const TCHAR* Key,FVector Offset){
  auto* C=CreateDefaultSubobject<UStaticMeshComponent>(FName(Label));
  C->SetupAttachment(GetRootComponent());
  C->SetMobility(EComponentMobility::Movable);
  C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
  C->SetGenerateOverlapEvents(false);
  C->SetCanEverAffectNavigation(false);
  ConstructorHelpers::FObjectFinder<UStaticMesh> Mesh(*FString::Printf(TEXT("/Highwater/Works/SM_%s.SM_%s"),Key,Key));
  C->SetStaticMesh(Mesh.Object);
  C->SetRelativeLocation(Offset);
  return C;
 };
 Auger=Part(TEXT("CuttingFlight"),TEXT("FieldAuger"),FVector(-102,0,0));
 Cartridge=Part(TEXT("PortableDrive"),TEXT("FieldMotor"),FVector(57,-158,120));
 Cartridge->SetVisibility(Powered);
 mCanChangePotential=false;
 mCanChangeProductionBoost=false;
 if(!Powered)OverridePowerConsumption(false);
}
void AHWCompactDrill::BeginPlay()
{
 HWMine::PrepareDrill();
 Super::BeginPlay();
 if(GetNetMode()!=NM_DedicatedServer)GetWorldTimerManager().SetTimer(DrillTimer,this,&AHWCompactDrill::SpinDrill,1.f/30.f,true);
 if(!HasAuthority())return;
 if(mInputInventory&&mInputInventory->GetSizeLinear()<1)mInputInventory->Resize(1);
 if(mOutputInventory&&mOutputInventory->GetSizeLinear()<1)mOutputInventory->Resize(1);
 mCurrentRecipeChanged.AddUniqueDynamic(this,&AHWCompactDrill::SyncOreOutput);
 DetectOre();
 SyncOreOutput(GetCurrentRecipe());
}
void AHWCompactDrill::SyncOreOutput(TSubclassOf<UFGRecipe> Recipe)
{
 auto* Output=GetOutputInventory();
 if(!HasAuthority()||!Recipe||!Output||Output->GetSizeLinear()<1)return;
 const auto& Products=Recipe.GetDefaultObject()->GetProducts();
 if(Products.Num()==1&&Products[0].ItemClass&&Output->GetAllowedItemOnIndex(0)!=Products[0].ItemClass)
  Output->SetAllowedItemOnIndex(0,Products[0].ItemClass);
}
void AHWFieldDrill::BeginPlay()
{
 Super::BeginPlay();
 SyncDrive();
 if(HasAuthority())AHWFieldStand::Reconcile(GetWorld());
}
void AHWCompactDrill::ShowCartridge(bool Visible){if(Cartridge)Cartridge->SetVisibility(Visible);}
void AHWFieldDrill::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
 Super::GetLifetimeReplicatedProps(OutLifetimeProps);
 DOREPLIFETIME(AHWFieldDrill,bHasDrive);
}
void AHWFieldDrill::SyncDrive(){Drive.Store(bHasDrive);ShowCartridge(bHasDrive);}
void AHWCompactDrill::SpinDrill()
{
 if(!WasRecentlyRendered(.35f)||!IsProducing())return;
 const double Turn=2.*PI*FMath::Clamp(double(GetProductionProgress()),0.,1.);
 Auger->SetRelativeLocationAndRotation(FVector(-102,0,6.*(FMath::Cos(Turn)-1.)),FQuat(FVector::UpVector,-Turn*4.));
}
void AHWFieldDrill::SetDrive(bool Enabled)
{
 if(bHasDrive==Enabled)return;
 bHasDrive=Enabled;
 SyncDrive();
 ForceNetUpdate();
}
void AHWFieldDrill::ReserveDrive(AHWLogbook* Book,int32 Limit)
{
 if(Retired||IsActorBeingDestroyed()||GetIsDismantled()||GetIsPendingDismantleRemoval())return;
 auto& Pool=Book->DriveOwners;
 const FString Name=GetName();
 int32 Slot=Pool.IndexOfByKey(Name);
 if(Slot<0){
  Slot=Pool.IndexOfByPredicate([](const FString& Id){return Id.IsEmpty();});
  if(Slot>=0&&Slot<Limit)Pool[Slot]=Name;
 }
 SetDrive(Slot>=0&&Slot<Limit);
}
void AHWFieldDrill::ReturnDrive()
{
 if(!HasAuthority()||Retired)return;
 Retired=true;
 SetDrive(false);
 for(TActorIterator<AHWLogbook> It(GetWorld());It;++It)
  if(auto* OwnerName=It->DriveOwners.FindByKey(GetName()))OwnerName->Reset();
}
void AHWFieldDrill::Dismantle_Implementation()
{
 ReturnDrive();
 Super::Dismantle_Implementation();
}
void AHWFieldDrill::EndPlay(const EEndPlayReason::Type Reason)
{
 if(Reason==EEndPlayReason::Destroyed)ReturnDrive();
 Super::EndPlay(Reason);
}
void AHWCompactDrill::EndPlay(const EEndPlayReason::Type Reason)
{
 GetWorldTimerManager().ClearTimer(DrillTimer);
 mCurrentRecipeChanged.RemoveDynamic(this,&AHWCompactDrill::SyncOreOutput);
 Super::EndPlay(Reason);
}
