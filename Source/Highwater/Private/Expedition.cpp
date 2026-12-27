#include "WorksCatalog.h"
#include "OutpostOptions.h"
#include "Registry/ModContentRegistry.h"
#include "FGCharacterPlayer.h"
#include "FGInventoryComponent.h"
#include "FGItemPickup.h"
#include "FGSchematicManager.h"
#include "FGGamePhaseManager.h"
#include "FGGamePhase.h"
#include "FGRecipeManager.h"
#include "Engine/World.h"
#include "Engine/Engine.h"
#include "Engine/StaticMesh.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Buildables/FGBuildableStorage.h"
#include "Misc/Paths.h"
#include "UnrealClient.h"
#include "Misc/CommandLine.h"
#include "EngineUtils.h"
#include "Buildables/FGBuildable.h"
#include "OutpostFootprint.h"
namespace Expedition {
 struct FStep{const TCHAR* Name;const TCHAR* Path;int32 Phase;};
 const FStep Steps[]={
 #include "ExpeditionSteps.inl"
 };
 constexpr int32 Count=UE_ARRAY_COUNT(Steps);
 int Rings(int S){int N=0;for(int I=0;I<S&&I<Count;++I)if(!*Steps[I].Path)++N;return N;}
 UClass* OrderClass(int N){

  if(N==2)return UHWRiftCommission::StaticClass();
  return N>=0&&N<Count&&*Steps[N].Path?LoadClass<UFGSchematic>(nullptr,Steps[N].Path):nullptr;
 }
 // The rear work deck, causeway and stairs are above-ground structures.
 // Never run placement queries against the subterranean lining.
 template<class Sample>
 bool WorkshopFootprint(Sample Test){
  for(const auto& E:HWOutpostFootprint::Extensions){
   const FVector Radial=E.Axis(),Side(-Radial.Y,Radial.X,0.);
   for(double Sign:{-1.,1.}){
    if(E.Yaw==0.){
     if(!Test(FVector(3393.8,E.Lateral+235.7*Sign,0.)))return false;
    }else if(FMath::Abs(E.Yaw)==120.){
     if(!Test(Radial*1650.+Side*(828.3*Sign)))return false;
     for(double X:{2230.,2810.,3390.,3970.})
      for(double Y:{319.,894.})if(!Test(Radial*X+Side*(Y*Sign)))return false;
     if(!Test(Radial*4270.+Side*(826.*Sign)))return false;
    }else{
     for(double X:{2258.,2826.,3394.,3900.})
      if(!Test(Radial*X+Side*(251.4*Sign)))return false;
    }
   }
  }
  for(double X:{-2325.,-2643.,-2919.,-3188.,-3510.})
   for(double Y:{-1780.,-1480.,-888.,-296.,0.,296.,888.,1480.,1780.})
    if(!Test(FVector(X,Y,0.)))return false;
  for(double Y:{-247.,0.,247.})
   for(double X:{-1930.,-3650.,-3885.})
    if(!Test(FVector(X,Y,0.)))return false;
  return true;
 }
 bool WalkPreview(){
  static const bool Enabled=FParse::Param(FCommandLine::Get(),TEXT("RiftWalk"))&&FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay"));
  return Enabled;
 }
}
#include "FGGameState.h"
#include "OutpostCompass.inl"
#include "FGStorySubsystem.h"
#include "FGOnboardingStep.h"
#include "FGTutorialIntroManager.h"
#include "FGPlayerController.h"
#include "UI/FGGameUI.h"
#include "UI/FGInteractWidget.h"
#include "RiftList.inl"
#include "Components/TextBlock.h"
#include "Components/RichTextBlock.h"
#include "Internationalization/PolyglotTextData.h"
#include "Internationalization/TextLocalizationManager.h"
#include "Internationalization/Internationalization.h"
#include "Internationalization/Culture.h"

static void HWObjective(bool Packed,bool Ready)
{
 // The game writes this localized text again on every phase refresh. Use its
 // exact localization identity (including the spelling in the shipped key).
 static int32 Last=-1;
 const int32 Mode=Packed?0:Ready?2:1;
 if(Last==Mode)return;
 const FString Label=Packed?TEXT("Place the Outpost"):Ready?TEXT("Supply the Rift"):TEXT("Commission Rift I at the Outpost");
 auto Rename=[&](const TCHAR* Key,const TCHAR* Source){
  FPolyglotTextData Entry(ELocalizedTextSourceCategory::Game,TEXT("General_UI"),Key,Source,TEXT("en"));
  Entry.AddLocalizedString(TEXT("en"),Label);
  Entry.AddLocalizedString(FInternationalization::Get().GetCurrentLanguage()->GetName(),Label);
  FTextLocalizationManager::Get().RegisterPolyglotTextData(Entry);
 };
 Rename(TEXT("Game/ToDoList/BuildHUB"),TEXT("Build the HUB"));
 Rename(TEXT("Game/ToDoList/BuildSpaceElelvator"),TEXT("Build the Space Elevator"));
 Last=Mode;
}
#include "EnhancedInputSubsystems.h"
#include "InputAction.h"
#include "OutpostPower.inl"
#include "TimerManager.h"

bool AHWOutpostFoundation::CanDismantle_Implementation() const
{
 auto* Site=GetWorld()?GetWorld()->GetSubsystem<UHighwaterWorld>():nullptr;
 return Site&&Site->Book.IsValid()&&Site->Platform.Get()==this&&!Site->Book->bOutpostPacked;
}

void AHWOutpostFoundation::GetDismantleRefund_Implementation(TArray<FInventoryStack>& Refund,bool NoCost) const
{
 // The one-time pod salvage is the sole construction cost. The native
 // dismantler handles full inventories and the children's own contents.
 if(!NoCost)Refund.Emplace(1,UHWOutpostKit::StaticClass());
}

void AHWOutpostFoundation::GetChildDismantleActors_Implementation(TArray<AActor*>& OutChildren) const
{
 Super::GetChildDismantleActors_Implementation(OutChildren);
 auto* Site=GetWorld()?GetWorld()->GetSubsystem<UHighwaterWorld>():nullptr;
 if(!Site||Site->Platform.Get()!=this||!Site->Book.IsValid())return;
 // Only the two integrated generators belong to the platform. Placed
 // workshop stands, drills and storage are independent player buildings.
 for(auto& Burner:Site->Book->OutpostBurners)if(IsValid(Burner.Get()))OutChildren.AddUnique(Burner.Get());
}

void AHWOutpostFoundation::Dismantle_Implementation()
{
 if(HasAuthority()){
  if(!CanDismantle_Implementation())return;
  auto* W=GetWorld();
  auto* Site=W->GetSubsystem<UHighwaterWorld>();
  auto* Ledger=Site->Book.Get();
  Ledger->bOutpostPacked=true;
  ReleaseRiftDisplay();
  Ledger->RiftFeed=nullptr;
  Ledger->OutpostBurners.Reset();
  W->GetTimerManager().ClearTimer(Site->RigTimer);
  Site->SiteStream.Reset();
  Site->Platform.Reset();Site->Landing.Reset();
  Site->SiteParts.Reset();Site->SiteRows.Reset();
  Site->SiteStage=-1;Site->VisualOrder=0;Site->SiteRift=0;
  Site->SiteSequence=false;Site->SiteDeploy=Site->SitePulse=-100.;
  Site->ActiveDesk=0;Site->DeskOpen=false;
  Site->SiteText=TEXT("Outpost packed. Use the Build Gun to redeploy it.");
  HWOutpostCompass(W,Ledger->Site,true);
  if(Site->NativeRift.IsValid())Site->NativeRift->Destroy();
  if(Site->NativeHub.IsValid())Site->NativeHub->Destroy();
  Site->NativeRift.Reset();Site->NativeHub.Reset();
  if(auto* State=W->GetGameState<AFGGameState>()){
   State->SetIsTradingPostBuilt(false);
   State->SetIsSpaceElevatorBuilt(false);
  }
  UE_LOG(LogHighwater,Display,TEXT("Outpost packed at campaign order %d"),Ledger->Expedition);
 }
 Super::Dismantle_Implementation();
}

#include "RiftReward.inl"
#include "Industry.h"
#include "Industry.inl"
#include "Journey.inl"
#include "Narrative/FGMessage.h"
#include "AkAudioEvent.h"
#include "Blueprint/WidgetBlueprintLibrary.h"
#include "Blueprint/UserWidget.h"

bool UHWRiftDeliveryGate::AreDependenciesMet(UObject* Context) const
{
 auto* World=Context?Context->GetWorld():nullptr;
 if(!World)return false;
 auto* Manager=AFGGamePhaseManager::Get(World);
 auto* Phase=Manager?Manager->GetCurrentGamePhase():nullptr;
 if(!Phase)return false;
 return Phase->mLastTierOfPhase>=Required+1;
}

void HWRegisterOutpostOrders(UModContentRegistry* Registry)
{
 using namespace Expedition;
 HWRegisterOutpostRecipe(Registry);
 HWRegisterDrillRecipes(Registry);
 HWRebuildRewards();
 HWIndustry(Registry);
 // Keep the original schematic identities and paid amounts. The same
 // assignments drive the native tier tabs and the production route audit.
 auto Place=[](UClass* Schema,int Tier){
  if(!Schema)return;
  Expedition::PreviousTiers.FindOrAdd(Schema,UFGSchematic::GetTechTier(Schema));
  FindFProperty<FIntProperty>(Schema,TEXT("mTechTier"))->SetPropertyValue_InContainer(Schema->GetDefaultObject(),Tier);
 };
 #include "RiftTiers.inl"
 LimitTier(LoadObject<UFGGamePhase>(nullptr,TEXT("/Game/FactoryGame/GamePhases/GP_Project_Assembly_Phase_0.GP_Project_Assembly_Phase_0")),1);
 auto* Sphere=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Prototype/WAT/Desc_WAT2.Desc_WAT2_C"));
 auto* Gun=LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Equipment/BuildGun/BP_BuildGun.BP_BuildGun_C"));
 if(!Sphere||!Gun)return;
 GetMutableDefault<UHWRiftCommission>()->Setup(Steps[2].Name,
  TEXT("Craft the Object Scanner at the Equipment Workshop and select Mercer Sphere. Install one Sphere here to deploy the Rift. Send the Orbital Frame at the outdoor console to open Tier 2."),
  1,TEXT("RiftColumn1"),{{UHWPartSheet::StaticClass(),16},{UHWPartGear::StaticClass(),8},{UHWProductWire::StaticClass(),30},{UHWPartCore::StaticClass(),4},{Sphere,1}},
  {HWLesson(6)},{},0);
 Registry->RegisterSchematic(TEXT("Highwater"),OrderClass(2));
 const TCHAR* Detail=TEXT("A field-scale Rift receiver. Placement prototype only. Linking and transport are offline.");
 GetMutableDefault<UHWBuildPortableRift>()->Setup(AHWPortableRift::StaticClass(),TEXT("FieldFurnace"),TEXT("Portable Rift"),Detail,16,UHWSectionWorkshop::StaticClass(),false);
 GetMutableDefault<UHWPlacePortableRift>()->Setup(TEXT("Portable Rift"),{{Sphere,1},{UHWPartRack::StaticClass(),2},{UHWProductCable::StaticClass(),16},{UHWProductModularFrame::StaticClass(),4}},{{UHWBuildPortableRift::StaticClass(),1}},1,Gun);
 GetMutableDefault<UHWPortableSurvey>()->Setup(TEXT("Outpost / Portable receiver"),Detail,5,TEXT("P_V3_Mirror"),
  {{UHWPartRack::StaticClass(),1},{UHWProductCable::StaticClass(),12}},{OrderClass(12)},{UHWPlacePortableRift::StaticClass()},90);
 Registry->RegisterSchematic(TEXT("Highwater"),UHWPortableSurvey::StaticClass());
 // Retain the native identities for tutorial completion, saves and tier locks.
 auto Require=[](UClass* Schema,UClass* Parent){
  if(!Schema||!Parent)return;
  auto* CDO=Schema->GetDefaultObject();
  auto* Field=FindFProperty<FArrayProperty>(Schema,TEXT("mSchematicDependencies"));
  auto& Deps=*Field->ContainerPtrToValuePtr<TArray<TObjectPtr<UFGAvailabilityDependency>>>(CDO);
  if(!Deps.ContainsByPredicate([](const auto& Dep){return Dep&&Dep->IsA(UHWGate::StaticClass());})){
   auto* Gate=NewObject<UHWGate>(CDO);
   Gate->Link({Parent});
   Deps.Add(Gate);
  }
  if(auto* Flag=FindFProperty<FBoolProperty>(Schema,TEXT("mDependenciesBlocksSchematicAccess")))Flag->SetPropertyValue_InContainer(CDO,true);
 };
 // Retain the existing delivery gates on saves that already have them.
 for(int N:{21,25}){
  auto* Schema=OrderClass(N);
  auto* CDO=Schema->GetDefaultObject();
  auto* Field=FindFProperty<FArrayProperty>(Schema,TEXT("mSchematicDependencies"));
  auto& Deps=*Field->ContainerPtrToValuePtr<TArray<TObjectPtr<UFGAvailabilityDependency>>>(CDO);
  if(!Deps.ContainsByPredicate([](const auto& Dep){return Dep&&Dep->IsA(UHWRiftDeliveryGate::StaticClass());})){
   auto* Gate=NewObject<UHWRiftDeliveryGate>(CDO);
   Gate->Required=Rings(N);Deps.Add(Gate);
  }
  if(auto* Flag=FindFProperty<FBoolProperty>(Schema,TEXT("mDependenciesBlocksSchematicAccess")))Flag->SetPropertyValue_InContainer(CDO,true);
 }
 for(int N:{3,4,5,6,7,10,11,12,15,16,19})Require(OrderClass(N),OrderClass(N-1));
}

// The last vanilla voice starts before the landing step. Fade the pod event
// before that line, leaving the sequence, controls and tutorial intact.
void HWEndPodPresentation(UWorld* W,int32 FadeMs)
{
 auto* PodAudio=LoadObject<UAkAudioEvent>(nullptr,TEXT("/Game/WwiseAudio/Events/Cinematics/DropPod/Play_Cinematic_DropPod.Play_Cinematic_DropPod"));
 if(PodAudio)PodAudio->ExecuteAction(EAkActionOnEventType::Stop,nullptr,0,FadeMs);
 int32 Hidden=0;
 if(auto* Cutscene=FindObject<UClass>(nullptr,TEXT("/Game/FactoryGame/Interface/UI/Message/BPW_CutsceneSubtitles.BPW_CutsceneSubtitles_C"))){
  TArray<UUserWidget*> Captions;
  UWidgetBlueprintLibrary::GetAllWidgetsOfClass(W,Captions,Cutscene,false);
  const auto* Field=FindFProperty<FObjectPropertyBase>(Cutscene,TEXT("mMessage"));
  for(auto* Caption:Captions){
   auto* Message=Field?Field->GetObjectPropertyValue_InContainer(Caption):nullptr;
   if(!IsValid(Message)||Message->GetPathName()!=TEXT("/Game/FactoryGame/Narrative/IntroSequence/MSG_IntroSequence.MSG_IntroSequence"))continue;
   // Let the widget finish its own timers and release itself normally.
   Caption->SetRenderOpacity(0.f);
   ++Hidden;
  }
 }
 UE_LOG(LogHighwater,Display,TEXT("Outpost landing: drop pod event=%d intro captions retired=%d fadeMs=%d"),int(PodAudio!=nullptr),Hidden,FadeMs);
}

void HWGuideLanding(UWorld* W,bool Built)
{
 auto* Intro=AFGTutorialIntroManager::Get(W);
 if(!Intro||Intro->GetIsTutorialCompleted()||Intro->ShouldSkipOnboarding())return;
 auto* Step=Intro->GetCurrentOnboardingStep();
 using ID=EIntroTutorialSteps;
 const bool Landed=Intro->GetIsIntroSequenceDone();
 static TWeakObjectPtr<AFGTutorialIntroManager> LastIntro;
 static TWeakObjectPtr<UFGOnboardingStep> LastStep;
 static bool WasLanded=false;
 static double ChangedAt=0.;
 if(LastIntro.Get()!=Intro||LastStep.Get()!=Step||WasLanded!=Landed){
  // Retire any late-created subtitle and cover skipped exits.
  if(Landed&&!WasLanded&&LastIntro.Get()==Intro&&W->GetNetMode()!=NM_DedicatedServer)
   HWEndPodPresentation(W,0);
  // The pod can post its landing VO outside the narrative queue.
  if(Landed&&W->GetNetMode()!=NM_DedicatedServer&&(LastIntro.Get()!=Intro||!WasLanded||(Step&&Step->LegacyID==ID::ITS_INTRO))){
   if(auto* Msg=LoadObject<UFGMessage>(nullptr,TEXT("/Game/FactoryGame/Narrative/Onboarding/MSG_Onboarding_Landing.MSG_Onboarding_Landing"))){
    TSet<UAkAudioEvent*> Events;
    if(auto* Event=Msg->mAudioEvent.LoadSynchronous())Events.Add(Event);
    for(const auto& Line:Msg->mDialogueData)if(IsValid(Line.AudioEvent))Events.Add(Line.AudioEvent.Get());
    for(auto* Event:Events)Event->ExecuteAction(EAkActionOnEventType::Stop,nullptr);
    UE_LOG(LogHighwater,Display,TEXT("Outpost landing: stopped %d landing events"),Events.Num());
   }
  }
  LastIntro=Intro;LastStep=Step;WasLanded=Landed;ChangedAt=W->GetTimeSeconds();
  UE_LOG(LogHighwater,Display,TEXT("Outpost onboarding step=%s id=%d landed=%d lessons=%d"),*GetNameSafe(Step),Step?int(Step->LegacyID):-1,int(Landed),HWTraining(W));
 }
 if(!Step)return;
 // A save made after the pod opened can have no pending message to
 // acknowledge. Only finish the initialisation step, never the tutorial.
 if(Step->LegacyID==ID::ITS_INTRO){
  auto* PC=Cast<AFGPlayerController>(W->GetFirstPlayerController());
  if(Landed&&Intro->HasAuthority()&&PC&&PC->GetPawn()&&!PC->IsPlayingIntroSequence()&&W->GetTimeSeconds()-ChangedAt>3.){
   ChangedAt=W->GetTimeSeconds();
   UE_LOG(LogHighwater,Display,TEXT("Outpost landing: releasing initialisation after pod exit"));
   Intro->CompleteOnboardingStep(Step);
  }
  return;
 }
 if(Step->LegacyID==ID::ITS_IRON_ORE){Intro->CompleteOnboardingStep(Step);return;}
 if(Step->LegacyID==ID::ITS_DISMANTLE_POD){
  Step->Title=FText::FromString(TEXT("Recover the Outpost Kit"));
  Step->Objectives={FText::FromString(TEXT("Dismantle the landing pod to recover one Outpost Kit."))};
  Step->ObjectivesGamepad=Step->Objectives;
  return;
 }
 const int I=int(Step->LegacyID)-int(ID::ITS_HUB);
 if(I<0||I>6)return;
 auto* Lesson=HWLesson(I);
 if(!Lesson)return;
 Step->Title=UFGSchematic::GetSchematicDisplayName(Lesson);
 FString Goal;
 if(I>0){
  for(const auto& Cost:UFGSchematic::GetCost(Lesson)){
   if(!Cost.ItemClass)continue;
   Goal+=Goal.IsEmpty()?TEXT("Deliver at the HUB: "):TEXT(", ");
   Goal+=FString::Printf(TEXT("%d %s"),Cost.Amount,*UFGItemDescriptor::GetItemName(Cost.ItemClass).ToString());
  }
  Goal+=TEXT(".\n");
 }
 if(auto* Description=FindFProperty<FTextProperty>(Lesson,TEXT("mDescription")))Goal+=Description->GetPropertyValue_InContainer(Lesson->GetDefaultObject()).ToString();
 Step->Objectives={FText::FromString(Goal)};
 Step->ObjectivesGamepad=Step->Objectives;
 Step->Hints.Reset();Step->HintsGamepad.Reset();
 if(!Built)return;
 const int Done=HWTraining(W);
 if(I<=Done){
  if(Intro->GetTradingPostLevel()<Done)Intro->SetTradingPostLevel(Done);
  if(Intro->GetCurrentOnboardingStep()==Step)Intro->CompleteOnboardingStep(Step);
 }
}

void AHWRiftDesk::UpgradeTowTruck_Implementation()
{
 if(!HasAuthority())return;
 if(auto* Site=GetWorld()->GetSubsystem<UHighwaterWorld>())
  if(Site->NativeRift.Get()==this&&IsReadyToUpgrade())Site->RiftLaunch=true;
}

void UHighwaterWorld::SyncOutpost(APlayerController* PC,bool Preview)
{
 using namespace Expedition;
 auto* W=GetWorld();
 auto* G=AFGGamePhaseManager::Get(W);
 auto* M=AFGSchematicManager::Get(W);
 auto* B=Book.Get();
 if(!B||B->bOutpostPacked||!G||!M||Original.Num()!=5)return;
 const int N=Preview?ShotIndex:B->Expedition;
 if(N<1||N>Count)return;
 auto* Intro=AFGTutorialIntroManager::Get(W);
 if(!Preview&&N==1&&Intro&&Intro->ShouldSkipOnboarding()){
  for(int I=1;I<=6;++I)if(!M->IsSchematicPurchased(HWLesson(I)))M->GiveAccessToSchematic(HWLesson(I),Cast<AFGCharacterPlayer>(PC->GetPawn()));
 }
 // Only the old post-commissioning saves already paid the sphere in order 7.
 if(!Preview&&N>=8&&!M->IsSchematicPurchased(OrderClass(2)))M->GiveAccessToSchematic(OrderClass(2),Cast<AFGCharacterPlayer>(PC->GetPawn()));
 const bool Installed=Preview?N>=8:M->IsSchematicPurchased(OrderClass(2));
 if(!Preview&&Installed&&!bRiftInstalled&&Platform.IsValid()&&SiteRift==0){
  BeginSiteMotion(1);
  UE_LOG(LogHighwater,Display,TEXT("Outpost commissioned Rift I"));
 }
 bRiftInstalled=!Preview&&Installed;
 HWOutpostCompass(W,B->SitePoint(FVector(2181,-356,208)));
 if(!Preview)if(auto* State=W->GetGameState<AFGGameState>()){
  if(!State->IsTradingPostBuilt())State->SetIsTradingPostBuilt(true);
  if(State->IsSpaceElevatorBuilt()!=Installed)State->SetIsSpaceElevatorBuilt(Installed);
 }
 if(!Preview&&Installed&&!B->bRiftStorySent){
  if(auto* Story=AFGStorySubsystem::Get(W)){
   Story->OnSpaceElevatorFullyBuilt();
   B->bRiftStorySent=true;
   UE_LOG(LogHighwater,Display,TEXT("Rift I credited as built Space Elevator"));
  }
 }
 if(!Preview&&Intro&&!Intro->HasTradingpostBeenBuilt()){
  Intro->TradingPostWasBuilt();
  if(!Intro->HasTradingpostBeenBuilt())
   if(auto* Built=FindFProperty<FBoolProperty>(Intro->GetClass(),TEXT("mTradingPostBuilt")))Built->SetPropertyValue_InContainer(Intro,true);
 }
 if(Platform.IsValid()){
  const int Burners=Preview?2:FMath::Clamp(HWTraining(W)-3,0,2);
  HWOutpostPower(B,NativeHub,Burners);
 }
 if(RiftPhases.IsEmpty()){
  auto* Cache=FindFProperty<FArrayProperty>(G->GetClass(),TEXT("mCachedGamePhases"));
  auto* Sphere=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Prototype/WAT/Desc_WAT2.Desc_WAT2_C"));
  if(!Cache||!Sphere)return;
  auto& Phases=*Cache->ContainerPtrToValuePtr<TArray<TObjectPtr<UFGGamePhase>>>(G);
  TArray<UFGGamePhase*> Main;
  for(int I=1;I<=5;++I){
   UFGGamePhase* Found=nullptr;
   for(auto& Pair:Original)if(Pair.Key.IsValid()&&Pair.Key->GetName().EndsWith(FString::FromInt(I)))Found=Pair.Key.Get();
   if(!Found||!Phases.Contains(Found))return;
   Main.Add(Found);
  }
  auto Insert=[&](UFGGamePhase* Order,int Before,float Delta,FBill Bill){
   Order->mCosts=Bill;
   Order->mPriority=Main[Before-1]->mPriority+Delta;
   Order->mGamePhase=Main[Before-1]->mGamePhase;
   if(!Phases.Contains(Order))Phases.Insert(Order,Phases.IndexOfByKey(Main[Before]));
   return Order;
  };
  auto* IV=Insert(GetMutableDefault<UHWRiftInstrumentation>(),3,.1f,HWTrialBill(20));
  auto* VI=Insert(GetMutableDefault<UHWRiftSync>(),4,.1f,HWTrialBill(24));
  auto* VII=Insert(GetMutableDefault<UHWRiftAperture>(),4,.2f,HWTrialBill(26));
  RiftPhases={Main[0],Main[1],Main[2],IV,Main[3],VI,VII,Main[4]};
  // The starting phase grants Tier 1. Each of the eight shipments
  // advances exactly one tier, including the three inserted phases.
  for(int I=0;I<RiftPhases.Num();++I)LimitTier(RiftPhases[I].Get(),I+2);
  for(int T=1;T<=9;++T){
   const auto* Phase=G->GetGamePhaseFromTechTier(T);
   if(!Phase||Phase->mLastTierOfPhase!=T)
    UE_LOG(LogHighwater,Error,TEXT("Tier %d phase mapping mismatch: %s"),T,*GetNameSafe(Phase));
  }
  int Index=0;
  for(const auto& Step:Steps)if(!*Step.Path){
   auto* Phase=RiftPhases[Index++].Get();
   Phase->mDisplayName=FText::FromString(Step.Name);
   // Commissioning powers the terminal. Each shipment, including the
   // first Orbital Frame pulse, consumes a separate reflector.
   Phase->mCosts.RemoveAll([Sphere](const FItemAmount& V){return V.ItemClass==Sphere;});
   Phase->mCosts.Emplace(Sphere,1);
  }
  if(auto* Input=ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer())){
   if(auto* Use=LoadObject<UInputAction>(nullptr,TEXT("/Game/FactoryGame/Inputs/Player/Actions/IA_Use.IA_Use")))
    SiteUseKeys=Input->QueryKeysMappedToAction(Use);
  }
  if(SiteUseKeys.IsEmpty())SiteUseKeys.Add(EKeys::E);
  UE_LOG(LogHighwater,Display,TEXT("Outpost registered %d Rift phases, %d Use bindings"),RiftPhases.Num(),SiteUseKeys.Num());
 }
 const int Tier=Rings(N);
 if(Preview){
  if(Tier<8&&G->GetTargetGamePhase()!=RiftPhases[Tier]){
   if(auto* Target=FindFProperty<FObjectPropertyBase>(G->GetClass(),TEXT("mTargetGamePhase")))
    Target->SetObjectPropertyValue_InContainer(G,RiftPhases[Tier]);
   if(auto* Paid=FindFProperty<FArrayProperty>(G->GetClass(),TEXT("mTargetGamePhasePaidOffCosts")))
    Paid->ContainerPtrToValuePtr<FBill>(G)->Reset();
  }
  return;
 }
 if(Tier<8&&Tier>0&&G->GetCurrentGamePhase()==RiftPhases[Tier-1]&&G->GetTargetGamePhase()!=RiftPhases[Tier]){
  // Old saves may still target the next original phase. Preserve any
  // existing payment and never move a completed campaign backwards.
  if(auto* Paid=FindFProperty<FArrayProperty>(G->GetClass(),TEXT("mTargetGamePhasePaidOffCosts"));Paid&&Paid->ContainerPtrToValuePtr<FBill>(G)->IsEmpty())
   if(auto* Target=FindFProperty<FObjectPropertyBase>(G->GetClass(),TEXT("mTargetGamePhase")))
    Target->SetObjectPropertyValue_InContainer(G,RiftPhases[Tier]);
 }
 if(N==1&&HWTraining(W)<6)return;
 if(N>2&&!Installed)return;
 if(N==Count||W->GetTimeSeconds()-SiteDeploy<RiftSeconds(SiteRift))return;
 const bool Hub=*Steps[N].Path!=0;
 if(Hub){
  auto* Target=OrderClass(N);
  if(!Target)return;
  if(!M->IsSchematicPurchased(Target)){
   if(!B->Delivered.IsEmpty())for(const auto& Cost:UFGSchematic::GetCost(Target)){
    const FString Key=Cost.ItemClass->GetPathName();
    int* Balance=B->Delivered.Find(Key);
    if(!Balance||*Balance<=0)continue;
    auto Paid=[&](){for(const auto& C:M->GetPaidOffCostFor(Target))if(C.ItemClass==Cost.ItemClass)return C.Amount;return 0;};
    const int Before=Paid();
    FBill Offer={FItemAmount(Cost.ItemClass,*Balance)};
    M->PayOffOnSchematic(Target,Offer);
    *Balance-=FMath::Max(0,Paid()-Before);
    if(*Balance<=0)B->Delivered.Remove(Key);
   }
   return;
  }
  if(N<=2)SitePulse=-100.;
  else{SitePulse=W->GetTimeSeconds();AnimateSite();}
 }else{
  auto* Goal=RiftPhases[Tier].Get();
  if(G->GetCurrentGamePhase()!=Goal){
   if(!RiftLaunch||G->GetTargetGamePhase()!=Goal||!G->ReadyToGoToNextGamePhase())return;
   if(!G->UpdateCurrentGamePhase(Goal,true))return;
  }
  RiftLaunch=false;
  if(Tier==0&&bRiftInstalled&&SiteRift==1){SitePulse=W->GetTimeSeconds();AnimateSite();}
  else BeginSiteMotion(Tier+1);
 }
 for(auto It=B->Delivered.CreateIterator();It;++It)if(!It.Key().Contains(TEXT("|")))It.RemoveCurrent();
 ++B->Expedition;SiteRefresh=0;SiteRested=false;
 if(N==1&&Intro&&!Intro->ShouldSkipOnboarding()){UnlockChime();Queue(TEXT("Exp1"));}
 if(N>1)Queue(FString::Printf(TEXT("Exp%d"),N));
 UE_LOG(LogHighwater,Display,TEXT("Native delivery %s"),Steps[N].Name);
}

bool UHighwaterWorld::OpenOutpost(APlayerController* PC,int Desk)
{
 auto* Player=Cast<AFGPlayerController>(PC);
 auto* UI=Player?Player->GetGameUI():nullptr;
 if(!UI||UI->HasActiveInteractWidget()||!Book.IsValid())return false;
 const bool Hub=Desk==1;
 const int Order=Expedition::WalkPreview()?ShotIndex:Book->Expedition;
 if(!Hub&&(RiftPhases.Num()!=8||Order>=Expedition::Count||(!Expedition::WalkPreview()&&!bRiftInstalled)))return false;
 auto* Class=LoadClass<AFGBuildable>(nullptr,Hub?
  TEXT("/Game/FactoryGame/Buildable/Factory/HubTerminal/Build_HubTerminal.Build_HubTerminal_C"):
  TEXT("/Game/FactoryGame/Buildable/Factory/SpaceElevator/Build_SpaceElevator.Build_SpaceElevator_C"));
 auto* Ref=FindFProperty<FSoftClassProperty>(AFGBuildable::StaticClass(),TEXT("mInteractWidgetSoftClass"));
 if(!Class||!Ref)return false;
 auto* Widget=Cast<UClass>(Ref->ContainerPtrToValuePtr<FSoftObjectPtr>(Class->GetDefaultObject())->LoadSynchronous());
 if(!Widget&&Hub)Widget=LoadClass<UFGInteractWidget>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/TradingPost/Widget_TradingPost.Widget_TradingPost_C"));
 if(!Widget||!Widget->IsChildOf(UFGInteractWidget::StaticClass())){
  UE_LOG(LogHighwater,Warning,TEXT("No native terminal widget on %s"),*Class->GetName());return false;
 }
 FActorSpawnParameters Opt;Opt.ObjectFlags|=RF_Transient;
 Opt.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 const FVector At=Book->SitePoint(Hub?FVector(2181,-356,208):FVector(-3379,-592,156));
 if(Hub)HWGetOutpostHub(Book.Get(),NativeHub);
 if(!Hub&&!NativeRift.IsValid())NativeRift=GetWorld()->SpawnActor<AHWRiftDesk>(At,Book->SiteRotation(),Opt);
 AFGBuildable* Owner=Hub?static_cast<AFGBuildable*>(NativeHub.Get()):static_cast<AFGBuildable*>(NativeRift.Get());
 if(!Owner)return false;
 Owner->SetActorEnableCollision(false);
 *Ref->ContainerPtrToValuePtr<FSoftObjectPtr>(Owner)=FSoftObjectPath(Widget);
 UI->OnToggleInteractWidget(Widget,Owner);
 UE_LOG(LogHighwater,Display,TEXT("Outpost opened %s on %s"),*Widget->GetName(),*Owner->GetName());
 return true;
}
void UHighwaterWorld::SiteOrder(APlayerController* PC,bool Send,bool Auto)
{
 using namespace Expedition;
 auto* W=GetWorld();
 auto* P=Cast<AFGCharacterPlayer>(PC->GetPawn());
 auto* M=AFGSchematicManager::Get(W);
 auto* G=AFGGamePhaseManager::Get(W);
 if(!P||!M||!G||!P->GetInventory()||!Book.IsValid())return;
 const bool Preview=WalkPreview();
 auto* B=Book.Get();int32 S=Preview?ShotIndex:B->Expedition;
 if(!Preview&&S>2&&!bRiftInstalled)S=2;
 // Show the actual next phase bill at the outdoor terminal during inspection.
 if(Preview&&ActiveDesk==2)while(S<Count&&*Steps[S].Path)++S;
 if(S<0||S>Count)return;
 if(!Preview&&S>=2&&ActiveDesk==1&&BrowseSite&&!Auto){
  BrowseSite=false;
  TArray<TSubclassOf<UFGSchematic>> Choices;
  M->GetAvailableNonPurchasedSchematicsOfTypes({ESchematicType::EST_Milestone},Choices);
  const int Tier=1+Rings(S);
  Choices.RemoveAll([&](TSubclassOf<UFGSchematic> C){
   if(!C||UFGSchematic::GetTechTier(C)>Tier||UFGSchematic::GetCost(C).IsEmpty())return true;
   if(C==OrderClass(1)||C==OrderClass(2))return true;
   for(const auto& Row:Steps)if(C->GetPathName()==Row.Path)return true;
   return C->GetName().StartsWith(TEXT("HWHub"));
  });
  Choices.Sort([](TSubclassOf<UFGSchematic> A,TSubclassOf<UFGSchematic> D){
   int X=UFGSchematic::GetTechTier(A),Y=UFGSchematic::GetTechTier(D);
   return X==Y?A->GetName()<D->GetName():X<Y;
  });
  int Next=Choices.IndexOfByKey(SideOrder)+1;
  SideOrder=Choices.IsValidIndex(Next)?Choices[Next].Get():nullptr;
  Send=false;
 }
 bool Side=SideOrder&&!Auto;
 if(S==Count&&!Side){
  SiteText=TEXT("RIFT VIII   /   Alignment complete\nIndustrial orders at the Outpost desk");
  if(Preview)SiteText=ActiveDesk==1?TEXT("Outpost complete\nEnd   Replay the data cassette\nHome   Return to the landing platform"):TEXT("Rift VIII   /   Alignment\nInsert   Replay deployment\nPage Down   Previous stage");
  DeskText=SiteText;if(ActiveDesk==1&&!Preview)DeskText+=TEXT("\nShift + F8   Cycle orders");DeskProgress=1.f;return;
 }
 auto& Step=Steps[FMath::Min(S,Count-1)];
 SiteText=FString(Step.Name)+TEXT("\n");
 if(!S){
  auto* Intro=AFGTutorialIntroManager::Get(W);
  auto* Current=Intro?Intro->GetCurrentOnboardingStep():nullptr;
  if(Current&&!Intro->GetIsTutorialCompleted()&&Current->LegacyID>=EIntroTutorialSteps::ITS_INTRO&&Current->LegacyID<EIntroTutorialSteps::ITS_HUB){
   SiteText+=Current->Title.ToString();
   if(!Current->Objectives.IsEmpty())SiteText+=TEXT("\n")+Current->Objectives[0].ToString();
  }else SiteText+=TEXT("Build Gun  /  Production  /  Field Workshop\nDeploy 1 Outpost Kit on clear ground.");
  return;
 }
 UClass* Target=Side?SideOrder.Get():OrderClass(S);
 if(!Side&&S==1){
  Target=HWLesson(FMath::Min(6,HWTraining(W)+1));
  SiteText=TEXT("INDUCTION   /   ")+UFGSchematic::GetSchematicDisplayName(Target).ToString()+TEXT("\n");
 }
 if(Side)SiteText=TEXT("WORKS   /   ")+UFGSchematic::GetSchematicDisplayName(Target).ToString()+TEXT("\n");
 FBill Bill;
 UFGGamePhase* Phase=nullptr;
 if(Target){
  Bill=UFGSchematic::GetCost(Target);
 }else if(Step.Phase){
  for(auto& Pair:Original)if(Pair.Key.IsValid()&&Pair.Key->GetName().EndsWith(FString::FromInt(Step.Phase))){Phase=Pair.Key.Get();Bill=Phase->mCosts;break;}
 }else Bill=HWTrialBill(S);
 if(Bill.IsEmpty()){SiteText+=TEXT("Waiting for contract data");return;}
 if(!Side&&!*Step.Path){
  auto* Sphere=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Prototype/WAT/Desc_WAT2.Desc_WAT2_C"));
  if(!Sphere){SiteText+=TEXT("Missing sphere descriptor");return;}
  if(!Bill.ContainsByPredicate([&](const FItemAmount& V){return V.ItemClass==Sphere;}))Bill.Emplace(Sphere,1);
 }
 const bool AtHub=Side||*Step.Path;
 bool Near=DeskOpen&&ActiveDesk==(AtHub?1:2);
 const bool SiteCycling=W->GetTimeSeconds()-SitePulse<7.2||W->GetTimeSeconds()-SiteDeploy<RiftSeconds(SiteRift);
 if(SiteCycling)Send=false;
 int64 Supplied=0,Needed=0;
 auto* Inv=Auto&&IsValid(B->RiftFeed)?B->RiftFeed->GetStorageInventory():P->GetInventory();
 if(Auto){if(!IsValid(B->RiftFeed)||!Inv||Inv==P->GetInventory()||*Step.Path)return;Near=true;}
 // A linked crate and the stock shipment UI share the same payment ledger.
 const bool Shipment=!Preview&&!AtHub&&RiftPhases.Num()==8&&G->GetTargetGamePhase()==RiftPhases[Expedition::Rings(S)];
 TArray<FRemainingPhaseCost> Remaining;
 if(Shipment)G->GetRemainingPhaseCosts(Remaining);
 // Use the same payment ledger as the HUB.
 const bool NativeBill=!Preview&&Target&&!M->IsSchematicPurchased(Target);
 const FBill Credits=NativeBill?M->GetPaidOffCostFor(Target):FBill();
 bool Done=true;
 for(auto& Cost:Bill){
  if(!Cost.ItemClass||Cost.Amount<1){Done=false;continue;}
  FString Key=(Side?Target->GetPathName()+TEXT("|"):FString())+Cost.ItemClass->GetPathName();
  int32 Paid=NativeBill&&!Side?0:B->Delivered.FindRef(Key);
  if(NativeBill){
   for(const auto& Credit:Credits)if(Credit.ItemClass==Cost.ItemClass)Paid+=Credit.Amount;
  }
  if(Shipment){
   if(Paid>0){
    const int32 Moved=G->PayOffOnTargetGamePhase(FItemAmount(Cost.ItemClass,Paid));
    if(Moved>0){B->Delivered.Remove(Key);Remaining.Reset();G->GetRemainingPhaseCosts(Remaining);}
   }
   const auto* Due=Remaining.FindByPredicate([&](const FRemainingPhaseCost& V){return V.ItemClass==Cost.ItemClass;});
   Paid=Due?Due->TotalCost-Due->RemainingCost:Cost.Amount;
   if(Near&&Send&&Paid<Cost.Amount){
    const int32 Take=FMath::Min(Inv->GetNumItems(Cost.ItemClass),Cost.Amount-Paid);
    if(Take>0){
     const int32 Moved=G->PayOffOnTargetGamePhase(FItemAmount(Cost.ItemClass,Take));
     if(Moved>0){Inv->Remove(Cost.ItemClass,Moved);Paid+=Moved;}
    }
   }
  }
  Supplied+=Paid;Needed+=Cost.Amount;
  Done&=Paid>=Cost.Amount;
  SiteText+=FString::Printf(TEXT("%s   %d / %d\n"),*UFGItemDescriptor::GetItemName(Cost.ItemClass).ToString(),Paid,Cost.Amount);
 }
 const FVector Destination=B->SitePoint(FVector(AtHub?2181.:-3379.,AtHub?-356.:-592.,155.))-P->GetActorLocation();
 const FString Directions=FString::Printf(TEXT("%s    %.0f m    E %+.0f   S %+.0f"),AtHub?TEXT("HUB desk"):TEXT("Rift intake"),Destination.Size()/100,Destination.Y/100,Destination.X/100);
 if(Preview&&!ActiveDesk)SiteText=TEXT("Outpost upgrades   /   Desk inside the HUB wing\nRift phases   /   Far side of the workshop pads\n\n")+SiteText;
 if(Preview&&Near&&UHWOutpostOptions::PhaseControls(W))SiteText+=AtHub?TEXT("F5   Simulate Outpost delivery"):TEXT("F5   Simulate Rift shipment");
 else SiteText+=Near?TEXT("Use the terminal to deliver parts"):Directions;
 if(!Side&&S==1&&HWTraining(W)<5)SiteText+=TEXT("\nNext   ")+UFGSchematic::GetSchematicDisplayName(HWLesson(HWTraining(W)+2)).ToString();
 else if(S+1<Count&&!Side)SiteText+=FString(TEXT("\nNext   "))+Steps[S+1].Name;
 if(!Preview&&!Side&&S>=2)SiteText+=FString(TEXT("\n"))+HWRouteHint(S,M);
 if(!Preview&&S>=2&&(ActiveDesk==1||!ActiveDesk))SiteText+=TEXT("\nShift + F8   Cycle industrial orders");
 if(!Preview&&S>=3&&!AtHub)SiteText+=IsValid(B->RiftFeed)?TEXT("\nAlt + F5   Disconnect Rift storage"):TEXT("\nAlt + F5   Link targeted storage");
 if(!Auto&&ActiveDesk){
  DeskProgress=Needed?float(Supplied)/float(Needed):0.f;
  DeskText=SiteText;
  if(!Near){
   DeskText=ActiveDesk==1?TEXT("Deliver the next phase at the outdoor Rift console.\n\n"):TEXT("Complete the next upgrade inside the Outpost.\n\n");
   DeskText+=FString(Step.Name)+TEXT("\n")+Directions;
   if(!Preview&&ActiveDesk==1&&S>=3)DeskText+=TEXT("\n\nShift + F8   Cycle industrial orders");
  }
  if(SiteCycling)DeskText=FString(W->GetTimeSeconds()-SitePulse<7.2?TEXT("Transferring data to the cassette"):TEXT("Rift upgrade in progress"))+TEXT("\n\nNext order\n")+Step.Name;
 }
 if(Preview){
  if(Send&&Near&&!SiteCycling){
   if(AtHub){SitePulse=W->GetTimeSeconds();AnimateSite();}
   else BeginSiteMotion(Rings(S+1));
   ShotIndex=S+1;SiteRested=false;SiteRefresh=0;
   UE_LOG(LogHighwater,Display,TEXT("Rift walk simulated %s"),Step.Name);
  }
  return;
 }
 if(Shipment){
  if(Send&&Near&&Done&&G->ReadyToGoToNextGamePhase())RiftLaunch=true;
  return;
 }
}
// Only the isolated walk map may simulate shipments. Campaign controls drive
// the rig with a transient display index, never the logbook or phase manager.
bool UHighwaterWorld::PollPhaseControls(APlayerController* PC,int32& DisplayOrder,bool Walk)
{
  // Interacting with a live terminal exits the visual override, even if
  // controls remain enabled. The next preview starts at the paid tier.
  const bool Enabled=UHWOutpostOptions::PhaseControls(GetWorld())&&(Walk||!ActiveDesk||!SiteUseKeys.ContainsByPredicate([&](const FKey& Key){return PC->IsInputKeyDown(Key);}));
  const double Now=GetWorld()->GetTimeSeconds();
  const int Orders[]={1,9,14,18,21,23,25,27,28};
  const int Keys=(PC->IsInputKeyDown(EKeys::PageUp)?1:0)|(PC->IsInputKeyDown(EKeys::PageDown)?2:0)|
    (PC->IsInputKeyDown(EKeys::Home)?4:0)|(PC->IsInputKeyDown(EKeys::End)?8:0)|(PC->IsInputKeyDown(EKeys::Insert)?16:0)|(PC->IsInputKeyDown(EKeys::F10)?32:0);
  const int Pressed=(!Enabled||PC->bShowMouseCursor)?0:Keys&~PhaseKeyMask;
  PhaseKeyMask=Keys;
  if(!Enabled){
   SiteQueued=-1;SiteSequence=false;
   if(!Walk&&VisualOrder){
    VisualOrder=0;
    SiteDeploy=SitePulse=-100.;
    SiteStage=Book->Expedition;
    BuildSite(SiteStage,Book->Site);
    SiteNext=SiteFrom=SiteRift;
    SiteRested=false;
    MoveSite(Now);
   }
   return false;
  }
  if(!Walk&&!VisualOrder){
   if(Pressed&&SiteRift==0&&!(Pressed&(1|8|32)))return false;
   if(!Pressed||SiteStage!=Book->Expedition||Now<SiteDeploy+RiftSeconds(SiteRift))return false;
   if(Pressed&8){SitePulse=Now;SiteRested=false;AnimateSite();}
   if(!(Pressed&~8))return false;
   VisualOrder=SiteStage;
  }
  const int Prior=FMath::Max(Expedition::Rings(DisplayOrder),(!Walk&&bRiftInstalled&&DisplayOrder<=8)?1:0);
  // Queue an absolute destination. Never interrupt a live deployment, even
  // if several presses arrive during the lock release or final discharge.
  constexpr int ResetDeck=-2,ReplayTier=-3;
  if(Pressed&(4|32)){
   SiteSequence=(Pressed&32)!=0;
   SiteQueued=ResetDeck;
  }else if(Pressed&16){
   SiteSequence=false;
   SiteQueued=ReplayTier;
  }else if((Pressed&3)||(Walk&&RiftLaunch)){
   SiteSequence=false;
   const int Start=SiteQueued>=0?SiteQueued:Prior;
   SiteQueued=FMath::Clamp(Start+((Pressed&2)?-1:1),0,8);
  }
  if(Walk)RiftLaunch=false;
  const bool Ready=SiteStage==DisplayOrder&&Now>=SiteDeploy+RiftSeconds(SiteRift)+(SiteRift==8?6.:0.);
  if(Ready){
   int Level=Prior;
   if(SiteQueued==ResetDeck){
    Level=0;SiteQueued=-1;
   }else if(SiteQueued==ReplayTier){
    Level=FMath::Max(0,Prior-1);
    SiteQueued=Prior>0?Prior:-1;
   }else if(SiteQueued>=0){
    Level+=FMath::Clamp(SiteQueued-Prior,-1,1);
    if(Level==SiteQueued)SiteQueued=-1;
   }else if(SiteSequence&&Now>=SiteDeploy+RiftSeconds(SiteRift)+1.){
    if(Prior<8)++Level;else SiteSequence=false;
   }
   if(Level!=Prior){
    DisplayOrder=Orders[Level];
    SiteRefresh=0;
    BeginSiteMotion(Level);SitePulse=-100.;SiteFrom=SiteRift;
    UE_LOG(LogHighwater,Display,TEXT("Rift preview requested tier %d"),Level);
   }
  }
  if(Now>=SiteDeploy&&SiteStage!=DisplayOrder){
   SiteStage=DisplayOrder;BuildSite(SiteStage,Book->Site);
  }
  if(Pressed&8){SitePulse=Now;SiteRested=false;AnimateSite();}
  return true;
}

void UHighwaterWorld::PollSite(APlayerController* PC)
{
 if(!Book.IsValid()||!PC->GetPawn()||GetWorld()->GetNetMode()==NM_Client)return;
 auto* W=GetWorld();auto* B=Book.Get();
 bool Held=PC->IsInputKeyDown(EKeys::F5);
 bool Send=Held&&!SiteHeld&&!PC->bShowMouseCursor&&B->Expedition>0;SiteHeld=Held;
 const bool Walk=Expedition::WalkPreview();
 if(W->GetTimeSeconds()>=NextOutpostMenu){
  NextOutpostMenu=W->GetTimeSeconds()+.75;MaintainOutpostMenu();
  HWObjective(Walk?ShotIndex==0:(B->bOutpostPacked||B->Expedition==0),Walk?ShotIndex>=8:bRiftInstalled);
  if(Walk&&ShotIndex>0)if(auto* RM=AFGRecipeManager::Get(W)){
   for(UClass* Plan:{UHWPlaceFieldCrusher::StaticClass(),UHWPlaceFieldFurnace::StaticClass(),UHWPlaceFieldPress::StaticClass()})
    if(!RM->GetAllAvailableRecipes().Contains(Plan))RM->AddAvailableRecipe(Plan);
  }
 }
 if(B->bOutpostPacked){
  SiteText=TEXT("Outpost packed. Build Gun / Production / Field Workshop / Outpost");
  return;
 }
 if((Walk?ShotIndex:B->Expedition)>0&&W->GetTimeSeconds()>=NativeCheck){
  if(auto* FPC=Cast<AFGPlayerController>(PC))if(auto* UI=FPC->GetGameUI()){
   auto Stack=UI->GetInteractWidgetStack();
   if(!Stack.IsEmpty()&&IsValid(Stack.Last())&&Stack.Last()->GetClass()->GetName()==TEXT("BPW_SpaceElevator_C")){
    auto* Phases=AFGGamePhaseManager::Get(W);
    const int32 Target=Phases?RiftPhases.IndexOfByKey(Phases->GetTargetGamePhase()):INDEX_NONE;
    HWFitRiftList(Stack.Last(),Target==INDEX_NONE?FMath::Clamp(Expedition::Rings(Walk?ShotIndex:B->Expedition)+1,1,8):Target+1);
   }
  }
  NativeCheck=W->GetTimeSeconds()+.25;
  if(!VisualOrder)SyncOutpost(PC,Walk);
 }
 const bool Inspect=!Walk&&B->Expedition>0&&Platform.IsValid()&&PollPhaseControls(PC,VisualOrder,false);
 if((Walk?ShotIndex:B->Expedition)>0&&!SiteLens.IsValid()){
  const FTransform Frame(B->SiteRotation(),B->Site);
  const FVector Local=Frame.InverseTransformPosition(PC->GetPawn()->GetActorLocation());
  FVector View;FRotator Facing;PC->GetPlayerViewPoint(View,Facing);
  const FVector Eye=Frame.InverseTransformPosition(View);
  const FVector WorldRay=Facing.Vector()*450.;
  const FVector Ray=Frame.InverseTransformVectorNoScale(WorldRay);
  auto Aiming=[&](const FVector& Centre,double Front){
   const FBox Screen=FBox::BuildAABB(Centre,FVector(86.,116.,104.));
   if((Eye.X-Centre.X)*Front<-12.||!FMath::LineBoxIntersection(Screen,Eye,Eye+Ray,Ray))return false;
   FHitResult Obstacle;
   if(!W->LineTraceSingleByChannel(Obstacle,View,View+WorldRay,ECC_Visibility,FCollisionQueryParams(NAME_None,false,PC->GetPawn())))return true;
   const auto Point=Frame.InverseTransformPosition(Obstacle.ImpactPoint);
   return Screen.ExpandBy(10.).IsInsideOrOn(Point)||FVector::DotProduct(Point-Centre,Ray)>=0.;
  };
  const int8 Location=Aiming(FVector(2181,-356,198),-1.)?1:
   (SiteRift>0&&(Walk||bRiftInstalled)&&(Walk?ShotIndex:B->Expedition)<Expedition::Count&&
    (SiteFrom>0||W->GetTimeSeconds()>=SiteDeploy+.535*RiftSeconds(1))&&Aiming(FVector(-3379,-592,193),1.)?2:0);
  if(ActiveDesk!=Location){
   ActiveDesk=Location;DeskOpen=Walk&&Location!=0;SiteRefresh=0;SideOrder=nullptr;BrowseSite=false;
   if(Location)bBoard=false;
   if(Walk)UE_LOG(LogHighwater,Display,TEXT("Rift walk terminal %d at %s"),int(Location),*Local.ToString());
  }
 }
 const bool Use=SiteUseKeys.ContainsByPredicate([&](const FKey& Key){return PC->IsInputKeyDown(Key);});
 const bool Interact=Use&&!SiteUseHeld&&!PC->bShowMouseCursor;
 SiteUseHeld=Use;
 if(ActiveDesk&&Interact){
  if(OpenOutpost(PC,ActiveDesk)){Send=false;return;}
 }
 if(Inspect){MoveSite(W->GetTimeSeconds());return;}
 if(Walk&&ShotIndex>0){
  Send=Send&&UHWOutpostOptions::PhaseControls(W);
  // First-person inspection in the isolated test map. Never grant campaign unlocks.
  const double Now=W->GetTimeSeconds();
  // Opt-in unattended check in the disposable walk world only.
  if(FParse::Param(FCommandLine::Get(),TEXT("RiftDeskCheck"))&&Now>19.){
   const int Step=FMath::Clamp(int((Now-19.)/2.),0,4);
   if(Step>=4){
    if(!FParse::Param(FCommandLine::Get(),TEXT("RiftForgeCheck"))){FPlatformMisc::RequestExit(false);return;}
    // Exercise the actual installed meshes and effects in the disposable walk map.
    // Hold each shot for lighting history and a full generation of airborne sparks.
    struct FProof {int Order;double Fraction;FVector View,Focus;};
    static const FProof Shots[]={
     {9,1.,{4540,354,860},{3030,0,275}},
     {9,1.,{-7920,1750,5830},{-995,0,0}},
     {9,.67,{1100,546,962},{0,0,310}},
     {14,.801,{921,412,769},{0,0,570}},
     {18,.851,{1208,622,1170},{0,0,830}},
     {21,.49,{-8280,2540,3680},{-1100,0,470}},
     {21,.806,{-1350,730,1710},{0,0,1240}},
     {23,.863,{-2710,985,3285},{0,0,2380}},
     {25,.789,{-4780,2390,8840},{0,0,7830}},
     {25,1.,{-8430,2470,4360},{-900,0,1580}},
     {27,.489,{-6080,3070,15980},{0,0,14200}},
     {28,.309,{-10350,-3550,4100},{-1100,0,2720}},
     {28,.81,{-7940,3110,25940},{0,0,23600}},
     {28,1.,{-14900,5920,5820},{-1050,0,4370}},
     {28,1.,{-46500,28600,31900},{0,0,15500}}
    };
    if(FScreenshotRequest::IsScreenshotRequested())return;
    const int Index=ReelFrame-4;
    if(Index<0||Index>=int(UE_ARRAY_COUNT(Shots))){FPlatformMisc::RequestExit(false);return;}
    const auto& Shot=Shots[Index];
    if(!SiteLens.IsValid())SiteLens=W->SpawnActor<ACameraActor>();
    if(ShotTime<=0.){
     ShotIndex=SiteStage=Shot.Order;BuildSite(Shot.Order,B->Site);
     SiteFrom=SiteRift-1;SiteNext=SiteRift;SitePulse=-100.;
     SiteLens->SetActorLocationAndRotation(B->Site+Shot.View,(Shot.Focus-Shot.View).Rotation());
     SiteLens->GetCameraComponent()->SetFieldOfView(63);
     PC->bAutoManageActiveCameraTarget=false;PC->SetViewTarget(SiteLens.Get());
     ShotTime=Now+1.25;
    }
    SiteDeploy=Now-Shot.Fraction*RiftSeconds(SiteRift);
    SiteRested=false;MoveSite(Now);
    if(Now>=ShotTime){
     FString File=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/FString::Printf(TEXT("Forge%02d.png"),Index));
     FScreenshotRequest::RequestScreenshot(File,false,false);
     UE_LOG(LogHighwater,Display,TEXT("RiftForge shot %d %s"),Index,*File);
     ++ReelFrame;ShotTime=0.;
    }
    return;
   }
   if(ReelFrame==Step){
    ++ReelFrame;
    auto* UI=CastChecked<AFGPlayerController>(PC)->GetGameUI();
    if(Step==0){
     if(auto* Manager=AFGSchematicManager::Get(W)){
      for(int I=0;I<=6;++I){
       auto* Card=HWLesson(I);
       FString Plans;
       for(auto* Reward:UFGSchematic::GetUnlocks(Card))if(auto* Grant=Cast<UFGUnlockRecipe>(Reward))
        for(auto Plan:Grant->GetRecipesToUnlock())if(Plan)Plans+=TEXT(" ")+Plan->GetName();
       UE_LOG(LogHighwater,Display,TEXT("Induction %d %s paid=%d grants=%s"),I,*UFGSchematic::GetSchematicDisplayName(Card).ToString(),int(Manager->IsSchematicPurchased(Card)),*Plans);
      }
      if(FParse::Param(FCommandLine::Get(),TEXT("RiftGuidedCheck"))){
       const int Initial=HWTraining(W);
       int Valid=0;
       for(int I=1;I<=6;++I){
        if(HWTraining(W)!=I-1)break;
        Manager->GiveAccessToSchematic(HWLesson(I),Cast<AFGCharacterPlayer>(PC->GetPawn()));
        if(HWTraining(W)==I)++Valid;
       }
       UE_LOG(LogHighwater,Display,TEXT("RiftDeskCheck guided initial=%d delivered=%d"),Initial,Valid);
      }
      auto* First=Expedition::OrderClass(2);
      int Reflections=0,Checked=0,Faults=0;
      auto CheckCost=[&](const FBill& Bill){
       int Units=0;
       for(const auto& Cost:Bill)if(Cost.ItemClass==SphereKind.Get())Units+=Cost.Amount;
       Reflections+=Units;
       if(Units!=1)++Faults;
      };
      CheckCost(UFGSchematic::GetCost(First));
      for(const auto& Phase:RiftPhases)CheckCost(Phase->mCosts);
      for(TActorIterator<AFGItemPickup> It(W);It;++It){
       if(It->IsPickedUp()||It->GetPickupItemClass().Get()!=SphereKind.Get()||!It->GetClass()->GetName().StartsWith(TEXT("BP_WAT2")))continue;
       ++Checked;
       int Metal=0;
       TInlineComponentArray<UStaticMeshComponent*> Pieces(*It);
       for(auto* C:Pieces){
        if(!C->IsRegistered()||!C->IsVisible()||C->bHiddenInGame||!C->bRenderInMainPass)continue;
        UStaticMesh* Shape=C->GetStaticMesh();
        if(Shape&&Shape->GetName().StartsWith(TEXT("SM_Mercer_Ring")))++Faults;
        if(Shape&&Shape==LegacySphere.Get()&&GetNameSafe(C->GetMaterial(0))==TEXT("AlienArtifact_03_Inst"))++Metal;
       }
       if(Metal!=1)++Faults;
      }
      UE_LOG(LogHighwater,Display,TEXT("RiftDeskCheck sphere units=%d wild=%d faults=%d"),Reflections,Checked,Faults);
      TArray<TSubclassOf<UFGSchematic>> Choices;
      Manager->GetAvailableNonPurchasedSchematicsOfTypes({ESchematicType::EST_Milestone},Choices);
      int32 OpenBranches=0;
      for(auto Choice:Choices)if(Choice&&Choice->GetName().StartsWith(TEXT("HWIndustry"))&&Manager->CanSetAsActiveSchematic(Choice))++OpenBranches;
      UE_LOG(LogHighwater,Display,TEXT("RiftDeskCheck selectable industrial branches=%d"),OpenBranches);
      UE_LOG(LogHighwater,Display,TEXT("RiftDeskCheck Rift offered=%d selectable=%d costs=%d feed=%d controls=%d"),
       int(Choices.Contains(First)),int(Manager->CanSetAsActiveSchematic(First)),UFGSchematic::GetCost(First).Num(),
       UFGSchematic::GetCost(Expedition::OrderClass(7)).Num(),int(UHWOutpostOptions::PhaseControls(W)));
     }
    }
    if(Step==0||Step==2){
     if(ActiveDesk==(Step==0?1:2))OpenOutpost(PC,ActiveDesk);
     else UE_LOG(LogHighwater,Warning,TEXT("RiftDeskCheck sight mismatch step %d desk %d"),Step,int(ActiveDesk));
    }
    else if(UI){
     auto Stack=UI->GetInteractWidgetStack();
     UE_LOG(LogHighwater,Display,TEXT("RiftDeskCheck %d stack %d %s"),Step,Stack.Num(),Stack.IsEmpty()?TEXT("none"):*Stack.Last()->GetClass()->GetName());
     if(!Stack.IsEmpty())UI->PopWidget(Stack.Last());
     if(Step==3&&!FParse::Param(FCommandLine::Get(),TEXT("RiftForgeCheck"))){
      // Disposable HWPlay world only. Exercise the same receipt path as a
      // paid contract, after the terminal interaction tests have finished.
      auto* Manager=AFGSchematicManager::Get(W);
      auto* State=W->GetGameState<AFGGameState>();
      if(Manager&&State){
       B->Expedition=2;
       SyncOutpost(PC,false);
       const bool Before=State->IsSpaceElevatorBuilt();
       Manager->GiveAccessToSchematic(Expedition::OrderClass(2),Cast<AFGCharacterPlayer>(PC->GetPawn()));
       SyncOutpost(PC,false);
       UE_LOG(LogHighwater,Display,TEXT("RiftDeskCheck elevator before=%d after=%d story=%d hardware=%d"),int(Before),int(State->IsSpaceElevatorBuilt()),int(B->bRiftStorySent),int(bRiftInstalled));
      }
     }
     if(Step==1){
      PC->GetPawn()->SetActorLocation(B->SitePoint(FVector(-3193,-592,230)),false,nullptr,ETeleportType::TeleportPhysics);
      PC->SetControlRotation(FRotator(-12.,B->SiteYaw+180.,0.));
     }
    }
   }
   return;
  }
  PollPhaseControls(PC,ShotIndex,true);
  if(Send&&ActiveDesk&&!DeskOpen){DeskOpen=true;Send=false;SiteRefresh=0;}
  if(Send&&!ActiveDesk)bBoard=true;
  if((ActiveDesk||bBoard)&&(Send||Now>=SiteRefresh)){
   SiteRefresh=Now+.35;
   SiteOrder(PC,Send);
  }
  MoveSite(Now);
  if(ShotTime>0&&Now>=ShotTime){
   UE_LOG(LogHighwater,Display,TEXT("Rift walk pawn %s relative %s view %s"),*PC->GetPawn()->GetName(),*(PC->GetPawn()->GetActorLocation()-B->Site).ToString(),*GetNameSafe(PC->GetViewTarget()));
   ShotTime=0;
  }
  return;
 }
 if(Walk||(FParse::Param(FCommandLine::Get(),TEXT("RiftGallery"))&&FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay")))){
  double Now=W->GetTimeSeconds();
  if(Now<12)return;
  auto ClearEye=[&](FVector Wanted){
   // Keep ridges and rock pillars out of the camera path at every stage.
   const FVector Delta=Wanted-B->Site;
   FCollisionQueryParams Probe(SCENE_QUERY_STAT(RiftTestLens),false,PC->GetPawn());
   if(Platform.IsValid())Probe.AddIgnoredActor(Platform.Get());
   for(int K=0;K<30;++K){
    const FVector Choice=B->Site+Delta.RotateAngleAxis((K%2?1.:-1.)*12.*((K+1)/2),FVector::UpVector);
    bool Open=true;
    for(double Height:{105.,.56*Delta.Z,Delta.Z}){
     for(double Offset:{-1140.,0.,1140.}){
      if(W->LineTraceTestByChannel(B->Site+FVector(0,Offset,Height),Choice,ECC_Visibility,Probe)){Open=false;break;}
     }
     if(!Open)break;
    }
    if(Open)return Choice;
   }
   return Wanted;
  };
  if(FParse::Param(FCommandLine::Get(),TEXT("CoreGallery"))&&ShotIndex==28&&ShotTime>=0&&Now>=ShotTime&&!FScreenshotRequest::IsScreenshotRequested()){
   // Fixed-pose capture uses the same animated joints as a paid order. Isolated QA world only.
   const int Frame=ReelFrame++;
   if(Frame>=4032){FPlatformMisc::RequestExit(false);return;}
   static constexpr int Cuts[]={0,400,800,1200,1600,2000,2608,3296,4032};
   static constexpr int Orders[]={1,9,14,18,21,23,25,27,28};
   int Next=1;while(Frame>=Cuts[Next])++Next;
   const int Offset=Frame-Cuts[Next-1];
   const double T=Offset*.03125-(Next>=7?6.75:3.875);
   const int Order=Orders[T<0.?Next-1:Next];
   if(SiteStage!=Order){
    B->Expedition=Order;BuildSite(Order,B->Site);SiteStage=Order;
   }
   SiteNext=Next;SiteFoldSeconds=Next>=7?6.4:3.6;SiteDeploy=Now-T;SitePulse=-100.;SiteRested=false;
   const double Tall[]={0.,500.,700.,1000.,1600.,3400.,9600.,18600.,31600.};
   const double Reach[]={0.,1590.,1840.,2160.,5240.,6700.,17250.,31500.,53200.};
   const double D=Reach[Next];
   const FVector Aim=B->Site+FVector(0,0,Tall[Next]*.48+45.);
   static FVector SequenceEye;
   if(!Offset)SequenceEye=ClearEye(Aim+FVector(Next<4?.72*D:-.96*D,(Next<4?.46:.305)*D,Next<=4?.46*D:.23*D));
   const FVector Eye=SequenceEye;
   SiteLens->SetActorLocationAndRotation(Eye,(Aim-Eye).Rotation());
   MoveSite(Now);
   FString File=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/FString::Printf(TEXT("Reel%03d.png"),Frame));
   FScreenshotRequest::RequestScreenshot(File,false,false);
   return;
  }
  if(ReelFrame>0)return;
  if(ShotTime<0&&Now>=-ShotTime){
   FString File=FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir()/FString::Printf(TEXT("Core%02d.png"),ShotIndex));
   FScreenshotRequest::RequestScreenshot(File,false,false);
   UE_LOG(LogHighwater,Display,TEXT("Gallery %s"),*File);
   ShotTime=Now+.4;
  }
  if(ShotTime>=0&&Now>=ShotTime&&!FScreenshotRequest::IsScreenshotRequested()){
   if(ShotIndex>=29){FPlatformMisc::RequestExit(false);return;}
   ++ShotIndex;
   if(FParse::Param(FCommandLine::Get(),TEXT("CoreGallery"))){
    while(ShotIndex<29&&ShotIndex>4&&ShotIndex!=22&&ShotIndex!=26&&ShotIndex!=9&&ShotIndex!=10&&ShotIndex!=11&&ShotIndex!=19&&ShotIndex!=24&&ShotIndex!=14&&ShotIndex!=18&&ShotIndex!=21&&ShotIndex!=23&&ShotIndex!=25&&ShotIndex!=27&&ShotIndex!=28)++ShotIndex;
   }
   ShotTime=-(Now+3.5);
   if(ShotIndex>28){FPlatformMisc::RequestExit(false);return;}
   if(ShotIndex<=28){
    UE_LOG(LogHighwater,Display,TEXT("Preparing gallery view %d"),ShotIndex);
    if(ShotIndex==1){
     // Pick a clear patch in the loaded part of this throwaway world. Never move a real save.
     const FVector Origin=PC->GetPawn()->GetActorLocation();
     if(!Walk)PC->GetPawn()->SetActorHiddenInGame(true);
     FCollisionQueryParams Probe(SCENE_QUERY_STAT(RiftTestFooting),false,PC->GetPawn());
     auto Ground=[&](const FVector& At,FVector& Out){
      FHitResult Hit;
      if(!W->LineTraceSingleByChannel(Hit,At+FVector(0,0,4100),At-FVector(0,0,6700),ECC_Visibility,Probe))return false;
      Out=Hit.ImpactPoint;
      return Hit.ImpactNormal.Z>.91;
     };
     double Best=1.e20;
     // Check both terminals off-axis in the disposable regression map.
     if(Walk&&FParse::Param(FCommandLine::Get(),TEXT("RiftDeskCheck"))&&!FParse::Param(FCommandLine::Get(),TEXT("RiftForgeCheck")))B->SiteYaw=45.;
     B->Site=Origin-FVector(4900,0,0);
     for(int N=0;N<198;++N){
      const FVector Test=Origin+FRotator(0.,137.50776*N,0.).Vector()*(4800.+52.*N);
      FVector Centre;
      if(!Ground(Test,Centre))continue;
      double Score=0.,Above=0.;
      for(int K=0;K<24;++K){
       const FVector TestPoint=Centre+FRotator(0.,30.*K,0.).Vector()*(K<12?1350.:2730.);
       FVector Sample;
       if(!Ground(TestPoint,Sample)){Score+=3000.;continue;}
       const double Change=Sample.Z-Centre.Z;
       Score+=FMath::Abs(Change)+FMath::Max(0.,Change-40.)*5.;
       Above=FMath::Max(Above,Change);
      }
      if(Score>=Best)continue;
      // Sample the exact same rear surface as the player's placement test.
      Expedition::WorkshopFootprint([&](FVector Offset){
       FVector Sample;
       if(!Ground(Centre+B->SiteRotation().RotateVector(Offset),Sample)){Score+=5000.;return true;}
       const double Change=Sample.Z-Centre.Z;
       Score+=.48*FMath::Abs(Change)+FMath::Max(0.,Change-40.)*6.;
       Above=FMath::Max(Above,Change);
       return true;
      });
      if(Score<Best){
       Best=Score;
       B->Site=Centre+FVector(0,0,FMath::Max(Above-21.,HWOutpostFootprint::DeckRise));
      }
     }
     UE_LOG(LogHighwater,Display,TEXT("Outpost gallery ground %s yaw %.1f"),*B->Site.ToString(),B->SiteYaw);
     if(Walk){
      SiteStage=9;ShotIndex=9;ShotTime=Now+3.;bBoard=false;
      BuildSite(SiteStage,B->Site);MoveSite(Now);
      const FVector Eye=B->SitePoint(FVector(1965.,-289.,211.));
      const FRotator Look=(B->SitePoint(FVector(2181,-356,222))-Eye).Rotation();
      PC->GetPawn()->SetActorLocation(Eye,false,nullptr,ETeleportType::TeleportPhysics);
      PC->SetControlRotation(Look);
      return;
     }
    }
    B->Expedition=ShotIndex;
    if(ShotIndex<28){
     SiteOrder(PC,false);
     UE_LOG(LogHighwater,Display,TEXT("Rift contract %d: %s"),ShotIndex,*SiteText.Replace(TEXT("\n"),TEXT(" | ")));
    }
    if(!SiteLens.IsValid())SiteLens=W->SpawnActor<ACameraActor>();
    double Heights[]={500,500,700,1000,1600,3400,9600,18600,31600};
    double H=Heights[Expedition::Rings(ShotIndex)];
    double D=FMath::Max(4020.,H*1.68);
    FVector Aim=B->Site+FVector(0,0,H*.46+95.);
    FVector Eye=Aim+FVector(1.03*D,.49*D,ShotIndex<22?2860.:.19*D);
    if(FParse::Param(FCommandLine::Get(),TEXT("CoreGallery"))){
     SiteDeploy=SitePulse=-100.;SiteRested=false;
     if(ShotIndex==1){Aim=B->Site+FVector(-550,0,100);Eye=Aim+FVector(-5850,3900,8500);}
     if(ShotIndex==2){Aim=B->Site+FVector(2110,0,319);Eye=Aim+FVector(-1740,830,480);}
     if(ShotIndex==3){Aim=B->Site+FVector(2173,-158,237);Eye=B->Site+FVector(1711,76,246);}
     if(ShotIndex==4){Aim=B->Site+FVector(-3379,-592,149);Eye=Aim+FVector(498,139,128);}
     if(ShotIndex==9){Aim=B->Site+FVector(0,0,272);Eye=Aim+FVector(1192,580,689);}
     if(ShotIndex==10){Aim=B->Site+FVector(214,0,381);Eye=Aim+FVector(198,57,46);}
     if(ShotIndex==11){Aim=B->Site+FVector(2093,-356,194);Eye=Aim+FVector(-246,156,67);SitePulse=Now-2.68;}
     if(ShotIndex==14){Aim=B->Site+FVector(0,0,351);Eye=Aim+FVector(1460,-431,642);}
     if(ShotIndex==18){Aim=B->Site+FVector(0,0,553);Eye=Aim+FVector(1906,657,840);}
     if(ShotIndex==19){Aim=B->Site+FVector(0,0,630);Eye=Aim+FVector(1206,621,366);SitePulse=Now-.81;}
     if(ShotIndex==21){Aim=B->Site+FVector(0,0,815);Eye=Aim+FVector(2930,822,1460);}
     if(ShotIndex==22){Aim=B->Site+FVector(-340,0,522);Eye=Aim+FVector(-2750,2870,1350);SiteDeploy=Now-5.54;}
     if(ShotIndex==24){Aim=B->Site+FVector(-430,0,1500);Eye=Aim+FVector(-5250,1530,1030);SiteDeploy=Now-6.42;}
     if(ShotIndex==26){Aim=B->Site+FVector(-440,0,1870);Eye=Aim+FVector(-6110,1780,2170);}
     if(ShotIndex==28){SiteDeploy=Now-12.62;}
    }
    if(ShotIndex==1||ShotIndex==23||ShotIndex==24||ShotIndex==25||ShotIndex>=27)Eye=ClearEye(Eye);
    SiteLens->SetActorLocationAndRotation(Eye,(Aim-Eye).Rotation());
    SiteLens->GetCameraComponent()->SetFieldOfView(63);
    SiteLens->GetCameraComponent()->SetConstraintAspectRatio(false);
    PC->bAutoManageActiveCameraTarget=false;PC->SetViewTarget(SiteLens.Get());
   }
  }
 }
 const bool Link=PC->IsInputKeyDown(EKeys::LeftAlt)||PC->IsInputKeyDown(EKeys::RightAlt);
 if(Send&&(PC->IsInputKeyDown(EKeys::LeftControl)||PC->IsInputKeyDown(EKeys::RightControl)||PC->IsInputKeyDown(EKeys::LeftShift)||PC->IsInputKeyDown(EKeys::RightShift)))Send=false;
 if(Send&&Link&&bRiftInstalled){
  FVector Eye;FRotator Dir;PC->GetPlayerViewPoint(Eye,Dir);FHitResult Hit;
  W->LineTraceSingleByChannel(Hit,Eye,Eye+Dir.Vector()*1500,ECC_Visibility,FCollisionQueryParams(NAME_None,false,PC->GetPawn()));
  if(IsValid(B->RiftFeed))B->RiftFeed=nullptr;
  else if(auto* Crate=Cast<AFGBuildableStorage>(Hit.GetActor());Crate&&FVector::Dist(Crate->GetActorLocation(),B->Site)<3500)B->RiftFeed=Crate;
  bBoard=true;Send=false;SiteRefresh=0;
 }
 // Alt + F5 only links storage. Manual transactions go through native UI.
 Send=false;
 if(SiteStage!=B->Expedition||(bRiftInstalled&&B->Expedition>0&&SiteRift==0)){
  if(SiteStage<0&&!B->Expedition)bBoard=true;
  if(SiteStage>0&&W->GetTimeSeconds()<SiteDeploy){MoveSite(W->GetTimeSeconds());return;}
  BuildSite(B->Expedition,B->Site);
  SiteStage=B->Expedition;
 }
 if(W->GetTimeSeconds()>=SiteRefresh){
  SiteRefresh=W->GetTimeSeconds()+.75;
  bool Auto=IsValid(B->RiftFeed)&&B->Expedition<Expedition::Count&&!(*Expedition::Steps[B->Expedition].Path);
  if(Auto)SiteOrder(PC,true,true);
  if(bBoard||DeskOpen)SiteOrder(PC,false);

 }
 if(!B->Expedition)return;
 MoveSite(W->GetTimeSeconds());
}
