#include "Works.h"
#include "Civil.h"
#include "Buildables/FGBuildableTradingPost.h"
#include "FGUnlockSubsystem.h"
#include "Engine/Level.h"
#include "FGPowerInfoComponent.h"
#include "WorksCatalog.h"
#include "FGSchematicManager.h"
#include "FGGamePhase.h"
#include "FGGamePhaseManager.h"
#include "FGInventoryComponent.h"
#include "Engine/GameViewportClient.h"
#include "Engine/Texture2D.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "TimerManager.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/Pawn.h"
#include "InputCoreTypes.h"
#include "Instrument.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"
#include "Widgets/SOverlay.h"
#include "Styling/CoreStyle.h"
#include "Misc/CommandLine.h"

namespace HWField
{
 FString Quantity(TSubclassOf<UFGItemDescriptor> Item,int32 Count)
 {
  return UFGItemDescriptor::GetForm(Item)==EResourceForm::RF_SOLID?FString::FromInt(Count):FString::Printf(TEXT("%d L"),Count);
 }
 FString Stock(const FBill& Bill,UFGInventoryComponent* Store)
 {
  if(!Store)return TEXT("Unavailable");
  TArray<FString> Lines;
  for(const auto& Item:Bill)
  {
   int32 Held=Store->GetNumItems(Item.ItemClass);
   Lines.Add(UFGItemDescriptor::GetItemName(Item.ItemClass).ToString()+TEXT(" ")+Quantity(Item.ItemClass,Held));
  }
  return FString::Join(Lines,TEXT("    "));
 }
}
void UHighwaterWorld::OnWorldBeginPlay(UWorld& World)
{
 Super::OnWorldBeginPlay(World);
 if(!bReady)return;
 PatchProducts();
 // Change the scanner grants themselves before they are purchased. The
 // subsystem pass also handles imported unlocks and delayed replication.
 for(TObjectIterator<UFGUnlockScannableResource> Reward;Reward;++Reward)
  MapScanner(*Reward,TEXT("mResourcePairsToAddToScanner"));
 Survey();
 FWorldDelegates::LevelAddedToWorld.AddUObject(this,&UHighwaterWorld::MapSites);
 World.GetTimerManager().SetTimer(SurveyTimer,this,&UHighwaterWorld::Survey,3.f,true,.5f);
 HWCivil::Start(&World);
 if(auto* M=AFGSchematicManager::Get(&World))M->PurchasedSchematicDelegate.AddUniqueDynamic(this,&UHighwaterWorld::Purchased);
 RefreshStudies();
 if(World.GetNetMode()!=NM_Client)
 {

  World.GetTimerManager().SetTimer(MeterTimer,this,&UHighwaterWorld::Sample,1.f,true,1.f);
 }
 if(World.GetNetMode()!=NM_DedicatedServer)
 {
  World.GetTimerManager().SetTimer(InstrumentTimer,this,&UHighwaterWorld::UpdateInstrument,.125f,true,2.f);
  World.GetTimerManager().SetTimer(KeyTimer,this,&UHighwaterWorld::PollKeys,.025f,true,2.f);
 }
 if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterCheck")))
 {
  SelfCheck();
  // Recheck lifetime after map startup without reloading anything by path.
  TArray<TWeakObjectPtr<UObject>> Art;
  for(TObjectIterator<UTexture2D> It;It;++It)if(It->GetPathName().StartsWith(TEXT("/Highwater/Works/I_")))Art.Add(*It);
  for(TObjectIterator<UStaticMesh> It;It;++It)if(It->GetPathName().StartsWith(TEXT("/Highwater/Works/SM_")))Art.Add(*It);
  FTimerHandle Audit;
  World.GetTimerManager().SetTimer(Audit,FTimerDelegate::CreateWeakLambda(this,[this,Art](){
   CheckFieldProducts();
   int32 Alive=0;for(auto Ref:Art)Alive+=Ref.IsValid();
   UE_LOG(LogHighwater,Display,TEXT("HighwaterCheck retained %d/%d meshes and icons"),Alive,Art.Num());
  }),7.f,false);
 }
}
void UHighwaterWorld::Deinitialize()
{
 if(auto* W=GetWorld())
 {
  FWorldDelegates::LevelAddedToWorld.RemoveAll(this);
  W->GetTimerManager().ClearTimer(SurveyTimer);
  W->GetTimerManager().ClearTimer(InstrumentTimer);
  W->GetTimerManager().ClearTimer(MeterTimer);
  W->GetTimerManager().ClearTimer(KeyTimer);
  Silence();
  if(bReady)if(auto* Phase=AFGGamePhaseManager::Get(W)){
   Phase->mOnCurrentGamePhaseUpdated.RemoveDynamic(this,&UHighwaterWorld::Advanced);
   Phase->mOnGameCompleted.RemoveDynamic(this,&UHighwaterWorld::Completed);
  }
  if(bReady)
   if(auto* M=AFGSchematicManager::Get(W))M->PurchasedSchematicDelegate.RemoveDynamic(this,&UHighwaterWorld::Purchased);
  if(auto* View=W->GetGameViewport();View&&Overlay.IsValid())View->RemoveViewportWidgetContent(Overlay.ToSharedRef());
 }
 Panel.Reset();Board.Reset();Receiver.Reset();Overlay.Reset();
 for(auto& Pair:Original)
 {
  if(auto* Phase=Pair.Key.Get()){Phase->mDisplayName=Pair.Value.Key;Phase->mCosts=Pair.Value.Value;}
 }
 Original.Empty();Super::Deinitialize();
}
void UHighwaterWorld::RefreshStudies()
{
 auto* Manager=AFGSchematicManager::Get(GetWorld());if(!Manager)return;
 Manager->PurchasedSchematicDelegate.AddUniqueDynamic(this,&UHighwaterWorld::Purchased);
 UClass* Studies[]={UHWStudy01::StaticClass(),UHWStudy02::StaticClass(),UHWStudy03::StaticClass(),UHWStudy04::StaticClass(),UHWStudy05::StaticClass(),UHWStudy06::StaticClass(),UHWStudy07::StaticClass(),UHWStudy08::StaticClass(),UHWStudy09::StaticClass(),UHWStudy10::StaticClass(),UHWStudy11::StaticClass(),UHWStudy12::StaticClass()};
 Known=0;
 for(int32 Index=0;Index<UE_ARRAY_COUNT(Studies);++Index)
  if(Manager->IsSchematicPurchased(Studies[Index]))Known|=1<<Index;
}
void UHighwaterWorld::Purchased(TSubclassOf<UFGSchematic> Step)
{
 MapScanner(AFGUnlockSubsystem::Get(GetWorld()),TEXT("mScannableResourcesPairs"));
 if(!Step||!Step->IsChildOf(UHWStep::StaticClass()))return;
 RefreshStudies();
 Queue(Step->GetName().RightChop(2));
}
void UHighwaterWorld::UpdateInstrument()
{
 auto* W=GetWorld();auto* View=W->GetGameViewport();
 auto* PC=W->GetFirstPlayerController();
 if(!PC||!View||!PC->IsLocalController())return;
 if(!Overlay.IsValid())
 {
  RefreshStudies();
  Overlay=SNew(SOverlay)
    +SOverlay::Slot().HAlign(HAlign_Right).VAlign(VAlign_Center).Padding(23,68,23,56)
    [
     SNew(SScaleBox).Stretch(EStretch::ScaleToFit).StretchDirection(EStretchDirection::DownOnly)
     [
      SNew(SVerticalBox)
       +SVerticalBox::Slot().AutoHeight()[SAssignNew(Panel,SHWConsole,0)]
       +SVerticalBox::Slot().AutoHeight().Padding(0,11,0,0)[SAssignNew(Board,SHWConsole,1)]
     ]
    ]
    +SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Bottom).Padding(26,35,26,143)
    [
     SNew(SScaleBox).Stretch(EStretch::ScaleToFit).StretchDirection(EStretchDirection::DownOnly)
     [SAssignNew(Receiver,SHWConsole,2)]
    ];
  Overlay->SetVisibility(EVisibility::Collapsed);
  View->AddViewportWidgetContent(Overlay.ToSharedRef(),6);
 }
 Dispatch();
 FString Msg;
 float Progress=0;
 const bool RadioOpen=!bInterrupted&&!Notice.IsEmpty()&&NoticeEnds>W->GetTimeSeconds();
 const bool LogOpen=bBoard&&!PC->bShowMouseCursor;
 Receiver->Display(RadioOpen?Notice.Mid(Notice.Find(TEXT("\n"))+1):FString(),float(1.-(NoticeEnds-W->GetTimeSeconds())/NoticeDuration));
 Board->Display(LogOpen?Orders():FString(),Elapsed/120.f,(Rolling.Output[0]?1:0)|(Rolling.Output[1]?2:0)|(Rolling.Output[2]?4:0)|(Rolling.Output[3]?8:0)|(Rolling.Output[4]?16:0));
 if(bMeter&&PC->GetPawn()&&!PC->bShowMouseCursor)
 {
  FVector Eye;FRotator Face;PC->GetPlayerViewPoint(Eye,Face);
  FHitResult Contact;
  W->LineTraceSingleByChannel(Contact,Eye,Eye+Face.Vector()*2400,ECC_Visibility,FCollisionQueryParams(SCENE_QUERY_STAT(HighwaterInspect),false,PC->GetPawn()));
  AFGBuildableManufacturer* Plant=Cast<AFGBuildableManufacturer>(Contact.GetActor());
  if(Plant!=Subject.Get()){Subject=Plant;Observed=Busy=Idle=Longest=0;}
  if(Plant)Progress=Plant->GetProductionProgress();
  UClass* Recipe=Plant?Plant->GetCurrentRecipe().Get():nullptr;
  if(Cast<AFGBuildableTradingPost>(Contact.GetActor()))
  {
   Msg=TEXT("HIGHWATER     /     WORKS DISPATCH");
   auto* M=AFGSchematicManager::Get(W);
   if(M&&M->GetActiveSchematic()){
    auto Contract=M->GetActiveSchematic();
    Msg+=TEXT("\n")+UFGSchematic::GetSchematicDisplayName(Contract).ToString();
    int32 Total=0,Unpaid=0;
    for(const auto& X:UFGSchematic::GetCost(Contract))Total+=X.Amount;
    for(const auto& X:M->GetRemainingCostFor(Contract)){
     Unpaid+=X.Amount;
     Msg+=TEXT("\n")+UFGItemDescriptor::GetItemName(X.ItemClass).ToString()+TEXT("   ")+FString::FromInt(X.Amount);
    }
    Progress=Total?1.f-float(Unpaid)/Total:1.f;
   }else Msg+=TEXT("\nSelect a shipment at the terminal.");
  }
  else if(auto* End=Cast<AHWRopeBase>(Plant))Msg=End->RopeStatus();
  else if(Recipe)
  {
   bool Active=Plant->IsProducing();
   Observed+=.125f;
   if(Active){Busy+=.125f;Idle=0;}else Idle+=.125f;
   Longest=FMath::Max(Idle,Longest);
   Msg+=FString::Printf(TEXT("%s    %.0f%%    %s"),*UFGRecipe::GetRecipeName(Recipe).ToString(),100*Plant->GetCurrentPotential(),Active?TEXT("running"):TEXT("waiting"));
   if(auto* Head=Cast<AHWMineHeadBase>(Plant))Msg+=TEXT("\n")+Head->MineStatus();
   if(auto* Engine=Cast<AHWSteamBase>(Plant))Msg+=FString::Printf(TEXT("\nAlternator    %.1f MW"),Engine->GetPowerInfo()?Engine->GetPowerInfo()->GetBaseProduction():0.f);
   const float Cycle=Plant->GetProductionCycleTime();
   if(Cycle>0.f&&FMath::IsFinite(Cycle)){
    Msg+=FString::Printf(TEXT("\n%.1f s per batch"),Cycle);
    if(Active)Msg+=FString::Printf(TEXT("    %.1f s left"),Cycle*(1.f-Progress));
    for(auto Out:Recipe->GetDefaultObject<UFGRecipe>()->GetProducts()){
     const bool Liquid=UFGItemDescriptor::GetForm(Out.ItemClass)!=EResourceForm::RF_SOLID;
     Msg+=FString::Printf(TEXT("\nRated    %.2f%s/min    %s"),60.*Out.Amount/(Cycle*(Liquid?1000.:1.)),Liquid?TEXT(" m³"):TEXT(""),*UFGItemDescriptor::GetItemName(Out.ItemClass).ToString());
    }
   }
   if(!Active)
   {
    FString Reason;
    if(Plant->IsProductionPaused())Reason=TEXT("Standby");
    else if(!Plant->HasPower())Reason=TEXT("No power");
    else if(auto* Input=Plant->GetInputInventory()){
     auto* R=Recipe->GetDefaultObject<UFGRecipe>();
     for(auto I:R->GetIngredients()){
      const int32 Missing=I.Amount-Input->GetNumItems(I.ItemClass);
      if(Missing<=0)continue;
      if(!Reason.IsEmpty())Reason+=TEXT("\n");
      Reason+=TEXT("Needs ")+HWField::Quantity(I.ItemClass,Missing)+TEXT(" more    ")+UFGItemDescriptor::GetItemName(I.ItemClass).ToString();
     }
     if(auto* Output=Plant->GetOutputInventory())for(auto I:R->GetProducts())if(Output->GetNumItems(I.ItemClass)+I.Amount>UFGItemDescriptor::GetStackSize(I.ItemClass)){if(!Reason.IsEmpty())Reason+=TEXT("\n");Reason+=TEXT("Clear ")+UFGItemDescriptor::GetItemName(I.ItemClass).ToString()+TEXT(" outlet");break;}
    }
    if(!Reason.IsEmpty())Msg+=TEXT("\n")+Reason;
   }
   if(Known&2)Msg+=FString::Printf(TEXT("\nActive %.0f%% over %.1f s"),100*Busy/Observed,Observed);
   if(Known&256)Msg+=FString::Printf(TEXT("    Longest stop %.1f s"),Longest);
   if(Known&4)
   {
    auto* Plan=Recipe->GetDefaultObject<UFGRecipe>();
    Msg+=TEXT("\nIn    ")+HWField::Stock(Plan->GetIngredients(),Plant->GetInputInventory());
    Msg+=TEXT("\nOut    ")+HWField::Stock(Plan->GetProducts(),Plant->GetOutputInventory());
   }
  }
  else Msg+=Plant?TEXT("Select a recipe"):TEXT("Look at a production machine within 24 m");
  if(Known&8)
  {
   const double Z=PC->GetPawn()->GetActorLocation().Z;
   Msg+=FString::Printf(TEXT("\nElevation %.1f m"),Z*.01);
   if(Contact.bBlockingHit)Msg+=FString::Printf(TEXT("    Target %+.1f m"),(Contact.ImpactPoint.Z-Z)*.01);
  }
  if(Known&2048)
  {
   double Best=DBL_MAX;FVector Target=FVector::ZeroVector;
   for(TActorIterator<AFGResourceNode> It(W);It;++It)
   {
    if(It->GetResourceClass()!=UHWPartSiderite::StaticClass()||!It->CanPlaceResourceExtractor())continue;
    double D=FVector::Distance(Eye,It->GetActorLocation());if(D<Best){Best=D;Target=It->GetActorLocation();}
   }
   Msg+=(Best<DBL_MAX?FString::Printf(TEXT("\nTin-bearing siderite    %.0f m    (%.0f, %.0f)"),Best*.01,Target.X*.01,Target.Y*.01):FString(TEXT("\nNo tin-bearing seams in survey range")));
  }
 }
 else{Subject.Reset();Observed=Busy=Idle=Longest=0;}
 Panel->Display(Msg,Progress);
 Overlay->SetVisibility(Msg.IsEmpty()&&!RadioOpen&&!LogOpen?EVisibility::Collapsed:EVisibility::HitTestInvisible);
}
void UHighwaterWorld::MapSites(ULevel* Level,UWorld* World)
{
 if(!Level||World!=GetWorld())return;
 for(AActor* A:Level->Actors)if(auto* N=Cast<AFGResourceNode>(A))
  {if(auto** New=SeamTypes.Find(N->GetResourceClass().Get()))N->SetResourceClass(*New);DressNode(N);}
}
int32 UHighwaterWorld::MapScanner(UObject* Owner,FName Field)
{
 if(!Owner)return 0;
 auto* Prop=FindFProperty<FArrayProperty>(Owner->GetClass(),Field);
 auto* Inner=Prop?CastField<FStructProperty>(Prop->Inner):nullptr;
 if(!Inner||Inner->Struct!=FScannableResourcePair::StaticStruct())return 0;
 auto& Pairs=*Prop->ContainerPtrToValuePtr<TArray<FScannableResourcePair>>(Owner);
 int32 Changed=0;
 for(auto& Pair:Pairs)
  if(auto** New=SeamTypes.Find(Pair.ResourceDescriptor.Get())){Pair.ResourceDescriptor=*New;++Changed;}
 // Replay of a stock unlock on a restored save must not add a second entry.
 if(Changed)for(int32 I=Pairs.Num()-1;I>0;--I)
  for(int32 J=0;J<I;++J)
   if(Pairs[I].ResourceDescriptor==Pairs[J].ResourceDescriptor&&Pairs[I].ResourceNodeType==Pairs[J].ResourceNodeType){Pairs.RemoveAt(I);break;}
 return Changed;
}
void UHighwaterWorld::Survey()
{
 UWorld* W=GetWorld();
 // Catch deferred deposit initialization, including deposits restored by a save.
 // SetResourceClass leaves location, mesh, occupancy, amount and purity alone.
 int32 Changed=0,Failed=0,Remapped=0;
 for(TActorIterator<AFGResourceNode> It(W);It;++It)
 {
  auto** New=SeamTypes.Find(It->GetResourceClass().Get());
  if(New)It->SetResourceClass(*New);
  DressNode(*It);if(!New)continue;
  if(It->GetResourceClass().Get()!=*New)++Failed;else ++Changed;
 }
 // Keep the game's progression for each scanner entry, including later unlocks.
 Remapped=MapScanner(AFGUnlockSubsystem::Get(W),TEXT("mScannableResourcesPairs"));
 if(Changed||Remapped)UE_LOG(LogHighwater,Display,TEXT("Highwater seams changed=%d scanner=%d failed=%d"),Changed,Remapped,Failed);
}
