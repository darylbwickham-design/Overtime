#include "MineHead.h"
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
 static int32 Debit(const UFGRecipe* Plan)
 {
  const auto& Goods=Plan->GetProducts();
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
 mManufacturingSpeed=NodeFactor();
}
int32 AHWMineHeadBase::ReservedOre() const
{
 return FPlatformAtomics::AtomicRead(&ChargeInDrill);
}
FString AHWMineHeadBase::MineStatus() const
{
 if(!GetCurrentRecipe())return TEXT("Select the ore under the drill.");
 if(!HeadGrade)return TEXT("No free matching node within 24 m. Check the ore and clear other miners.");
 const TCHAR* Grade=HeadGrade==1?TEXT("Impure"):HeadGrade==4?TEXT("Pure"):TEXT("Normal");
 return FString::Printf(TEXT("%s node connected   %.0f ore/min at 100%%"),Grade,180.f*NodeFactor());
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
 if(IsValid(Former)&&Former->IsOccupied()&&!HWMine::HasStockExtractor(Former))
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
  if(D>Limit||N->GetResourceClass().Get()!=Kind||N->IsOccupied()||
     !N->CanBecomeOccupied()||!N->CanPlaceResourceExtractor())continue;
  if(HasSeam&&!N->GetActorLocation().Equals(SeamLocation,2.))continue;
  if(!ReservedOre()&&!HWMine::Enough(N,Charge))continue;
  // When loading several heads, a waiting head must not steal the seam
  // of a saved neighbour whose first service timer has not fired yet.
  bool Taken=false;
  for(TActorIterator<AHWMineHeadBase> Other(GetWorld());Other;++Other){
   if(*Other==this||Other->GetIsDismantled()||!Other->HasSeam)continue;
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
 const auto Job=GetCurrentRecipe();
 if(Job!=BoreJob){ReleaseDrill(true);BoreJob=Job;}
 if(!Job)return;
 const auto* Recipe=Job->GetDefaultObject<UFGRecipe>();
 const int32 Amount=HWMine::Debit(Recipe);
 if(Amount<=0)return;
 auto* Kind=Recipe->GetProducts()[0].ItemClass.Get();
 auto* N=OreNode.Get();
 if(!N||N->GetResourceClass().Get()!=Kind||!N->IsOccupied()||
    FVector::DistSquared(N->GetActorLocation(),GetActorLocation())>HWMine::Reach*HWMine::Reach){
  if(N||HeadGrade)ReleaseDrill(false);
  const double Now=GetWorld()->GetTimeSeconds();
  if(Now<ScanAfter)return;
  ScanAfter=Now+1.25;
  N=SelectSeam(Kind,Amount);
  if(!N)return;
  N->SetIsOccupied(true);
  if(!N->IsOccupied())return;
  OreNode=N;HasSeam=true;SeamLocation=N->GetActorLocation();
  HeadGrade=N->GetResourcePurity()==RP_Pure?4:N->GetResourcePurity()==RP_Inpure?1:2;
  ApplyGrade();
  ForceNetUpdate();
 }
 if(ReservedOre()>0)return;
 if(!HWMine::Enough(N,Amount)){ReleaseDrill(true);return;}
 if(!HasPower()||IsProductionPaused()||!mInputInventory||!mOutputInventory)return;
 for(const auto& Cost:Recipe->GetIngredients())
  if(mInputInventory->GetNumItems(Cost.ItemClass)<Cost.Amount)return;
 TArray<FInventoryStack> Result;
 for(const auto& Part:Recipe->GetProducts())Result.Emplace(Part.Amount,Part.ItemClass);
 if(!mOutputInventory->HasEnoughSpaceForStacks(Result))return;
 // Only this server-side game-thread routine can extract ore. The factory
 // thread can finish one paid batch but cannot touch the node or the world.
 const int32 Mined=N->ExtractResource(Amount);
 if(Mined>=Amount)FPlatformAtomics::InterlockedExchange(&ChargeInDrill,Amount);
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
 const float Before=mCurrentManufacturingProgress;
 // A long frame must not permit two completions on a single debit. The
 // shortest permitted batch at a pure seam and 250% potential is 2.4 s.
 Super::Factory_TickProducing(FMath::Min(DeltaSeconds,.5f));
 if(mCurrentManufacturingProgress<Before||mCurrentManufacturingProgress>=1.f)
  FPlatformAtomics::InterlockedExchange(&ChargeInDrill,0);
}
