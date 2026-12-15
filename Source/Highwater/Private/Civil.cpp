#include "Civil.h"
#include "Algo/MinElement.h"
#include "Works.h"
#include "RopeBase.h"
#include "Buildables/FGBuildableFoundation.h"
#include "Buildables/FGBuildableRailroadStation.h"
#include "Buildables/FGBuildableStorage.h"
#include "Buildables/FGBuildableWalkway.h"
#include "Engine/GameViewportClient.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "Equipment/FGBuildGun.h"
#include "Equipment/FGBuildGunBuild.h"
#include "FGCharacterPlayer.h"
#include "FGInventoryComponent.h"
#include "FGLightweightBuildableSubsystem.h"
#include "GameFramework/PlayerController.h"
#include "Hologram/FGHologram.h"
#include "InputCoreTypes.h"
#include "Styling/CoreStyle.h"
#include "TimerManager.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SScaleBox.h"
#include "Widgets/SOverlay.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"

namespace HWCivil
{
 constexpr double Radius=4000.,MarkDistance=1200.,FreightRadius=3200.;
 constexpr int32 MaxStores=128;
 bool Local(UWorld* W)
 {
  // Never service a remote player or a shared game. This also guards a
  // previously single-player save opened on a server.
  return W && W->IsGameWorld() && W->GetNetMode()==NM_Standalone;
 }
 bool Placed(AFGBuildable* A)
 {
  return IsValid(A)&&!A->IsActorBeingDestroyed()&&!A->GetIsDismantled()&&
         !A->IsAboutToBeDismantled()&&!A->IsBuildableInsideBlueprintDesigner();
 }
 bool Container(AFGBuildableStorage* B)
 {
  if(!Placed(B))return false;
  const FName Kind=B->GetClass()->GetFName();
  return Kind==TEXT("Build_StorageContainerMk1_C")||Kind==TEXT("Build_StorageContainerMk2_C");
 }
 struct FDepot
 {
  AFGBuildableStorage* Bin;
  FVector Position;
  double Distance;
  int32 Level=1;
  bool Slab=false,Walk=false;
 };

 // Foundations and walkways are usually lightweight instances. Their actors
 // can be entirely absent while the player is standing on them. Query the
 // instance records once on demand, with no conversion or world modification.
 void Survey(UWorld* W,TArray<FDepot>& Depots)
 {
  if(Depots.IsEmpty())return;
  auto Inspect=[&Depots](const FVector& Point,bool Walk)
  {
   for(auto& D:Depots)
   {
    if((Walk?D.Walk:D.Slab)||FMath::Abs(Point.Z-D.Position.Z)>400.)continue;
    if(FVector::DistSquared2D(Point,D.Position)>FMath::Square(Walk?1200.:600.))continue;
    if(Walk)D.Walk=true;
    else D.Slab=true;
   }
  };
  if(auto* LW=AFGLightweightBuildableSubsystem::Get(W))
  {
   for(const auto& Group:LW->GetAllLightweightBuildableInstances())
   {
    UClass* Type=Group.Key.Get();
    if(!Type)continue;
    const bool Walk=Type->IsChildOf(AFGBuildableWalkway::StaticClass())||Type->GetName().StartsWith(TEXT("Build_Catwalk"));
    if(!Walk&&!Type->IsChildOf(AFGBuildableFoundation::StaticClass()))continue;
    for(const auto& Instance:Group.Value)if(Instance.IsValid())Inspect(Instance.Transform.GetLocation(),Walk);
   }
  }
  // Also handle freshly placed structures and the actor-backed variants.
  for(TActorIterator<AFGBuildableFoundation> It(W);It;++It)if(Placed(*It))Inspect(It->GetActorLocation(),false);
  for(TActorIterator<AFGBuildableWalkway> It(W);It;++It)if(Placed(*It))Inspect(It->GetActorLocation(),true);
  bool Ready=false;
  for(FDepot& D:Depots)
  {
   D.Level=D.Slab?(D.Walk?4:2):1;
   if(D.Level==4){
    if(HWRope::LinkedNear(W,D.Position,FreightRadius))D.Level=8;
    else Ready=true;
   }
  }
  if(Ready)for(TActorIterator<AFGBuildableRailroadStation> It(W);It;++It)
  {
   if(!Placed(*It))continue;
   for(auto& D:Depots)if(D.Level==4&&FVector::DistSquared(D.Position,It->GetActorLocation())<=FMath::Square(FreightRadius))D.Level=8;
  }
 }

 // Only accept anonymous construction solids. A tool, an equipment state,
 // and any radioactive stack are left in the container.
 bool Solid(TSubclassOf<UFGItemDescriptor> Kind)
 {
  return Kind&&UFGItemDescriptor::GetForm(Kind)==EResourceForm::RF_SOLID
             &&UFGItemDescriptor::GetRadioactiveDecay(Kind)<=0.f;
 }

 // Run synchronously on the standalone game thread. Use the native stack and
 // slot operations. Fill matching partial stacks before opening a new slot.
 // The inventory accepts an exact number, even when the pack is nearly full.
 int32 Move(UFGInventoryComponent* From,UFGInventoryComponent* To,TSubclassOf<UFGItemDescriptor> Kind,int32 Wanted)
 {
  if(!IsInGameThread()||Wanted<=0||!IsValid(From)||!IsValid(To)||From==To||
     From->IsLocked()||To->IsLocked()||!From->GetCanBeRearranged()||!To->GetCanBeRearranged())return 0;
  int32 Moved=0;
  for(int32 Src=0;Src<From->GetSizeLinear()&&Moved<Wanted;++Src)
  {
   FInventoryStack Available;
   if(!From->GetStackFromIndex(Src,Available)||!Available.HasItems()||
      Available.Item.GetItemClass()!=Kind||Available.Item.HasState())continue;
   for(int32 Pass=0;Pass<2&&Moved<Wanted&&Available.NumItems>0;++Pass)
   {
    for(int32 Dst=0;Dst<To->GetSizeLinear()&&Moved<Wanted&&Available.NumItems>0;++Dst)
    {
     FInventoryStack Prior;
     if(!To->GetStackFromIndex(Dst,Prior)||Prior.HasItems()!=(Pass==0))continue;
     if(Prior.HasItems()&&(Prior.Item.GetItemClass()!=Kind||Prior.Item.HasState()))continue;
     if(!To->IsItemAllowed(Kind,Dst))continue;
     const int32 Space=To->GetSlotSize(Dst,Kind)-(Prior.HasItems()?Prior.NumItems:0);
     const int32 Count=FMath::Min3(Wanted-Moved,Available.NumItems,Space);
     if(Count<=0)continue;
     if(!IsValid(From)||!IsValid(To)||From->IsLocked()||To->IsLocked())return Moved;
     const int32 Accepted=To->AddStackToIndex(Dst,FInventoryStack(Count,Kind),true,From);
     if(!Accepted)continue;
     // Inventory delegates are synchronous. If somebody locked the source
     // or changed its slot, roll back only what this transaction credited.
     FInventoryStack Check;
     if(!IsValid(From)||From->IsLocked()||!From->GetStackFromIndex(Src,Check)||
        Check.Item.GetItemClass()!=Kind||Check.Item.HasState()||Check.NumItems<Accepted)
     {
      To->RemoveFromIndex(Dst,Accepted,From);
      return Moved;
     }
     From->RemoveFromIndex(Src,Accepted,To);
     Moved+=Accepted;
     Available.NumItems=Check.NumItems-Accepted;
    }
   }
  }
  return Moved;
 }

 void Start(UWorld* W)
 {
  if(!Local(W))return;
  FTimerHandle Wait;
  W->GetTimerManager().SetTimer(Wait,FTimerDelegate::CreateWeakLambda(W,[W](){
   if(auto* Ledger=AHWStockyard::Get(W))Ledger->BeginPolling();
  }),2.5f,false);
 }
}

AHWStockyard::AHWStockyard()
{
 SetActorHiddenInGame(true);
 SetActorEnableCollision(false);
 bReplicates=false;
 PrimaryActorTick.bCanEverTick=false;
}
AHWStockyard* AHWStockyard::Get(UWorld* W)
{
 if(!HWCivil::Local(W))return nullptr;
 for(TActorIterator<AHWStockyard> It(W);It;++It)return *It;
 return W->SpawnActor<AHWStockyard>();
}
void AHWStockyard::Prune()
{
 Stores.RemoveAll([](const TObjectPtr<AFGBuildableStorage>& Bin){return !HWCivil::Container(Bin.Get());});
 if(Lots!=1&&Lots!=2&&Lots!=4&&Lots!=8)Lots=1;
}
void AHWStockyard::GatherDependencies_Implementation(TArray<UObject*>& Out)
{
 for(auto& Bin:Stores)if(HWCivil::Container(Bin.Get()))Out.AddUnique(Bin.Get());
}
void AHWStockyard::PreSaveGame_Implementation(int32,int32)
{
 Prune();
}
void AHWStockyard::BeginPolling()
{
 Prune();
 GetWorldTimerManager().SetTimer(PollTimer,this,&AHWStockyard::Poll,.035f,true);
}
void AHWStockyard::EndPlay(const EEndPlayReason::Type Reason)
{
 GetWorldTimerManager().ClearTimer(PollTimer);
 GetWorldTimerManager().ClearTimer(MessageTimer);
 Hide();
 Super::EndPlay(Reason);
}
bool AHWStockyard::IsMarked(AFGBuildableStorage* Bin) const
{
 return HWCivil::Container(Bin)&&Stores.Contains(Bin);
}
bool AHWStockyard::Toggle(AFGBuildableStorage* Bin)
{
 if(!HWCivil::Local(GetWorld())||!HWCivil::Container(Bin)||Bin->GetWorld()!=GetWorld()||bMoving)return false;
 Prune();
 if(Stores.RemoveSingle(Bin)>0)return true;
 if(Stores.Num()>=HWCivil::MaxStores)return false;
 Stores.Add(Bin);
 return true;
}
int32 AHWStockyard::CycleLots()
{
 Lots=Lots>=8?1:Lots*2;
 return Lots;
}
int32 AHWStockyard::GetLimit(AFGBuildableStorage* Bin) const
{
 if(!IsMarked(Bin))return 0;
 TArray<HWCivil::FDepot> Nearby;
 Nearby.Add(HWCivil::FDepot{Bin,Bin->GetActorLocation(),0.});
 HWCivil::Survey(GetWorld(),Nearby);
 return Nearby[0].Level;
}

int32 AHWStockyard::Request(AFGCharacterPlayer* Worker,const TArray<FItemAmount>& Cost,bool SurveyOnly,FString& Out)
{
 using namespace HWCivil;
 UWorld* W=GetWorld();
 auto* PC=W?W->GetFirstPlayerController():nullptr;
 if(!Local(W)||bMoving||!IsInGameThread()||!IsValid(Worker)||!PC||!PC->IsLocalController()||
    PC->GetPawn()!=Worker||!Worker->HasAuthority()||!Worker->IsAliveAndWell())return 0;
 auto* Pack=Worker->GetInventory();
 if(!IsValid(Pack)||Pack->IsLocked()){Out=TEXT("Backpack unavailable.");return 0;}
 TGuardValue<bool> Guard(bMoving,true);
 Prune();
 TArray<FDepot> Nearby;
 for(const auto& Saved:Stores)
 {
  auto* Bin=Saved.Get();
  const double Distance=FVector::Dist(Bin->GetActorLocation(),Worker->GetActorLocation());
  if(Distance<=Radius)Nearby.Add(FDepot{Bin,Bin->GetActorLocation(),Distance});
 }
 if(Nearby.IsEmpty()){
  Out=TEXT("No supply containers within 40 m.\nAim at a Storage Container and press Ctrl + F6 to mark it.");
  return 0;
 }
 Survey(W,Nearby);
 Nearby.StableSort([](const FDepot& A,const FDepot& B){return A.Level==B.Level?A.Distance<B.Distance:A.Level>B.Level;});
 const int32 Limit=Nearby[0].Level;
 const FString Line=FString::Printf(TEXT("%d local   /   reserve %d   /   site limit %d"),Nearby.Num(),Lots,Limit);
 if(SurveyOnly){
  const auto& Near=*Algo::MinElementBy(Nearby,[](const FDepot& D){return D.Distance;});
  Out=Line+FString::Printf(TEXT("\nNearest %.0f m   /   %dx   /   %s"),Near.Distance/100.,Near.Level,
    Near.Level==1?TEXT("Add a foundation within 6 m."):Near.Level==2?TEXT("Add a walkway within 12 m."):
    Near.Level==4?TEXT("Add rail or a linked ropeway within 32 m."):TEXT("Freight access ready."));
  Out+=TEXT("\nShift + F6 adjusts the reserve. F6 requests the active build.");
  return 0;
 }
 // Duplicate costs can arise from construction children or a blueprint.
 // Coalesce before calculating deficits. A malicious or corrupt giant cost
 // cannot overflow or drain an entire district.
 TArray<FItemAmount> Need;
 int32 Excluded=0;
 for(const auto& Row:Cost)
 {
  if(Row.Amount<=0)continue;
  if(!Solid(Row.ItemClass)){++Excluded;continue;}
  auto* Entry=Need.FindByPredicate([&Row](const FItemAmount& E){return E.ItemClass==Row.ItemClass;});
  if(Row.Amount>4096||(Entry&&Entry->Amount>4096-Row.Amount)||(!Entry&&Need.Num()>=64)){
   Out=TEXT("Split this blueprint into smaller requests.");return 0;
  }
  if(Entry)Entry->Amount+=Row.Amount;
  else Need.Add(Row);
 }
 if(Need.IsEmpty()){Out=TEXT("Select a building or belt with the build gun.\nF6 requests ordinary solid materials for its current preview.");return 0;}
 int32 Total=0,StillShort=0,Restricted=0;
 TArray<FString> Short;
 for(const FItemAmount& E:Need)
 {
  const auto Kind=E.ItemClass;
  // Never provision more than a stack in advance, except when one
  // hologram already needs more. Nothing is taken back from the player.
  const int32 Max=FMath::Max(E.Amount,UFGItemDescriptor::GetStackSize(Kind));
  const int32 Goal=FMath::Min(Max,E.Amount*FMath::Min(Lots,Limit));
  for(const FDepot& D:Nearby)
  {
   const int32 Held=Pack->GetNumItems(Kind);
   const int32 Target=FMath::Min(Max,E.Amount*FMath::Min(Lots,D.Level));
   if(Held>=Target)break;
   if(!Container(D.Bin))continue;
   auto* Inventory=D.Bin->GetStorageInventory();
   if(!IsValid(Inventory)||Inventory->GetNumItems(Kind)<=0)continue;
   Total+=HWCivil::Move(Inventory,Pack,Kind,Target-Held);
  }
  const int32 Have=Pack->GetNumItems(Kind);
  if(Have<E.Amount)++StillShort;
  if(Have<Goal){
   ++Restricted;
   if(Short.Num()<3)Short.Add(UFGItemDescriptor::GetItemName(Kind).ToString()+FString::Printf(TEXT(" %d/%d"),Have,Goal));
  }
 }
 Out=FString::Printf(TEXT("Transferred %d   /   %s\n%s"),Total,
     StillShort||Excluded?TEXT("Missing materials"):Restricted?TEXT("One build covered"):TEXT("Reserve covered"),*Line);
 if(!Short.IsEmpty())Out+=TEXT("\n")+FString::Join(Short,TEXT("    "));
 if(Excluded)Out+=TEXT("\nCarry special items separately.");
 if(Lots>Limit)Out+=TEXT("\nAlt + F6 shows how to increase the site limit.");
 return Total;
}

void AHWStockyard::Poll()
{
 if(!HWCivil::Local(GetWorld()))return;
 auto* PC=GetWorld()->GetFirstPlayerController();
 if(!PC||!PC->IsLocalController())return;
 const bool Down=PC->IsInputKeyDown(EKeys::F6),Tap=Down&&!bDown;
 bDown=Down;
 if(!Tap||PC->bShowMouseCursor||PC->IsPaused())return;
 auto* Worker=Cast<AFGCharacterPlayer>(PC->GetPawn());
 if(!IsValid(Worker)||!Worker->IsAliveAndWell())return;
 if(PC->IsInputKeyDown(EKeys::LeftControl)||PC->IsInputKeyDown(EKeys::RightControl))
 {
  FVector Eye;
  FRotator View;
  PC->GetPlayerViewPoint(Eye,View);
  FHitResult Hit;
  FCollisionQueryParams Query(SCENE_QUERY_STAT(HighwaterSite),false,Worker);
  if(auto* Gun=Worker->GetBuildGun())Query.AddIgnoredActor(Gun);
  GetWorld()->LineTraceSingleByChannel(Hit,Eye,Eye+View.Vector()*HWCivil::MarkDistance,ECC_Visibility,Query);
  auto* Bin=Cast<AFGBuildableStorage>(Hit.GetActor());
  if(!Bin&&!Hit.bBlockingHit)Bin=Cast<AFGBuildableStorage>(Worker->GetBestUsableActor());
  if(!HWCivil::Container(Bin)){
   Show(TEXT("Aim at a Storage Container or Industrial Storage Container within 12 m.\nCtrl + F6 marks it for supply or removes its mark."));return;
  }
  if(!Toggle(Bin)){Show(TEXT("Supply register full. Remove a mark first."));return;}
  if(!IsMarked(Bin)){Show(TEXT("Supply disabled. Contents remain in storage."));return;}
  Show(FString::Printf(TEXT("Supply enabled   /   %dx site limit\nF6 requests parts for the active build. Alt + F6 surveys the yard."),GetLimit(Bin)));
  return;
 }
 if(PC->IsInputKeyDown(EKeys::LeftShift)||PC->IsInputKeyDown(EKeys::RightShift))
 {
  Show(FString::Printf(TEXT("Reserve   /   %d previews\nThe limit depends on each container's site. Alt + F6 checks access."),CycleLots()));
  return;
 }
 const bool Read=PC->IsInputKeyDown(EKeys::LeftAlt)||PC->IsInputKeyDown(EKeys::RightAlt);
 TArray<FItemAmount> Cost;
 if(!Read){
  auto* Gun=Worker->GetBuildGun();
  auto* Build=(IsValid(Gun)&&Gun->IsEquipped())?Cast<UFGBuildGunStateBuild>(Gun->GetCurrentState()):nullptr;
  if(IsValid(Build)&&IsValid(Build->GetHologram()))Cost=Build->GetHologramCost();
 }
 FString Body;
 Request(Worker,Cost,Read,Body);
 if(!Body.IsEmpty())Show(Body);
}

void AHWStockyard::Hide()
{
 if(!Display.IsValid())return;
 if(auto* View=GetWorld()->GetGameViewport())View->RemoveViewportWidgetContent(Display.ToSharedRef());
 Display.Reset();
}
void AHWStockyard::Show(const FString& Body,bool Rope)
{
 auto* View=GetWorld()->GetGameViewport();
 if(!View)return;
 Hide();
 Display=SNew(SOverlay)
  +SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Center).Padding(26,35,26,120)
  [
   SNew(SScaleBox).Stretch(EStretch::ScaleToFit).StretchDirection(EStretchDirection::DownOnly)
   [
    SNew(SBorder).BorderImage(FCoreStyle::Get().GetBrush("WhiteBrush")).BorderBackgroundColor(FLinearColor(.045f,.064f,.077f)).Padding(5)
    [
     SNew(SVerticalBox)
     +SVerticalBox::Slot().AutoHeight()
     [
      SNew(SBorder).BorderImage(FCoreStyle::Get().GetBrush("WhiteBrush")).BorderBackgroundColor(FLinearColor(.91f,.39f,.09f)).Padding(FMargin(13,6))
      [
       SNew(STextBlock).Text(FText::FromString(Rope?TEXT("HW    ROPEWAY                                         CTRL + J"):TEXT("HW    SITE SUPPLY                                          F6")))
       .ColorAndOpacity(FLinearColor(.016f,.032f,.03f)).Font(FCoreStyle::GetDefaultFontStyle("Bold",11))
      ]
     ]
     +SVerticalBox::Slot().AutoHeight()
     [
      SNew(SBorder).BorderImage(FCoreStyle::Get().GetBrush("WhiteBrush")).BorderBackgroundColor(FLinearColor(.007f,.023f,.026f,.985f)).Padding(FMargin(13,10))
      [
       SNew(STextBlock).Text(FText::FromString(Body)).WrapTextAt(398.f).LineHeightPercentage(1.15f)
       .ColorAndOpacity(FLinearColor(.75f,.92f,.88f)).Font(FCoreStyle::GetDefaultFontStyle("Regular",12))
      ]
     ]
    ]
   ]
  ];
 Display->SetVisibility(EVisibility::HitTestInvisible);
 View->AddViewportWidgetContent(Display.ToSharedRef(),7);
 GetWorldTimerManager().SetTimer(MessageTimer,this,&AHWStockyard::Hide,5.f,false);
}
