#include "Works.h"
#include "RiftArtwork.h"
#include "MineHead.h"
#include "FGRecipeManager.h"
#include "Registry/ModContentRegistry.h"
#include "UI/FGGameUI.h"
#include "UI/Message/FGMessageSender.h"
#include "Narrative/FGMessage.h"
#include "FGTutorialIntroManager.h"
#include "FGPlayerController.h"
#include "FGOnboardingStep.h"
#include "FGStartingPod.h"
#include "FGInventoryComponent.h"
#include "FGCharacterPlayer.h"
#include "FGItemPickup_Spawnable.h"
#include "EngineUtils.h"
#include "TimerManager.h"
#include "WorksCatalog.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "WorksPreview.h"
#include "Equipment/FGBuildGunBuild.h"
#include "Hologram/FGGenericBuildableHologram.h"
#include "FGClearanceData.h"
#include "Buildables/FGBuildableFoundation.h"
#include "FGAttachmentPoint.h"
#include "FGAttachmentPointComponent.h"
#include "FGLadderComponent.h"
#include "FGFactoryConnectionComponent.h"
#include "Hologram/FGConveyorBeltHologram.h"
#include "Patching/NativeHookManager.h"
#include "FGPipeConnectionComponent.h"
#include "FGPipeConnectionFactory.h"
#include "FGPowerConnectionComponent.h"
#include "FGPowerInfoComponent.h"
#include "FGInventoryComponent.h"
#include "FGConveyorChainSubsystem.h"
#include "UObject/UnrealType.h"
#include "UObject/ConstructorHelpers.h"
#include "UObject/StrongObjectPtr.h"

#include "OutpostWildlife.inl"
DEFINE_LOG_CATEGORY(LogHighwater);
extern void HWEndPodPresentation(UWorld* World,int32 FadeMs);
// Our descriptors are native classes, so a scan of Blueprint asset tags alone
// misses them. Supply the full list before either conveyor lookup is built.
class FHighwaterModule final : public FDefaultModuleImpl
{
 FDelegateHandle BeltHandle;
 FDelegateHandle MessageHandle;
 FDelegateHandle PodExitHandle;
 FDelegateHandle DrillHandle;
 FDelegateHandle HatcherHandle;
 FDelegateHandle ConstructHandle;
 static bool ValidTree(const AFGHologram* Root)
 {
  if(!IsValid(Root)||Root->IsActorBeingDestroyed())return false;
  for(const auto* Child:Root->GetHologramChildren())if(!ValidTree(Child))return false;
  return true;
 }
 static void GuardConstruction(TCallScope<void(*)(UFGBuildGunStateBuild*,FNetConstructionID)>& Scope,
                               UFGBuildGunStateBuild* State,FNetConstructionID ID)
 {
  auto* Root=IsValid(State)?State->GetHologram():nullptr;
  if(ValidTree(Root)){
   if(auto* Preview=Cast<AHWWorksPreview>(Root)){
    if(Preview->WithWorkshopReservation([&]{Scope(State,ID);}))return;
   }else{
    auto* Outpost=Cast<AHWOutpostPreview>(Root);
    if(!Outpost||!Outpost->HasAuthority()||(Outpost->CanDeploy()&&Outpost->FitTerrain(false)))return;
   }
  }
  UE_LOG(LogHighwater,Warning,TEXT("Rejected unavailable placement before construction: %s"),*GetNameSafe(Root));
  Scope.Cancel();
 }
 static void GuardDeck(TCallScope<AFGFlyingBabyCrab*(*)(AFGCrabHatcher*)>& Scope,AFGCrabHatcher* Hatcher)
 {
  // A hostile player may already have started a hatch timer before placement.
  if(HWOutpostWildlife::Covered.Contains(TWeakObjectPtr<AFGCrabHatcher>(Hatcher)))Scope.Override(nullptr);
 }
 static void OnPodExit(AFGStartingPod* Pod)
 {
  auto* World=IsValid(Pod)?Pod->GetWorld():nullptr;
  if(!World||World->bIsTearingDown||World->GetNetMode()==NM_DedicatedServer)return;
  auto* Owner=Pod->GetOwnerPlayer();
  if(!IsValid(Owner)||!Owner->IsLocallyControlled())return;
  // CL 588266 starts the congratulations about 22.5 seconds after this cue.
  // Keep the exit sound effects, then fade the cinematic before its final VO.
  // Use game time and drop the callback on a skipped intro, teardown or travel.
  FTimerHandle Fade;
  World->GetTimerManager().SetTimer(Fade,FTimerDelegate::CreateWeakLambda(Pod,[Pod](){
   auto* W=Pod->GetWorld();
   if(!W||W->bIsTearingDown||Pod->IsActorBeingDestroyed()||!Pod->IsIntroSequencePlaying())return;
   auto* Player=Pod->GetOwnerPlayer();
   if(IsValid(Player)&&Player->IsLocallyControlled())HWEndPodPresentation(W,300);
  }),20.5f,false);
 }
 // Vanilla can store the speaker on the message, the legacy subtitles or
 // the individual dialogue lines. Overtime uses ADA's sender too.
 static bool ReplaceVanillaVoice(const UFGMessage* Msg)
 {
  if(!IsValid(Msg))return false;
  const FString Path=Msg->GetPathName();
  if(!Path.StartsWith(TEXT("/Game/FactoryGame/"))||
     Path.Contains(TEXT("/Narrative/IntroSequence/"))||Path.Contains(TEXT("/Narrative/OutroSequence/")))return false;
  bool Target=false,Other=false;
  auto Speaker=[&](const FString& Name){
   if(Name.IsEmpty())return;
   if(Name==TEXT("Sender_ADA_C")||Name==TEXT("Sender_ADA_Ficsmas_C")||
      Name==TEXT("Sender_ADA_Pelevator_C")||Name==TEXT("Sender_Aliens_C"))Target=true;
   else Other=true;
  };
  Speaker(Msg->mSenderClass.ToSoftObjectPath().GetAssetName());
  auto ReadSenders=[&](const auto& Lines){
   for(const auto& Line:Lines)if(auto* Sender=Line.SenderClass.Get())Speaker(Sender->GetName());
  };
  ReadSenders(Msg->mSubtitles);
  for(const auto& Dialogue:Msg->mDialogueData)ReadSenders(Dialogue.MessageSubtitles);
  if(Other)return false;
  // Older game messages sometimes specify only an audio event.
  return Target||Path.Contains(TEXT("/Narrative/Onboarding/"))||Path.Contains(TEXT("/Narrative/Alien/"))||
         (Path.Contains(TEXT("/Narrative/"))&&!Msg->mAudioEvent.IsNull());
 }
 static void FilterMessages(TCallScope<void(*)(UFGGameUI*,const TArray<UFGMessage*>&)>& Scope,UFGGameUI* UI,const TArray<UFGMessage*>& Messages)
 {
  auto* World=IsValid(UI)?UI->GetWorld():nullptr;
  if(!World||World->bIsTearingDown||World->GetMapName().Contains(TEXT("Menu")))return;
  auto Keep=Messages;
  if(!Keep.RemoveAll([](UFGMessage* Msg){return ReplaceVanillaVoice(Msg);}))return;
  UE_LOG(LogHighwater,Display,TEXT("Overtime radio: suppressed %d vanilla messages, retained %d"),Messages.Num()-Keep.Num(),Keep.Num());
  // Only landing needs a synthetic finish. Filtering continues in skipped,
  // completed and reloaded worlds, independently of the tutorial manager.
  auto* Intro=AFGTutorialIntroManager::Get(World);
  if(IsValid(Intro)&&!Intro->ShouldSkipOnboarding()&&!Intro->GetIsTutorialCompleted()){
   const auto* Field=FindFProperty<FObjectPropertyBase>(Intro->GetClass(),TEXT("mLandingOnboardingMessage"));
   auto* Landing=Field?Cast<UFGMessage>(Field->GetObjectPropertyValue_InContainer(Intro)):nullptr;
   if(Landing&&Messages.Contains(Landing)&&!Keep.Contains(Landing)){
    UE_LOG(LogHighwater,Display,TEXT("Outpost landing: replacing %s, retained %d messages"),*Landing->GetName(),Keep.Num());
    World->GetTimerManager().SetTimerForNextTick(FTimerDelegate::CreateWeakLambda(UI,[UI,Pending=TWeakObjectPtr<UFGMessage>(Landing)](){
     if(auto* W=UI->GetWorld();W&&!W->bIsTearingDown&&Pending.IsValid())
      UI->mOnMessageFinishedDelegate.Broadcast(Pending.Get());
    }));
   }
  }
  if(Keep.IsEmpty())Scope.Cancel();else Scope(UI,Keep);
 }
 FDelegateHandle SnapHandle;
 FDelegateHandle ClearanceHandle;
 static void AllowRecessedEnds(const AFGConveyorBeltHologram* Preview,TSet<AActor*>& Ignored)
 {
  // The belt enters the housing at its actual snapped endpoint.
  // Keep clearance checks against every unrelated building.
  for(auto* Building:const_cast<AFGConveyorBeltHologram*>(Preview)->GetAnyConnectedBuildables()){
   if(Cast<AHWMachine>(Building))Ignored.Add(Building);
  }
 }
 static void AimBelt(TCallScope<bool(*)(AFGConveyorBeltHologram*,const FHitResult&)>& Scope,AFGConveyorBeltHologram* Preview,const FHitResult& Hit)
 {
  auto* Plant=Cast<AHWMachine>(Hit.GetActor());
  if(!Plant)return;
  TInlineComponentArray<UFGFactoryConnectionComponent*> Ports(Plant);
  UFGFactoryConnectionComponent* Best=nullptr;
  double Score=DBL_MAX;
  const auto Direction=Preview->GetActiveConnectionDirection();
  for(auto* Port:Ports){
   if(Port->IsConnected())continue;
   if(Direction!=EFactoryConnectionDirection::FCD_ANY && Port->GetDirection()!=Direction)continue;
   const FVector Mouth=Port->GetComponentLocation()+Port->GetForwardVector()*200.;
   const FVector Delta=Port->GetComponentTransform().InverseTransformVectorNoScale(Hit.ImpactPoint-Mouth);
   if(FMath::Abs(Delta.X)>130 || FMath::Abs(Delta.Y)>120 || Delta.Z < -100 || Delta.Z>235)continue;
   const double Distance=Delta.SizeSquared();
   if(Distance<Score){Best=Port;Score=Distance;}
  }
  if(!Best)return;
  FHitResult Aim=Hit;
  Aim.Location=Aim.ImpactPoint=Best->GetComponentLocation();
  Aim.Normal=Aim.ImpactNormal=Best->GetForwardVector();
  if(!Scope(Preview,Aim))Scope(Preview,Hit);
 }
 FDelegateHandle WorldHandle;
 static UWorld* PickupWorld(AFGItemPickup* Drop)
 {
  // Streamed pickups can outlive their level's world for a tick. A weak
  // delegate only checks the actor, and AActor::GetWorldTimerManager
  // dereferences GetWorld() unconditionally.
  if(!IsValid(Drop)||Drop->IsActorBeingDestroyed())return nullptr;
  UWorld* World=Drop->GetWorld();
  return IsValid(World)&&World->IsGameWorld()&&!World->bIsTearingDown?World:nullptr;
 }
 static void FitDrop(AFGItemPickup* Drop,int Attempt)
 {
   UWorld* World=PickupWorld(Drop);
   if(!World)return;
   const bool Loose=Drop->IsA<AFGItemPickup_Spawnable>();
   UClass* Kind=Drop->GetPickupItemClass().Get();
   if(!Loose&&(!Kind||(!Kind->GetPathName().StartsWith(TEXT("/Game/FactoryGame/Resource/Parts/"))&&
      Kind->GetOutermost()!=UHWStock::StaticClass()->GetOutermost())))return;
   // Crash-site loot can be a placed pickup with a scene root. Resolve
   // the actual item mesh, leaving plants, artifacts and scenery alone.
   auto* Expected=Kind?UFGItemDescriptor::GetItemMesh(Kind):nullptr;
   UStaticMeshComponent* Mesh=nullptr;
   TInlineComponentArray<UStaticMeshComponent*> Parts(Drop);
   for(auto* Part:Parts){
    if(!Part->IsRegistered()||!Part->GetStaticMesh())continue;
    if(Part->GetStaticMesh()==Expected){Mesh=Part;break;}
    if(Loose&&Part==Drop->GetRootComponent())Mesh=Part;
   }
   if(PickupWorld(Drop)!=World||(Kind&&Drop->HasActorBegunPlay()&&Drop->IsPickedUp()))return;
   if(!Kind||!Mesh||!Drop->HasActorBegunPlay()){
    if(Loose&&Attempt<4){
     FTimerHandle Retry;
     World->GetTimerManager().SetTimer(Retry,FTimerDelegate::CreateWeakLambda(Drop,[Drop,Attempt](){
      FitDrop(Drop,Attempt+1);
     }),.15f*(1<<Attempt),false);
    }
    return;
   }
   static const FName Tag(TEXT("HWLooseItemTarget"));
   TInlineComponentArray<UBoxComponent*> Boxes(Drop);
   for(auto* Box:Boxes)if(Box->ComponentHasTag(Tag))return;
   const auto Bounds=Mesh->GetStaticMesh()->GetBounds();
   auto* Target=NewObject<UBoxComponent>(Drop);
   Target->ComponentTags.Add(Tag);
   Target->SetMobility(Mesh->Mobility);
   Target->SetupAttachment(Mesh);
   Target->SetRelativeLocation(Bounds.Origin);
   Target->InitBoxExtent((Bounds.BoxExtent+FVector(2.)).ComponentMax(FVector(6.)));
   Target->SetGenerateOverlapEvents(false);
   Target->SetCanEverAffectNavigation(false);
   Target->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
   // Native drop placement needs a surface to trace against, as well as
   // an interaction target. The exported item meshes have no simple hull.
   Target->SetCollisionObjectType(ECC_WorldStatic);
   Target->SetCollisionResponseToAllChannels(ECR_Ignore);
   if(Loose&&Kind->GetOutermost()==UHWStock::StaticClass()->GetOutermost()){
    Target->SetCollisionResponseToChannel(ECC_WorldStatic,ECR_Block);
    Target->SetCollisionResponseToChannel(ECC_WorldDynamic,ECR_Block);
    Target->SetCollisionResponseToChannel(ECC_GameTraceChannel3,ECR_Block);
   }
   Target->SetCollisionResponseToChannel(ECC_Visibility,ECR_Block);
   // FactoryGame 588266 DefaultEngine.ini maps Interact to trace channel 13.
   Target->SetCollisionResponseToChannel(ECC_GameTraceChannel13,ECR_Block);
   Target->RegisterComponent();
   UE_LOG(LogHighwater,Verbose,TEXT("Pickup target %s bounds %s"),*Kind->GetName(),*Bounds.BoxExtent.ToString());
 }
public:
 static void TargetDrop(AActor* Actor)
 {
  auto* Drop=Cast<AFGItemPickup>(Actor);
  if(auto* World=PickupWorld(Drop))
   World->GetTimerManager().SetTimerForNextTick(FTimerDelegate::CreateWeakLambda(Drop,[Drop](){FitDrop(Drop,0);}));
 }
private:
 void InstallTargets(const UWorld::FActorsInitializedParams& Params)
 {
  UWorld* World=Params.World;
  if(!World||!World->IsGameWorld()||World->GetMapName().Contains(TEXT("Menu"))||World->GetMapName().StartsWith(TEXT("Untitled")))return;
  if(!ConstructHandle.IsValid())ConstructHandle=SUBSCRIBE_METHOD(UFGBuildGunStateBuild::InternalConstructHologram,&FHighwaterModule::GuardConstruction);
  if(!HatcherHandle.IsValid())HatcherHandle=SUBSCRIBE_METHOD(AFGCrabHatcher::SpawnBabyCrab,&FHighwaterModule::GuardDeck);
  if(!DrillHandle.IsValid())DrillHandle=SUBSCRIBE_METHOD_AFTER(AFGBuildableManufacturer::GetAvailableRecipes,&HWFilterDrillRecipes);
  if(!MessageHandle.IsValid())MessageHandle=SUBSCRIBE_METHOD(UFGGameUI::AddPendingMessages,&FHighwaterModule::FilterMessages);
  if(!PodExitHandle.IsValid())PodExitHandle=SUBSCRIBE_METHOD_AFTER(AFGStartingPod::RequestDropPodExit,&FHighwaterModule::OnPodExit);
  if(!SnapHandle.IsValid()){
   if(const auto* Sample=GetDefault<AFGConveyorBeltHologram>()){
    SnapHandle=SUBSCRIBE_METHOD_VIRTUAL(AFGConveyorBeltHologram::TrySnapToActor,Sample,&FHighwaterModule::AimBelt);
    ClearanceHandle=SUBSCRIBE_METHOD_VIRTUAL_AFTER(AFGConveyorBeltHologram::GetIgnoredClearanceActors,Sample,&FHighwaterModule::AllowRecessedEnds);
   }
  }
  World->AddOnActorSpawnedHandler(FOnActorSpawned::FDelegate::CreateStatic(&TargetDrop));
  for(TActorIterator<AFGItemPickup> It(World);It;++It)TargetDrop(*It);
 }
 static void GatherSolids(UWorld*,TSet<TSubclassOf<UFGItemDescriptor>>& Items)
 {
  UClass* const Solids[]={
   #include "WorksSolids.inl"
  };
  for(UClass* Kind:Solids)Items.Add(Kind);
 }
public:
 void StartupModule() override
 {
  BeltHandle=AFGConveyorChainSubsystem::GetAdditionalItemDescriptors.AddStatic(&FHighwaterModule::GatherSolids);
  WorldHandle=FWorldDelegates::OnWorldInitializedActors.AddRaw(this,&FHighwaterModule::InstallTargets);
 }
 void ShutdownModule() override
 {
  if(HatcherHandle.IsValid())UNSUBSCRIBE_METHOD(AFGCrabHatcher::SpawnBabyCrab,HatcherHandle);
  if(ConstructHandle.IsValid())UNSUBSCRIBE_METHOD(UFGBuildGunStateBuild::InternalConstructHologram,ConstructHandle);
  if(DrillHandle.IsValid())UNSUBSCRIBE_METHOD(AFGBuildableManufacturer::GetAvailableRecipes,DrillHandle);
  if(MessageHandle.IsValid())UNSUBSCRIBE_METHOD(UFGGameUI::AddPendingMessages,MessageHandle);
  if(PodExitHandle.IsValid())UNSUBSCRIBE_METHOD(AFGStartingPod::RequestDropPodExit,PodExitHandle);
  AFGConveyorChainSubsystem::GetAdditionalItemDescriptors.Remove(BeltHandle);
  FWorldDelegates::OnWorldInitializedActors.Remove(WorldHandle);
  if(SnapHandle.IsValid()){
   UNSUBSCRIBE_METHOD(AFGConveyorBeltHologram::TrySnapToActor,SnapHandle);
   SnapHandle.Reset();
  }
  if(ClearanceHandle.IsValid()){
   UNSUBSCRIBE_METHOD(AFGConveyorBeltHologram::GetIgnoredClearanceActors,ClearanceHandle);
   ClearanceHandle.Reset();
  }
 }
};
IMPLEMENT_MODULE(FHighwaterModule, Highwater)
void HWStreamedDrop(AActor* Actor){FHighwaterModule::TargetDrop(Actor);}

namespace HWPlant
{
 template<typename T> T* Art(const TCHAR* Kind,const TCHAR* Key)
 {
  FString File=FString(Kind)+Key;
  // Native class defaults may be outside the GC traversal. Keep runtime-loaded icons
  // and belt meshes alive for as long as the corresponding descriptor exists.
  static TMap<FString,TStrongObjectPtr<T>> Library;
  if(auto* Found=Library.Find(File))return Found->Get();
  auto* Object=LoadObject<T>(nullptr,*(TEXT("/Highwater/Works/")+File+TEXT(".")+File));
  if(Object)Library.Emplace(File,TStrongObjectPtr<T>(Object));
  else {UE_LOG(LogHighwater,Error,TEXT("Missing artwork %s"),*File);}
  return Object;
 }
 UTexture2D* ResearchIcon(const TCHAR* Key)
 {
  if (IsRunningDedicatedServer() || !Key || !*Key) return nullptr;
  return Art<UTexture2D>(TEXT("I_"),Key);
 }
 void Envelopes(TArray<FFGClearanceData>& Out,const TCHAR* Key,int32 L,int32 W,int32 H)
 {
  auto Add=[&Out](double X,double Y,double Z,double U,double V,double T){
   FFGClearanceData Bounds;
   Bounds.ClearanceBox=FBox(FVector(X,Y,Z),FVector(U,V,T));
   Out.Add(Bounds);
  };
  if(FCString::Strcmp(Key,TEXT("Field"))==0){Add(-99,-99,1,99,99,H);return;}
  #include "WorksVolumes.inl"
  Add(-L*.5+4,-W*.5+4,1,L*.5-4,W*.5-4,H);
 }
 void Ladder(AActor* Owner,USceneComponent* Frame,int32 Index,double X,double Y,double Start,double Top)
 {
  auto* Rungs=Owner->CreateDefaultSubobject<UFGLadderComponent>(FName(*FString::Printf(TEXT("HWLadder%d"),Index)));
  Rungs->SetupAttachment(Frame);
  Rungs->SetRelativeLocationAndRotation(FVector(X,Y-42.,(Start+Top+10.)*.5),FRotator(0.,90.,0.));
  Rungs->SetBoxExtent(FVector(43,39,(Top-Start+10.)*.5),false);
  Rungs->SetCanEverAffectNavigation(false);
  Rungs->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
  Rungs->SetCollisionResponseToAllChannels(ECR_Ignore);
  Rungs->SetCollisionResponseToChannel(ECC_Pawn,ECR_Overlap);
  Rungs->SetGenerateOverlapEvents(true);
  Rungs->mClimbableLookAngle=55.f;
  Rungs->mEndClimbingLookAngle=78.f;
 }
 void Dock(AActor* Owner,USceneComponent* Frame,FVector Position)
 {
  auto* Port=Owner->CreateDefaultSubobject<UFGAttachmentPointComponent>(TEXT("Walkway"));
  Port->SetupAttachment(Frame);
  Port->SetRelativeLocationAndRotation(Position,FRotator(0.,-90.,0.));
  static ConstructorHelpers::FClassFinder<UFGAttachmentPointType> Walkway(TEXT("/Game/FactoryGame/Buildable/-Shared/AttachmentPointTypes/APT_Walkway"));
  // These two editor defaults are private in the 1.1 SDK.
  auto* Type=FindFProperty<FClassProperty>(Port->GetClass(),TEXT("mType"));
  auto* Usage=FindFProperty<FEnumProperty>(Port->GetClass(),TEXT("mUsage"));
  if(Walkway.Succeeded()&&Type&&Usage){
   Type->SetObjectPropertyValue_InContainer(Port,Walkway.Class.Get());
   *Usage->ContainerPtrToValuePtr<EAttachmentPointUsage>(Port)=EAttachmentPointUsage::EAPU_BuildableOnly;
  }else{UE_LOG(LogHighwater,Error,TEXT("Missing walkway connector type"));}
 }
 // Blueprint attachments are collected from decoration templates. Native
 // machines own the socket directly. Register its local pose on each instance,
 // including those reconstructed during a save load.
 void RegisterDeck(AFGBuildable* Owner,TArray<FFGAttachmentPoint>& Points)
 {
  auto* Port=Owner->FindComponentByClass<UFGAttachmentPointComponent>();
  if(!Port)return;
  FFGAttachmentPoint Point=Port->CreateAttachmentPoint(Owner);
  Point.RelativeTransform=Port->GetRelativeTransform();
  Point.Owner=Owner;
  for(auto& P:Points)if(P.Type==Point.Type&&P.RelativeTransform.Equals(Point.RelativeTransform))return;
  Points.Add(Point);
 }
 void Access(AActor* Owner,USceneComponent* Frame,const TCHAR* Key)
 {
  #include "WorksAccess.inl"
 }
 const TCHAR* BodyAsset(const TCHAR* Key)
 {
  #include "WorksRefits.inl"
  if(!FCString::Strcmp(Key,TEXT("FieldPress")))return TEXT("BenchPress");
  if(!FCString::Strcmp(Key,TEXT("FieldFurnace")))return TEXT("BenchFurnace");
  if(!FCString::Strcmp(Key,TEXT("FieldCrusher")))return TEXT("BenchCrusher");
  return Key;
 }
 UStaticMeshComponent* Body(AActor* Owner,const TCHAR* Key)
 {
  auto* Model=Owner->CreateDefaultSubobject<UStaticMeshComponent>(TEXT("HighwaterBody"));
  if(Owner->GetRootComponent()) Model->SetupAttachment(Owner->GetRootComponent());
  else Owner->SetRootComponent(Model);
  Model->SetMobility(EComponentMobility::Static);
  Model->SetCollisionProfileName(TEXT("BlockAll"));
  ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(*FString::Printf(TEXT("/Highwater/Works/SM_%s.SM_%s"),BodyAsset(Key),BodyAsset(Key)));
  Model->SetStaticMesh(Shape.Object);
  if(Owner->IsA<AHWCompactDrill>())return Model;
  if(Owner->IsA<AFGBuildable>()){UHWDrive::Fit(Owner,Model,Key);if(!Owner->IsA<AHWFieldStand>())Access(Owner,Model,Key);}
  return Model;
 }
 UFGPowerConnectionComponent* Terminal(AFGBuildable* Owner,USceneComponent* Frame,int32 W,int32 H,bool Generator)
 {
  UFGPowerConnectionComponent* Socket=nullptr;
  if(!Owner->IsA<AHWFieldStand>()&&!Owner->IsA<AHWFieldDrill>()){
  Socket=Owner->CreateDefaultSubobject<UFGPowerConnectionComponent>(TEXT("PowerConnection"));
  Socket->SetupAttachment(Frame);
  Socket->SetRelativeLocation(Owner->IsA<AHWGridDrill>()?FVector(-94,146,280):FVector(0,W*.5-70,FMath::Min(H-64,355)+35));
  if(auto* Max=FindFProperty<FIntProperty>(Socket->GetClass(),TEXT("mMaxNumConnectionLinks"))) Max->SetPropertyValue_InContainer(Socket,1);}
  auto* Use=FindFProperty<FBoolProperty>(AFGBuildable::StaticClass(),TEXT("mIsUseable"));
  auto* Widget=FindFProperty<FSoftClassProperty>(AFGBuildable::StaticClass(),TEXT("mInteractWidgetSoftClass"));
  if(Use&&Widget)
  {
   Use->SetPropertyValue_InContainer(Owner,true);
   *Widget->ContainerPtrToValuePtr<FSoftObjectPtr>(Owner)=FSoftObjectPath(Generator?
    TEXT("/Game/FactoryGame/Buildable/-Shared/Widgets/Widget_Generator.Widget_Generator_C"):
    TEXT("/Game/FactoryGame/Buildable/-Shared/Widgets/Widget_Manufacturing.Widget_Manufacturing_C"));
  }
  return Socket;
 }
}
UHWStockGroup::UHWStockGroup(){mDisplayName=FText::FromString(TEXT("Overtime"));mMenuPriority=12;}
UHWBuildGroup::UHWBuildGroup(){mDisplayName=FText::FromString(TEXT("Overtime"));mMenuPriority=12;}
void UHWBuildGroup::Icon(UTexture2D* Texture){mCategoryIcon.SetResourceObject(Texture);mCategoryIcon.ImageSize=FVector2D(128,128);}
UHWPlantGroup::UHWPlantGroup(){mDisplayName=FText::FromString(TEXT("Industrial machinery"));mMenuPriority=1;}
void UHWStock::Setup(UClass* Peer,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Fluid)
{
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 mForm=Fluid==2?EResourceForm::RF_GAS:Fluid?EResourceForm::RF_LIQUID:EResourceForm::RF_SOLID;
 mStackSize=Fluid?EStackSize::SS_FLUID:EStackSize::SS_BIG;
 UpdateCachedStackSize();
 mCategory=UFGItemDescriptor::GetCategory(Peer);mCanBeDiscarded=true;
 mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Key);
 mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),Key);
 mFluidColor=mGasColor=FString(Key).Contains(TEXT("SmelterGas"))?FColor(192,199,78):Fluid==2?FColor(198,177,141):FString(Key).Contains(TEXT("Coolant"))?FColor(38,215,184):FString(Key).Contains(TEXT("iron"))?FColor(246,80,15):FColor(218,175,65);
 if(Fluid && (FString(Key).StartsWith(TEXT("P_OT_DP")) || FString(Key).StartsWith(TEXT("P_V3_DP")))){
  const FString Part(Key);
  if(Part.Contains(TEXT("Water")))mFluidColor=Part.Contains(TEXT("Waste"))?FColor(106,126,92):Part.Contains(TEXT("Warm"))?FColor(83,186,179):FColor(60,145,220);
  else if(Part.Contains(TEXT("Sludge"))||Part.Contains(TEXT("BlackLiquor")))mFluidColor=FColor(84,66,54);
  else if(Part.Contains(TEXT("Glass")))mFluidColor=FColor(255,121,34);
  else if(Part.Contains(TEXT("Oil")))mFluidColor=Part.Contains(TEXT("Vegetable"))?FColor(222,198,61):FColor(111,77,41);
  else if(Part.Contains(TEXT("Brine")))mFluidColor=FColor(80,169,161);
  else if(Part.Contains(TEXT("Oxygen")))mFluidColor=FColor(96,173,235);
  else if(Part.Contains(TEXT("Nitrogen")))mFluidColor=FColor(139,115,199);
  else if(Part.Contains(TEXT("Chlorine")))mFluidColor=FColor(181,210,52);
  else if(Part.Contains(TEXT("Steam"))||Part.Contains(TEXT("Air")))mFluidColor=FColor(202,218,233);
  mGasColor=mFluidColor;
 }
}
void UHWCassiterite::Setup(UClass* Peer,const TCHAR* Details)
{
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(TEXT("Cassiterite"));
 mDescription=FText::FromString(Details);
 mForm=EResourceForm::RF_SOLID;mStackSize=EStackSize::SS_BIG;mCanBeDiscarded=true;mCategory=UFGItemDescriptor::GetCategory(Peer);
 UpdateCachedStackSize();
 mCompassTexture=mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),TEXT("P_V3_Cassiterite"));
 mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),TEXT("P_V3_Cassiterite"));
 mDepositMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),TEXT("Outcrop"));
 mCollectSpeedMultiplier=1;mPingColor=FLinearColor(.15f,.91f,.74f);
}
void UHWSeam::Setup(UClass* ParentOre,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details)
{
 // Keep the map's authored geology, collection effects and resource-specific hazards.
 // No asset is reimported or distributed from the game.
 auto* Host=ParentOre->GetDefaultObject<UFGResourceDescriptor>();
 for(TFieldIterator<FProperty> P(UFGResourceDescriptor::StaticClass());P;++P)
 {
  if(P->GetOwnerStruct()==UFGResourceDescriptor::StaticClass()||P->GetFName()==TEXT("mRadioactiveDecay")||P->GetFName()==TEXT("mEnergyValue"))
   P->CopyCompleteValue_InContainer(this,Host);
 }
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 mForm=EResourceForm::RF_SOLID;mStackSize=EStackSize::SS_BIG;mCanBeDiscarded=true;mCategory=UFGItemDescriptor::GetCategory(ParentOre);
 UpdateCachedStackSize();
 mCompassTexture=mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Key);
 mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),Key);
}
void UHWBuilding::Setup(UClass* Building,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 SortIndex,TSubclassOf<UFGBuildSubCategory> Section,bool IsGenerator)
{
 mBuildableClass=Building;mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 if(Building==AHWOutpostFoundation::StaticClass()){
  // The deck is assembled from many meshes. Both Build Gun views use its full render.
  auto* Icon=HWRiftArtwork::Outpost();
  mSmallIcon=mPersistentBigIcon=Icon?Icon:HWPlant::Art<UTexture2D>(TEXT("I_"),TEXT("P_V3_DPStructuralKit"));
 }else{
  const TCHAR* BodyName=HWPlant::BodyAsset(Key);
  HWPlant::Art<UStaticMesh>(TEXT("SM_"),BodyName);
  mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),FCString::Strncmp(BodyName,TEXT("Grid9_"),6)==0?Key:BodyName);
  if(Building==AHWPortableRift::StaticClass())mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),TEXT("P_V3_Mirror"));
 }
 // Retain the top-level Production and Power tabs. Every machine gets a specific submenu.
 const TCHAR* Peer=IsGenerator?TEXT("/Game/FactoryGame/Buildable/Factory/GeneratorCoal/Desc_GeneratorCoal.Desc_GeneratorCoal_C"):TEXT("/Game/FactoryGame/Buildable/Factory/ConstructorMk1/Desc_ConstructorMk1.Desc_ConstructorMk1_C");
 auto* Template=LoadClass<UFGItemDescriptor>(nullptr,Peer);
 if(Template)mCategory=UFGItemDescriptor::GetCategory(Template);
 if(!mCategory)mCategory=UHWBuildGroup::StaticClass();
 mSubCategories.Reset();
 mSubCategories.Add(Section);
 mMenuPriority=SortIndex+20;
}
void UHWPlan::Setup(const TCHAR* Title,const FBill& Needs,const FBill& Goods,float Seconds,UClass* Producer,UClass* Manual,UClass* Secondary)
{
 mDisplayNameOverride=true;mDisplayName=FText::FromString(Title);
 mIngredients=Needs;mProduct=Goods;mManufactoringDuration=Seconds;mManualManufacturingMultiplier=.5f;
 mProducedIn.Reset();mProducedIn.Emplace(Producer);if(Manual)mProducedIn.Emplace(Manual);if(Secondary)mProducedIn.Emplace(Secondary);
}
int32 AHWWorksPreview::GetRotationStep() const
{
 if(mBuildClass&&mBuildClass->IsChildOf(AHWGridDrill::StaticClass()))return 0;
 return Super::GetRotationStep();
}
bool AHWWorksPreview::TrySnapToActor(const FHitResult& Hit)
{
 if(mBuildClass&&mBuildClass->IsChildOf(AHWGridDrill::StaticClass())){
  extern AFGResourceNode* HWPoweredNode(UWorld*,FVector,AFGResourceNode*);
  auto* Node=HWPoweredNode(GetWorld(),Hit.ImpactPoint,Cast<AFGResourceNode>(Hit.GetActor()));
  if(!Node)return false;
  mSnappedBuilding=nullptr;
  mSnappedFloor=nullptr;
  mSnappedWall=nullptr;
  const auto Socket=Node->GetPlacementLocation(Node->GetActorLocation());
  const auto BaseYaw=Node->GetPlacementRotation(Node->GetActorLocation()).Yaw;
  SetActorLocationAndRotation(Socket,FRotator(0.,ApplyScrollRotationTo(BaseYaw),0.));
  return true;
 }
 extern bool HWSnapWorkshop(AActor*,const FHitResult&);
 if(mBuildClass&&mBuildClass->IsChildOf(AHWFieldStand::StaticClass())&&HWSnapWorkshop(this,Hit))return true;
 auto* Stand=Cast<AHWFieldStand>(Hit.GetActor());
 if(!Stand||!mSnapToGuideLines||!mBuildClass||!mBuildClass->IsChildOf(AHWFieldStand::StaticClass()))
  return Super::TrySnapToActor(Hit);
 const auto& Frame=Stand->GetActorTransform();
 const FVector P=Frame.InverseTransformPositionNoScale(Hit.ImpactPoint);
 const FVector Step=FMath::Abs(P.X)>FMath::Abs(P.Y)?FVector(P.X<0?-200:200,0,0):FVector(0,P.Y<0?-200:200,0);
 SetActorLocationAndRotation(Frame.TransformPositionNoScale(Step),Frame.GetRotation());
 return true;
}
void AHWWorksPreview::BeginPlay()
{
 Super::BeginPlay();
 if(!mBuildClass||!GetRootComponent())return;
 if(mBuildClass->IsChildOf(AHWGridDrill::StaticClass())){
  SetNeedsValidFloor(false);
  mUseBuildClearanceOverlapSnapp=false;
 }
 TArray<UObject*> Templates;
 mBuildClass->GetDefaultObject()->GetDefaultSubobjects(Templates);
 for(UObject* Object:Templates)
 {
  auto* Port=Cast<USceneComponent>(Object);
  if(!Port||(!Port->IsA<UFGFactoryConnectionComponent>()&&!Port->IsA<UFGPipeConnectionComponent>()))continue;
  // The machine body is identity relative to the building origin. Copy its
  // connector transform through the same path used for a Blueprint port.
  auto* Copy=FindObjectFast<USceneComponent>(this,Port->GetFName());
  if(!Copy)Copy=SetupComponent(GetRootComponent(),Port,Port->GetFName(),NAME_None);
  if(!Copy)continue;
  if(!Copy->IsRegistered())Copy->RegisterComponent();
  if(auto* Belt=Cast<UFGFactoryConnectionComponent>(Copy))mCachedFactoryConnectionComponents.AddUnique(Belt);
  if(auto* Pipe=Cast<UFGPipeConnectionComponent>(Copy))mCachedPipeConnectionComponents.AddUnique(Pipe);
 }
}
void AHWMachine::InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW,int32 In,int32 Out,int32 PipeIn,int32 PipeOut)
{
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 // Use the factory preview to show the game's directional frames and arrows
 // on the same connectors used by belts, pipes and alignment guidelines.
 mHologramClass=AHWWorksPreview::StaticClass();
 HWPlant::Envelopes(mClearanceData,IsA<AHWFieldStand>()?TEXT("Field"):(IsA<AHWFieldDrill>()?TEXT("FieldDrill"):Key),Length,Width,Height);mAllowColoring=mShouldApplyCustomizationData=true;
 mPowerConsumptionExponent=1.321928f;mCanChangePotential=true;mManufacturingSpeed=1;
 if(auto* Power=FindFProperty<FFloatProperty>(AFGBuildableFactory::StaticClass(),TEXT("mPowerConsumption")))Power->SetPropertyValue_InContainer(this,float(MW));
 auto* Frame=HWPlant::Body(this,Key);
 if(IsA<AHWFieldStand>()){
  CastChecked<AHWFieldStand>(this)->FitWorkshop(Frame,Key);
  mCanChangePotential=false;
  OverridePowerConsumption(false);
 }
 if(!mPowerInfo)mPowerInfo=CreateDefaultSubobject<UFGPowerInfoComponent>(TEXT("WorksPower"));
 WorksPlug=HWPlant::Terminal(this,Frame,Width,Height,false);
 for(int32 End=0;End<=1;++End)
 {
  const int32 Belts=End?Out:In,Total=Belts+(End?PipeOut:PipeIn);
  const double Pitch=FMath::Min(275.,(Width-230.)/FMath::Max(1,Total-1));
  for(int32 Idx=0;Idx<Total;++Idx)
  {
   const bool Pipe=Idx>=Belts;
   const FName Label(*FString::Printf(TEXT("%s%s%d"),Pipe?TEXT("Pipe"):TEXT("FactoryConnection"),End?TEXT("Output"):TEXT("Input"),Idx+1));
   USceneComponent* Port;
   if(Pipe)
   {
    auto* Hose=CreateDefaultSubobject<UFGPipeConnectionFactory>(Label);
    Hose->SetPipeConnectionType(End?EPipeConnectionType::PCT_PRODUCER:EPipeConnectionType::PCT_CONSUMER);
    Hose->SetConnectorClearance(54);Port=Hose;
   }
   else
   {
    auto* Belt=CreateDefaultSubobject<UFGFactoryConnectionComponent>(Label);
    Belt->SetDirection(End?EFactoryConnectionDirection::FCD_OUTPUT:EFactoryConnectionDirection::FCD_INPUT);
    Belt->SetConnectorClearance(IsA<AHWGridDrill>()?15:100);Port=Belt;
   }
   const double Face=(End?1.:-1.)*(Length*.5-(Pipe?0.:100.));
   FVector Position(Face,(Idx-(Total-1)*.5)*Pitch,Pipe?180:100);
   double Yaw=End?0.:180.;
   if(IsA<AHWGridDrill>()){
    Port->SetupAttachment(GetRootComponent());
    Port->SetRelativeLocation(FVector(200,0,100));
    BeltTrimOffsets.Add(Label,FVector(-10,0,0));
    continue;
   }
   bool GridHousing=false;
   #include "WorksSockets.inl"
   // Trim sits 62 cm inside the lip. The belt pin is 100 cm inside.
   if(GridHousing)BeltTrimOffsets.Add(Label,FVector(Pipe?-14.:38.,0.,0.));
   Port->SetupAttachment(Frame);Port->SetRelativeLocation(Position);
   Port->SetRelativeRotation(FRotator(0,Yaw,0));
  }
 }
 if(!IsA<AHWFieldStand>()&&!IsA<AHWFieldDrill>() && !mClearanceData.IsEmpty()){
  // Round the enclosing footprint outward symmetrically in 4 m increments.
  FBox Bounds(ForceInit);
  for(const auto& Volume:mClearanceData)Bounds+=Volume.ClearanceBox;
  auto HalfSize=[](double Low,double High){
   return FMath::CeilToDouble(FMath::Max(-Low,High)/200.)*200.;
  };
  const double X=HalfSize(Bounds.Min.X,Bounds.Max.X);
  const double Y=HalfSize(Bounds.Min.Y,Bounds.Max.Y);
  auto& Base=mClearanceData[0].ClearanceBox;
  Base.Min.X=-X; Base.Max.X=X;
  Base.Min.Y=-Y; Base.Max.Y=Y;
 }
}
void AHWGenerator::InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW)
{
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);mHologramClass=AFGGenericBuildableHologram::StaticClass();
 HWPlant::Envelopes(mClearanceData,IsA<AHWFieldStand>()?TEXT("Field"):(IsA<AHWFieldDrill>()?TEXT("FieldDrill"):Key),Length,Width,Height);mAllowColoring=mShouldApplyCustomizationData=true;
 mPowerProduction=float(MW);mCanChangePotential=false;
 if(!mClearanceData.IsEmpty()){
  auto& Base=mClearanceData[0].ClearanceBox;
  Base.Min.X=-(Base.Max.X=FMath::CeilToDouble(Length/400.)*200.);
  Base.Min.Y=-(Base.Max.Y=FMath::CeilToDouble(Width/400.)*200.);
 }
 if(!mPowerInfo)mPowerInfo=CreateDefaultSubobject<UFGPowerInfoComponent>(TEXT("WorksPower"));
 WorksPlug=HWPlant::Terminal(this,HWPlant::Body(this,Key),Width,Height,true);
}
void AHWMachine::PostInitializeComponents()
{
 Super::PostInitializeComponents();
 HWPlant::RegisterDeck(this,mAttachmentPoints);
 if(mAttachmentPoints.Num())mShouldShowAttachmentPointVisuals=true;
 if(WorksPlug&&mPowerInfo&&!WorksPlug->GetPowerInfo())WorksPlug->SetPowerInfo(mPowerInfo);
}
void AHWGenerator::PostInitializeComponents()
{
 Super::PostInitializeComponents();
 HWPlant::RegisterDeck(this,mAttachmentPoints);
 if(mAttachmentPoints.Num())mShouldShowAttachmentPointVisuals=true;
 if(WorksPlug&&mPowerInfo&&!WorksPlug->GetPowerInfo())WorksPlug->SetPowerInfo(mPowerInfo);
}
void AHWGenerator::Factory_StartPowerProduction_Implementation()
{
 if(mPowerInfo){mPowerInfo->SetFullBlast(true);mPowerInfo->SetDynamicProductionCapacity(mPowerProduction);}
}
void AHWGenerator::Factory_StopPowerProduction_Implementation()
{
 if(mPowerInfo)mPowerInfo->SetDynamicProductionCapacity(0);
}
void AHWGenerator::Factory_TickPowerProduction_Implementation(float dt)
{
 if(mPowerInfo)mPowerInfo->SetDynamicProductionCapacity(mPowerProduction);
}

void UHWStock::Fabricate(UClass* Original,const TCHAR* Name,const TCHAR* Details,const TCHAR* Art)
{
 auto* Host=Original->GetDefaultObject<UFGItemDescriptor>();
 // Preserve the physical stack, radiation and presentation defaults for compatible parts.
 for(TFieldIterator<FProperty> P(UFGItemDescriptor::StaticClass());P;++P)
  if(P->GetOwnerStruct()==UFGItemDescriptor::StaticClass()&&!P->HasAnyPropertyFlags(CPF_Transient|CPF_InstancedReference|CPF_ContainsInstancedReference))
   P->CopyCompleteValue_InContainer(this,Host);
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Name);
 mDescription=FText::FromString(Details);
 mCategory=UFGItemDescriptor::GetCategory(Original);
 if(*Art){
  mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Art);
  mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),Art);
 }
 UpdateCachedStackSize();
}



#include "OutpostFootprint.h"
extern const TCHAR* HWOutpostDeck();

AHWOutpostFoundation::AHWOutpostFoundation()
{
 mAllowColoring=mShouldApplyCustomizationData=true;
 mHologramClass=AHWOutpostPreview::StaticClass();
 mDisplayName=NSLOCTEXT("Overtime","OutpostName","Outpost");
 mDescription=NSLOCTEXT("Overtime","OutpostHelp","Landing platform with a HUB terminal, two biomass burner bays, drive workshop docks and a Rift console.");
 auto* Model=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("LandingDeck"));
 if(GetRootComponent())Model->SetupAttachment(GetRootComponent());
 else SetRootComponent(Model);
 const TCHAR* Key=HWOutpostDeck();
 ConstructorHelpers::FObjectFinder<UStaticMesh> Deck(*FString::Printf(TEXT("/Highwater/Works/%s.%s"),Key,Key));
 Model->SetStaticMesh(Deck.Object);
 Model->SetRelativeLocation(FVector(0,0,HWOutpostFootprint::DeckRise));
 Model->SetCollisionProfileName(TEXT("NoCollision"));
 LandingMesh=Model;
 DeckFrame=CreateDefaultSubobject<USceneComponent>(TEXT("AssemblyOrigin"));
 DeckFrame->SetupAttachment(GetRootComponent());
 DeckFrame->SetRelativeLocation(FVector(0,0,HWOutpostFootprint::DeckRise+55.));
 // Only reserve the surface structures. The buried shaft never blocks placement.
 auto Region=[this](FVector Min,FVector Max){
  FFGClearanceData Bounds;
  Bounds.ClearanceBox=FBox(Min,Max+FVector(0,0,HWOutpostFootprint::DeckRise));
  mClearanceData.Add(Bounds);
 };
 Region(FVector(-1620,-1620,1),FVector(1620,1620,580));
 Region(FVector(1620,-938,1),FVector(2980,938,860));
 for(const auto& E:HWOutpostFootprint::Extensions){
  Region(FVector(E.Start,E.Lateral-E.HalfWidth,1),FVector(E.End,E.Lateral+E.HalfWidth,E.Top));
  mClearanceData.Last().RelativeTransform.SetRotation(FRotator(0.,E.Yaw,0.).Quaternion());
 }
 Region(FVector(-3537,-1849,1),FVector(-2301,1849,300));
 Region(FVector(-2301,-411,1),FVector(-1620,411,200));
}

bool AHWOutpostPreview::CanDeploy() const
{
 auto* Site=GetWorld()->GetSubsystem<UHighwaterWorld>();
 return Site&&Site->Book.IsValid()&&Site->Book->NeedsOutpost()&&!Site->Landing.IsValid()&&!Site->Platform.IsValid();
}
bool AHWOutpostPreview::FitTerrain(bool AllowMove)
{
 // Sample the constructed Classic regions, including rotated wings. The
 // workshop floor is 55 cm above the landing mesh's saved origin.
 constexpr double Deck=HWOutpostFootprint::DeckRise+55.;
 constexpr double Limit=1800.;
 auto* World=GetWorld();
 if(!World)return false;
 const FVector Origin=GetActorLocation();
 const FTransform Pose(FRotator(0.,GetActorRotation().Yaw,0.),Origin);
 FCollisionQueryParams Query(SCENE_QUERY_STAT(HWOutpostTerrain),false,this);
 for(auto* Child:GetHologramChildren())Query.AddIgnoredActor(Child);
 double Height=Origin.Z;
 for(const auto& Area:GetDefault<AHWOutpostFoundation>()->SurfaceRegions()){
  const auto& Box=Area.ClearanceBox;
  const auto Frame=Area.RelativeTransform*Pose;
  const int32 Columns=FMath::Max(1,FMath::CeilToInt(Box.GetSize().X/240.));
  const int32 Rows=FMath::Max(1,FMath::CeilToInt(Box.GetSize().Y/240.));
  for(int32 I=0;I<=Columns;++I)for(int32 J=0;J<=Rows;++J){
   const auto Point=Frame.TransformPosition(FVector(FMath::Lerp(Box.Min.X,Box.Max.X,double(I)/Columns),
                                                   FMath::Lerp(Box.Min.Y,Box.Max.Y,double(J)/Rows),0.));
   FHitResult Hit;
   if(!World->LineTraceSingleByChannel(Hit,Point+FVector(0,0,Limit+1200.),Point-FVector(0,0,Deck+Limit),ECC_Visibility,Query))continue;
   if(!Hit.GetComponent()||Hit.GetComponent()->Mobility!=EComponentMobility::Static||Cast<AFGBuildable>(Hit.GetActor()))continue;
   if(Hit.bStartPenetrating)return false;
   Height=FMath::Max(Height,Hit.ImpactPoint.Z+40.-Deck);
   if(Height-Origin.Z>Limit-20.)return false;
  }
 }
 if(Height-Origin.Z<=1.)return true;
 return AllowMove&&SetActorLocation(FVector(Origin.X,Origin.Y,Height),false,nullptr,ETeleportType::TeleportPhysics);
}
void AHWOutpostPreview::CheckValidPlacement()
{
 const bool Fits=FitTerrain(!IsHologramLocked());
 Super::CheckValidPlacement();
 if(!Fits)AddConstructDisqualifier(UFGCDInvalidPlacement::StaticClass());
 else{
  TArray<TSubclassOf<UFGConstructDisqualifier>> Reasons;
  GetConstructDisqualifiers(Reasons);
  if(Reasons.Remove(UFGCDInvalidFloor::StaticClass())){
   // A raised deck may stand on its feet. Keep all other native blockers.
   const auto Centre=GetActorLocation();
   FHitResult Hit;
   if(GetWorld()->LineTraceSingleByChannel(Hit,Centre+FVector(0,0,190),Centre-FVector(0,0,1800),ECC_Visibility,
      FCollisionQueryParams(SCENE_QUERY_STAT(HWOutpostSupport),false,this))&&Hit.ImpactNormal.Z>=.55&&Hit.GetComponent()&&
      (Cast<AFGBuildableFoundation>(Hit.GetActor())||(!Cast<AFGBuildable>(Hit.GetActor())&&Hit.GetComponent()->Mobility==EComponentMobility::Static))){
    ResetConstructDisqualifiers();
    for(const auto& Reason:Reasons)AddConstructDisqualifier(Reason);
   }
  }
 }
 if(!CanDeploy())AddConstructDisqualifier(UHWOneOutpost::StaticClass());
}

AActor* AHWOutpostPreview::Construct(TArray<AActor*>& OutActors,FNetConstructionID ID)
{
 auto* Site=GetWorld()->GetSubsystem<UHighwaterWorld>();
 auto* Built=Super::Construct(OutActors,ID);
 if(Built&&HasAuthority()&&Site&&Site->Book.IsValid()){
  Site->Book->Site=Built->GetActorLocation()+FVector(0,0,HWOutpostFootprint::DeckRise);
  Site->Book->SiteYaw=Built->GetActorRotation().Yaw;
  Site->Book->Expedition=FMath::Max(1,Site->Book->Expedition);
  Site->Book->bOutpostPacked=false;
  Site->SiteStage=-1;
  Site->NativeCheck=0;
  Site->SiteRefresh=0;
  Site->bBoard=false;

  // Keep the native save and swatch owner. Only the preview shell retires.
  Site->Landing=Cast<AHWOutpostFoundation>(Built);
 }
 return Built;
}

bool HWRetiredPlan(FName Key)
{
 static const TSet<FName> Retired={
  TEXT("Recipe_TradingPost_C"),TEXT("Recipe_SpaceElevator_C"),TEXT("Recipe_WorkBench_C"),
  TEXT("Recipe_MinerMk1_C"),TEXT("Recipe_MinerMk2_C"),TEXT("Recipe_MinerMk3_C"),
  TEXT("Recipe_PortableMiner_C"),TEXT("Recipe_Alternate_AutomatedMiner_C"),
  TEXT("Recipe_ConstructorMk1_C"),TEXT("Recipe_SmelterBasicMk1_C"),TEXT("Recipe_SmelterMk1_C"),
  TEXT("Recipe_AssemblerMk1_C"),TEXT("Recipe_ManufacturerMk1_C"),TEXT("Recipe_OilRefinery_C"),
  TEXT("Recipe_Packager_C"),TEXT("Recipe_Blender_C"),TEXT("Recipe_HadronCollider_C"),
  TEXT("Recipe_Converter_C"),TEXT("Recipe_QuantumEncoder_C"),TEXT("Recipe_GeneratorAlienPower_C")
 };
 return Retired.Contains(Key);
}
extern void HWGuideLanding(UWorld*,bool);
extern int HWTraining(UWorld* World);
extern UClass* HWLesson(int Index);
extern void HWOutpostUtilities(UWorld* World,int Order);

// Replace the ore at its source. Never exchange stacks already carried by a
// player or touch the salvage on exploration wrecks.
static void HWLandingKit(UWorld* World,AHWLogbook* Ledger)
{
 if(!Ledger||!Ledger->HasAuthority()||Ledger->Expedition||Ledger->bOutpostKitIssued)return;
 auto* Intro=AFGTutorialIntroManager::Get(World);
 if(!Intro)return;
 auto* Kit=UHWOutpostKit::StaticClass();
 const auto* PodField=FindFProperty<FObjectPropertyBase>(Intro->GetClass(),TEXT("mStartingPod"));
 auto* Pod=PodField?Cast<AFGStartingPod>(PodField->GetObjectPropertyValue_InContainer(Intro)):nullptr;
 if(!IsValid(Pod)&&!Intro->GetIsTutorialCompleted()){
  for(TActorIterator<AFGStartingPod> It(World);It;++It){Pod=*It;break;}
 }
 if(IsValid(Pod)&&!Pod->IsActorBeingDestroyed()){
  const auto* Loot=FindFProperty<FArrayProperty>(Pod->GetClass(),TEXT("mDismantleStacks"));
  const auto* Entry=Loot?CastField<FStructProperty>(Loot->Inner):nullptr;
  if(Entry&&Entry->Struct==FInventoryStack::StaticStruct()){
   auto& Stacks=*Loot->ContainerPtrToValuePtr<TArray<FInventoryStack>>(Pod);
   bool Found=false;
   for(auto& Stack:Stacks){
    auto* Item=Stack.Item.GetItemClass().Get();
    if(Item==Kit)return;
    if(!Item||Item->GetFName()!=TEXT("Desc_OreIron_C"))continue;
    Stack=FInventoryStack(1,Kit);
    Found=true;
    break;
   }
   if(Found){
    TArray<FInventoryStack> Refund;
    IFGDismantleInterface::Execute_GetDismantleRefund(Pod,Refund,false);
    int Kits=0,Iron=0;
    for(const auto& Stack:Refund){
     auto* Item=Stack.Item.GetItemClass().Get();
     if(Item==Kit)Kits+=Stack.NumItems;
     if(Item&&Item->GetFName()==TEXT("Desc_OreIron_C"))Iron+=Stack.NumItems;
    }
    UE_LOG(LogHighwater,Display,TEXT("Outpost pod salvage kits=%d iron=%d"),Kits,Iron);
   }
  }
  return;
 }
 // Older pre-placement saves and skipped onboarding have no pod left.
 // Let the native starting inventory/refund win, and retry a full bag.
 auto* Dismantled=FindFProperty<FBoolProperty>(Intro->GetClass(),TEXT("mDidDismantleDropPod"));
 if(!Intro->GetIsTutorialCompleted()&&!(Dismantled&&Dismantled->GetPropertyValue_InContainer(Intro)))return;
 auto* PC=World->GetFirstPlayerController();
 auto* Player=PC?Cast<AFGCharacterPlayer>(PC->GetPawn()):nullptr;
 auto* Bag=Player?Player->GetInventory():nullptr;
 if(!Bag)return;
 const int Have=Bag->GetNumItems(Kit);
 if(!Have&&Bag->AddStack(FInventoryStack(1,Kit),false)!=1)return;
 Ledger->bOutpostKitIssued=true;
 UE_LOG(LogHighwater,Display,TEXT("Outpost kit available=%d fallback=%d"),Bag->GetNumItems(Kit),int(!Have));
}

void HWRegisterOutpostRecipe(UModContentRegistry* Registry)
{
 // PostLoadGame validates saved recipes before the first workshop update.
 // Register the definition here. The kit and world state still govern availability.
 if(GetDefault<UHWPlaceOutpost>()->GetProducts().IsEmpty()){
  auto* Gun=LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Equipment/BuildGun/BP_BuildGun.BP_BuildGun_C"));
  if(!Gun)return;
  GetMutableDefault<UHWBuildOutpost>()->Setup(AHWOutpostFoundation::StaticClass(),TEXT("Outpost"),TEXT("Outpost"),TEXT("Deploy the HUB, two biomass burner bays, workshop platforms and Rift terminal. One per world."),0,UHWSectionWorkshop::StaticClass(),false);
  GetMutableDefault<UHWPlaceOutpost>()->Setup(TEXT("Outpost"),{FItemAmount(UHWOutpostKit::StaticClass(),1)},{FItemAmount(UHWBuildOutpost::StaticClass(),1)},1,Gun);
 }
 Registry->RegisterRecipe(TEXT("Highwater"),UHWPlaceOutpost::StaticClass());
}

void UHighwaterWorld::MaintainOutpostMenu()
{
 auto* RM=AFGRecipeManager::Get(GetWorld());
 if(!RM||GetDefault<UHWPlaceOutpost>()->GetProducts().IsEmpty())return;
 auto* Recipe=UHWPlaceOutpost::StaticClass();
 // The engine may grant the full tutorial set when the drop sequence is skipped.
 // Reconstruct the build menu from saved Outpost progress instead of accepting
 // those grants as evidence of delivered shipments.
 const int Order=FMath::Max(Book.IsValid()?Book->Expedition:0,ShotIndex);
 const auto& List=RM->GetAllAvailableRecipes();
 if(!ShotIndex){
  HWLandingKit(GetWorld(),Book.Get());
  HWGuideLanding(GetWorld(),Order>0);
 }
 const int Course=ShotIndex>0?6:(Order>0?HWTraining(GetWorld()):-1);
 if(!ShotIndex&&Book.IsValid()&&Order<=1){
  auto* Intro=AFGTutorialIntroManager::Get(GetWorld());
  if(Intro){
   const bool Skip=Intro->ShouldSkipOnboarding();
   if(!Order&&!Skip&&!Intro->GetIsTutorialCompleted()){
    auto* PC=Cast<AFGPlayerController>(GetWorld()->GetFirstPlayerController());
    auto* Step=Intro->GetCurrentOnboardingStep();
    if(Book->bOutpostKitIssued&&!KitSpoken&&!Book->bKitAnnounced){
     KitSpoken=true;
     Inbox.Remove(TEXT("Exp33"));
     Queue(TEXT("Exp34"));
    }else if(!Book->bOutpostKitIssued&&!LandingSpoken&&!Book->bLandingAnnounced&&Intro->GetIsIntroSequenceDone()
             &&PC&&!PC->IsPlayingIntroSequence()&&Step&&Step->LegacyID!=EIntroTutorialSteps::ITS_INTRO){
     UE_LOG(LogHighwater,Display,TEXT("Outpost landing: pod sequence complete, queuing Exp33 at %s"),*Step->GetName());
     LandingSpoken=true;
     Queue(TEXT("Exp33"));
    }
   }
   if(Order==1&&LastInduction!=Course){
    const int32 Previous=LastInduction;
    LastInduction=Course;
    if(Previous<0){
     Inbox.Remove(TEXT("Exp33"));Inbox.Remove(TEXT("Exp34"));
     if(Skip)Queue(TEXT("Exp35"));
     else if(Course==0)Queue(TEXT("Exp0"));
    }else if(!Skip&&Course>Previous&&Course<6){
     UnlockChime();
     Queue(FString::Printf(TEXT("Exp%d"),27+Course));
    }
   }
  }
 }
 if(LandingOrders.IsEmpty()){
  for(int Gate=0;Gate<=6;++Gate){
   auto* Schema=HWLesson(Gate);
   if(!Schema)continue;
   for(auto* Reward:UFGSchematic::GetUnlocks(Schema))if(auto* Unlock=Cast<UFGUnlockRecipe>(Reward))
    for(auto Plan:Unlock->GetRecipesToUnlock())if(Plan&&!LandingOrders.Contains(Plan))LandingOrders.Add(Plan,Gate);
  }
 }
 FPlans Hide;
 for(auto Plan:List)if(Plan&&(HWRetiredPlan(Plan->GetFName())||(LandingOrders.Contains(Plan)&&Course<LandingOrders.FindRef(Plan))))Hide.Add(Plan);
 if(Hide.Num())RM->RemoveAvailableRecipes(Hide);
 for(const auto& Entry:LandingOrders)if(Course>=Entry.Value&&!List.Contains(Entry.Key))RM->AddAvailableRecipe(Entry.Key);
 extern void HWScannerAccess(UWorld*,int);
 HWScannerAccess(GetWorld(),Course);
 HWFieldDrillPlans(GetWorld(),Order);
 HWOutpostUtilities(GetWorld(),Order);
 // Sampling also looks up the available recipe. Enforce uniqueness in the
 // hologram and authoritative construct path, never by hiding the recipe.
 if(!List.Contains(Recipe)){
  RM->AddAvailableItemDescriptor(UHWOutpostKit::StaticClass());
  RM->AddAvailableItemDescriptor(UHWBuildOutpost::StaticClass());
  RM->AddAvailableRecipe(Recipe);
  UE_LOG(LogHighwater,Display,TEXT("Outpost Build Gun entry %d, retired %d original entries"),int(List.Contains(Recipe)),Hide.Num());
 }
}
