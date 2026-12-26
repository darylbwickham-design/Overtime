#include "WorkshopRemote.h"
#include "WorksPreview.h"
#include "WorksCatalog.h"
#include "FGSchematicManager.h"
#include "FGInventoryComponent.h"
#include "FGPlayerController.h"
#include "Registry/RemoteCallObjectRegistry.h"
#include "EngineUtils.h"
#include "Engine/World.h"
#include "Engine/GameInstance.h"
#include "InputCoreTypes.h"
#include "WorkshopOrders.inl"
#include "TimerManager.h"
#include "Engine/StaticMesh.h"
#include "UObject/ConstructorHelpers.h"
#include "Net/UnrealNetwork.h"

namespace {
 AHWLogbook* WorkshopBook(UWorld* W){
  for(TActorIterator<AHWLogbook> It(W);It;++It)return *It;
  return nullptr;
 }
 int32 Capacity(UWorld* W){
  auto* B=WorkshopBook(W);
  return 8+(B?(B->Expedition>=26?4:B->Expedition>=18?2:B->Expedition>=9?1:0):0);
 }
}
void AHWFieldStand::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
 Super::GetLifetimeReplicatedProps(OutLifetimeProps);
 DOREPLIFETIME(AHWFieldStand,bDriveInstalled);
}
AHWLogbook::AHWLogbook()
{
 bReplicates=true;
 bAlwaysRelevant=true;
}
void AHWLogbook::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
 Super::GetLifetimeReplicatedProps(OutLifetimeProps);
 DOREPLIFETIME(AHWLogbook,DriveOwners);
}
bool AHWFieldStand::HasFreeDrive(UWorld* W,int32& Used,int32& Total)
{
 Used=0;
 Total=Capacity(W);
 auto* Book=WorkshopBook(W);
 if(!Book)return false;
 for(const auto& Owner:Book->DriveOwners)if(!Owner.IsEmpty())++Used;
 Used+=Book->HeldDrives.Num();
 return Used<Total;
}
void AHWWorksPreview::CheckValidPlacement()
{
 Super::CheckValidPlacement();
 if(GetBuildClass()&&GetBuildClass()->IsChildOf(AHWCompactDrill::StaticClass())&&
    !HWDrillSite(GetWorld(),GetActorLocation(),GetBuildClass()->IsChildOf(AHWFieldDrill::StaticClass())))
  AddConstructDisqualifier(UHWNoDrillOre::StaticClass());
 int32 Used,Total;
 int32 Seat;
 if(GetBuildClass()&&GetBuildClass()->IsChildOf(AHWFieldStand::StaticClass())&&!WorkshopSeat(Seat))
  AddConstructDisqualifier(UFGCDInvalidPlacement::StaticClass());
 if(GetBuildClass() && (GetBuildClass()->IsChildOf(AHWFieldStand::StaticClass())||GetBuildClass()->IsChildOf(AHWFieldDrill::StaticClass())) &&
    !AHWFieldStand::HasFreeDrive(GetWorld(),Used,Total))AddConstructDisqualifier(UHWNoWorkshopDrive::StaticClass());
}
// Never put a provisional identity in the replicated, saved owner array.
// Scope exit releases both holds even when another gun hook cancels the build.
struct FHWWorkshopReservation
{
 AHWLogbook* Ledger;
 int32 Seat,Drive;
 ~FHWWorkshopReservation(){
  if(!IsValid(Ledger))return;
  if(Seat!=INDEX_NONE)Ledger->HeldSeats.Remove(Seat);
  Ledger->HeldDrives.Remove(Drive);
  AHWFieldStand::Reconcile(Ledger->GetWorld());
 }
 void Commit(AActor* Built){
  if(!IsValid(Built)||!IsValid(Ledger)||Built->IsActorBeingDestroyed())return;
  if(!Built->IsA<AHWFieldStand>()&&!Built->IsA<AHWFieldDrill>())return;
  auto& Owners=Ledger->DriveOwners;
  if(Owners.IsValidIndex(Drive)&&Owners[Drive].IsEmpty()&&!Owners.Contains(Built->GetName()))
   Owners[Drive]=Built->GetName();
  Ledger->ForceNetUpdate();
 }
};
bool AHWWorksPreview::WithWorkshopReservation(TFunctionRef<void()> Build)
{
 const auto Class=GetBuildClass();
 if(!Class||PendingReservation)return false;
 if(!HasAuthority()){Build();return true;}
 auto* World=GetWorld();
 const bool Stand=Class->IsChildOf(AHWFieldStand::StaticClass());
 const bool Drill=Class->IsChildOf(AHWFieldDrill::StaticClass());
 if(Class->IsChildOf(AHWCompactDrill::StaticClass())&&!HWDrillSite(World,GetActorLocation(),Drill))return false;
 if(!Stand&&!Drill){Build();return true;}
 AHWFieldStand::Reconcile(World);
 auto* Ledger=WorkshopBook(World);
 if(!Ledger)return false;
 int32 Seat=INDEX_NONE;
 if(Stand&&(!WorkshopSeat(Seat)||Ledger->HeldSeats.Contains(Seat)))return false;
 const int32 Limit=Capacity(World);
 for(int32 Slot=0;Slot<Limit;++Slot){
  if(!Ledger->DriveOwners.IsValidIndex(Slot)||!Ledger->DriveOwners[Slot].IsEmpty()||Ledger->HeldDrives.Contains(Slot))continue;
  FHWWorkshopReservation Hold{Ledger,Seat,Slot};
  if(Seat!=INDEX_NONE)Ledger->HeldSeats.Add(Seat);
  Ledger->HeldDrives.Add(Slot);
  TGuardValue<FHWWorkshopReservation*> Active(PendingReservation,&Hold);
  Build();
  return true;
 }
 return false;
}
AActor* AHWWorksPreview::Construct(TArray<AActor*>& OutActors,FNetConstructionID ID)
{
 auto* Built=Super::Construct(OutActors,ID);
 if(PendingReservation)PendingReservation->Commit(Built);
 return Built;
}
void AHWFieldStand::EnsureTrays()
{
 if(!HasAuthority())return;
 auto* Recipe=GetCurrentRecipe()?GetCurrentRecipe()->GetDefaultObject<UFGRecipe>():nullptr;
 auto Ensure=[](UFGInventoryComponent* Inventory,int32 Size){
  if(Inventory && Inventory->GetSizeLinear()<Size)Inventory->Resize(Size);
 };
 Ensure(GetInputInventory(),Recipe?FMath::Max(1,Recipe->GetIngredients().Num()):1);
 Ensure(GetOutputInventory(),Recipe?FMath::Max(1,Recipe->GetProducts().Num()):1);
 // Dynamic trays are added after the manufacturer has set up its native filters.
 if(Recipe)if(auto* Tray=GetOutputInventory()){
  const auto& Products=Recipe->GetProducts();
  for(int I=0;I<Tray->GetSizeLinear();++I){
   TSubclassOf<UFGItemDescriptor> Want;
   if(Products.IsValidIndex(I))Want=Products[I].ItemClass;
   if(Tray->GetAllowedItemOnIndex(I)!=Want)Tray->SetAllowedItemOnIndex(I,Want);
  }
 }
}
void AHWFieldStand::DisplayDrive()
{
 Drive.Store(bDriveInstalled);
 if(Pack)Pack->SetVisibility(bDriveInstalled);
}
void AHWFieldStand::InstallDrive(bool Enabled)
{
 if(bDriveInstalled==Enabled)return;
 bDriveInstalled=Enabled;
 DisplayDrive();
 ForceNetUpdate();
}
void AHWFieldStand::PreSaveGame_Implementation(int32 Version,int32 GameVersion)
{
 SavedBatches=Batches.Load();
 Super::PreSaveGame_Implementation(Version,GameVersion);
}
void AHWFieldStand::Factory_ProductionCycleCompleted(float Rate)
{
 Super::Factory_ProductionCycleCompleted(Rate);
 int32 Left=Batches.Load();
 if(Left>0)Batches.CompareExchange(Left,Left-1);
}
void AHWFieldStand::BeginPlay()
{
 Batches.Store(SavedBatches);
 Super::BeginPlay();
 if(GetNetMode()!=NM_DedicatedServer){
  ToolMotion();
  GetWorldTimerManager().SetTimer(ToolTimer,this,&AHWFieldStand::ToolMotion,1.f/45.f,true);
 }
 DisplayDrive();
 if(!HasAuthority())return;
 // Prepare slot zero for the recipe picker. Leave new stands unconfigured
 // and retain any recipe restored from a save or blueprint.
 EnsureTrays();
 mCurrentRecipeChanged.AddUniqueDynamic(this,&AHWFieldStand::ClaimDrive);
 Reconcile(GetWorld());
}
void AHWFieldStand::Release()
{
 InstallDrive(false);
 if(auto* Book=WorkshopBook(GetWorld())){
  auto& Pool=Book->DriveOwners;
  if(auto* OwnerName=Pool.FindByKey(SlotName()))OwnerName->Reset();
 }
 Slot=-2;
}
void AHWFieldStand::Dismantle_Implementation()
{
 if(HasAuthority())Release();
 Super::Dismantle_Implementation();
}
void AHWFieldStand::EndPlay(const EEndPlayReason::Type Reason)
{
 GetWorldTimerManager().ClearTimer(ToolTimer);
 mCurrentRecipeChanged.RemoveDynamic(this,&AHWFieldStand::ClaimDrive);
 if(HasAuthority()&&Reason==EEndPlayReason::Destroyed)Release();
 Drive.Store(false);
 Super::EndPlay(Reason);
}
void AHWFieldStand::SetIsProductionPaused(bool Paused)
{
 Super::SetIsProductionPaused(Paused);
 if(!HasAuthority()||!HasActorBegunPlay())return;
 if(!Paused && Batches.Load()==0)Batches.Store(1);
}
void AHWFieldStand::ClaimDrive(TSubclassOf<UFGRecipe> Recipe)
{
 if(!HasAuthority())return;
 EnsureTrays();
 if(ChangingOrder)return;
 PendingJobs.Reset();PendingAmounts.Reset();
 Batches.Store(-1);
 if(Recipe&&Slot<0&&!IsProductionPaused())Slot=-1;
 Reconcile(GetWorld());
}
// Slots persist while a stand is streamed out. A stale saved slot can never
// reclaim a drive that was recalled while the stand was unavailable.
void AHWFieldStand::Reconcile(UWorld* W)
{
 if(!W||W->GetNetMode()==NM_Client)return;
 auto* Book=WorkshopBook(W);
 // BeginPlay runs inside Construct. Bind the returned actor before assigning
 // drives to any pending jobs, including restored machines.
 if(!Book||!Book->HeldDrives.IsEmpty())return;
 auto& Pool=Book->DriveOwners;
 const int32 Max=Capacity(W);
 if(Pool.Num()<Max)Pool.SetNum(Max);
 for(TActorIterator<AHWFieldDrill> It(W);It;++It)It->ReserveDrive(Book,Max);
 TArray<AHWFieldStand*> Pending;
 for(TActorIterator<AHWFieldStand> It(W);It;++It){
  auto* S=*It;
  if(S->IsActorBeingDestroyed()||S->GetIsDismantled()||S->GetIsPendingDismantleRemoval()||!S->HasActorBegunPlay())continue;
  if(S->Slot>=0&&(!Pool.IsValidIndex(S->Slot)||Pool[S->Slot]!=S->SlotName())){
   S->Slot=-2;
   S->InstallDrive(false);
  }
  if(!S->ChangingOrder&&S->Batches.Load()==0&&!S->IsProductionPaused()&&!S->PendingJobs.IsEmpty())S->StartNextOrder();
  if(S->Slot<0)Pending.Add(S);
  else S->InstallDrive(S->Slot>=0&&S->Slot<Max);
 }
 Pending.Sort([](const AHWFieldStand& A,const AHWFieldStand& B){return A.GetFName().LexicalLess(B.GetFName());});
 for(auto* S:Pending){
  int32 Index=Pool.IndexOfByKey(S->SlotName());
  if(Index<0)Index=Pool.IndexOfByPredicate([](const FString& Name){return Name.IsEmpty();});
  if(Index<0||Index>=Max)break;
  Pool[Index]=S->SlotName();
  S->Slot=Index;
  S->InstallDrive(true);
 }
}

void UHWWorkshopRegistry::Initialize(FSubsystemCollectionBase& Collection)
{
 Super::Initialize(Collection);
 if(auto* R=Collection.InitializeDependency<URemoteCallObjectRegistry>())R->RegisterRemoteCallObject(UHWWorkshopRemote::StaticClass());
}
void UHWWorkshopRemote::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const
{
 Super::GetLifetimeReplicatedProps(OutLifetimeProps);
 DOREPLIFETIME(UHWWorkshopRemote,Ready);
}
void UHWWorkshopRemote::ClientWorkshop_Implementation(const FString& Report){ReportText=Report;}
void UHWWorkshopRemote::ServerWorkshop_Implementation(uint8 Action)
{
 auto* W=GetWorld();
 if(!W||Action>5||!GetOwnerPlayerCharacter())return;
 double Now=W->GetTimeSeconds();
 if(Now-LastRequest<.04)return;
 LastRequest=Now;
 if(Action==5){Feedback=FitBelt();FeedbackUntil=Now+4.;Action=0;}
 auto* Book=WorkshopBook(W);
 if(!Book)return;
 auto& Pool=Book->DriveOwners;
 TArray<FString> Names;
 TMap<FString,AHWFieldStand*> Loaded;
 TMap<FString,AHWFieldDrill*> Drills;
 for(TActorIterator<AHWFieldDrill> It(W);It;++It)if(!It->IsActorBeingDestroyed()&&!It->GetIsDismantled()){
  Names.Add(It->GetName());
  Drills.Add(It->GetName(),*It);
 }
 for(TActorIterator<AHWFieldStand> It(W);It;++It)if(!It->IsActorBeingDestroyed()){
  Names.Add(It->SlotName());
  Loaded.Add(It->SlotName(),*It);
 }
 for(const auto& Id:Pool)if(!Id.IsEmpty())Names.AddUnique(Id);
 Names.Sort();
 int32 Index=Names.IndexOfByKey(Selection);
 if(Action==1||Index<0){
  Confirm.Reset();
  Index=Names.Num()?(Index+1)%Names.Num():-1;
  Selection=Index<0?FString():Names[Index];
  Action=0;
 }
 auto* S=Loaded.FindRef(Selection);
 auto* Drill=Drills.FindRef(Selection);
 FString Note;
 if(Action==2&&!Selection.IsEmpty()){
  if(Drill){
   Drill->SetIsProductionPaused(!Drill->IsProductionPaused());
   Note=Drill->IsProductionPaused()?TEXT("Paused. Drive stays installed."):TEXT("Drill resumed.");
  }else if(S){
   S->SetIsProductionPaused(!S->IsProductionPaused());
   Note=S->IsProductionPaused()?TEXT("Paused. Drive stays installed."):TEXT("Stand resumed.");
  }
  AHWFieldStand::Reconcile(W);
 }
 if(Action==3&&S&&S->GetCurrentRecipe()){
  Confirm.Reset();
  S->PendingJobs.Reset();S->PendingAmounts.Reset();
  int32 N=S->Batches.Load();
  S->Batches.Store(N<0?1:N<5?5:N<10?10:-1);
  if(N==0)S->SetIsProductionPaused(false);
 }
 if(Action==4&&S){
  Confirm.Reset();
  Feedback=S->PlanList(GetOwnerPlayerController(),GetOwnerPlayerCharacter());
  FeedbackUntil=Now+5.;
 }
 if(!Note.IsEmpty()){Feedback=Note;FeedbackUntil=Now+4.;}
 if(FeedbackUntil>Now)Note=Feedback;
 int32 Used=0;
 for(const auto& Id:Pool)if(!Id.IsEmpty())++Used;
 FString Text=FString::Printf(TEXT("FIELD WORKSHOP    %d / %d drives in use\n"),Used,Capacity(W));
 if(S){
  const auto P=S->GetActorLocation()/100.;
  const TCHAR* Name=S->IsA<AHWPlantFieldCrusher>()?TEXT("Sample Crusher"):S->IsA<AHWPlantFieldFurnace>()?TEXT("Crucible Furnace"):TEXT("Workshop Press");
  Text+=FString::Printf(TEXT("%d of %d   %s   (%.0f, %.0f, %.0f) m\n"),Index+1,Names.Num(),Name,P.X,P.Y,P.Z);
  Text+=S->Slot>=0?FString::Printf(TEXT("Drive %d installed"),S->Slot+1):FString(S->Slot==-1?TEXT("Waiting for a drive"):TEXT("Waiting for a drive"));
  if(auto Recipe=S->GetCurrentRecipe()){
   auto* R=Recipe->GetDefaultObject<UFGRecipe>();
   int32 N=S->Batches.Load(),ReadyCount=MAX_int32;
   Text+=TEXT("\n")+UFGRecipe::GetRecipeName(Recipe).ToString();
   for(auto I:R->GetIngredients()){
    int32 Have=S->GetInputInventory()?S->GetInputInventory()->GetNumItems(I.ItemClass):0;
    ReadyCount=FMath::Min(ReadyCount,Have/FMath::Max(I.Amount,1));
    Text+=FString::Printf(TEXT("\nIn   %d / %d   %s"),Have,I.Amount*FMath::Max(1,N),*UFGItemDescriptor::GetItemName(I.ItemClass).ToString());
   }
   for(auto O:R->GetProducts()){
    int32 Have=S->GetOutputInventory()?S->GetOutputInventory()->GetNumItems(O.ItemClass):0;
    Text+=FString::Printf(TEXT("\nOut   %d   %s"),Have,*UFGItemDescriptor::GetItemName(O.ItemClass).ToString());
   }
   Text+=N<0?FString(TEXT("\nRepeat while stocked")):FString::Printf(TEXT("\n%d batches remaining"),N);
   Text+=FString::Printf(TEXT("   /   %d loaded   /   %.0f s this cycle"),ReadyCount,S->GetProductionCycleTime()*(1.-S->GetProductionProgress()));
  }
  if(!S->PendingJobs.IsEmpty())Text+=FString::Printf(TEXT("\n%d more jobs. Empty both trays between jobs."),S->PendingJobs.Num());
 }else if(Drill){
  const auto P=Drill->GetActorLocation()/100.;
  Text+=FString::Printf(TEXT("%d of %d   Field Drill   (%.0f, %.0f, %.0f) m\n"),Index+1,Names.Num(),P.X,P.Y,P.Z);
  const int32 Slot=Pool.IndexOfByKey(Selection);
  Text+=Slot<0?FString(TEXT("Waiting for a drive")):FString::Printf(TEXT("Drive %d installed"),Slot+1);
  Text+=TEXT("\n")+Drill->MineStatus();
  if(Drill->IsProductionPaused())Text+=TEXT("\nPaused");
 }else Text+=Selection.IsEmpty()?TEXT("Place a stand under Field Workshop."):TEXT("Unloaded workshop or drill   ")+Selection;

 Text+=TEXT("\n")+Note+TEXT("\nF6 next    Ctrl+F6 pause / resume    Alt+F6 close");
 if(!Drill)Text+=TEXT("\nShift+F6 batches    Ctrl+Shift+F6 load list    Ctrl+F9 belt speed");
 ClientWorkshop(Text);
}
void UHighwaterWorld::PollWorkshop(APlayerController* PC)
{
 bool Held=PC->IsInputKeyDown(EKeys::F6);
 bool Tap=Held&&!WorkshopHeld&&!PC->bShowMouseCursor;
 WorkshopHeld=Held;
 if(Tap&&(PC->IsInputKeyDown(EKeys::LeftAlt)||PC->IsInputKeyDown(EKeys::RightAlt))){WorkshopOpen=false;return;}
 const bool Ctrl=PC->IsInputKeyDown(EKeys::LeftControl)||PC->IsInputKeyDown(EKeys::RightControl);
 const bool Shift=PC->IsInputKeyDown(EKeys::LeftShift)||PC->IsInputKeyDown(EKeys::RightShift);
 const bool Belt=PC->IsInputKeyDown(EKeys::F9)&&Ctrl;
 const bool Speed=Belt&&!BeltHeld&&!PC->bShowMouseCursor;
 BeltHeld=Belt;
 if(!WorkshopOpen&&!Tap&&!Speed)return;
 uint8 Action=0;
 if(Tap&&WorkshopOpen)Action=PC->IsInputKeyDown(EKeys::LeftControl)||PC->IsInputKeyDown(EKeys::RightControl)?2:
   PC->IsInputKeyDown(EKeys::LeftShift)||PC->IsInputKeyDown(EKeys::RightShift)?3:1;
 if(Tap&&WorkshopOpen&&Shift&&Ctrl)Action=4;
 if(Speed){Action=5;Tap=true;}
 WorkshopOpen=true;
 auto* Controller=Cast<AFGPlayerController>(PC);
 auto* R=Controller?Controller->GetRemoteCallObjectOfClass<UHWWorkshopRemote>():nullptr;
 if(!R){WorkshopDisplay=TEXT("Waiting for workshop connection.    Alt+F6 close");return;}
 double Now=GetWorld()->GetTimeSeconds();
 if(Tap||Now>=ReadWorkshopAt){ReadWorkshopAt=Now+1.;R->ServerWorkshop(Action);}
 WorkshopDisplay=R->ReportText;
}
void AHWFieldStand::FitWorkshop(USceneComponent* Frame,const TCHAR* Key)
{
 auto Part=[&](const TCHAR* Label,const TCHAR* Asset,FVector Origin){
  auto* C=CreateDefaultSubobject<UStaticMeshComponent>(FName(Label));
  C->SetupAttachment(Frame);
  C->SetMobility(EComponentMobility::Movable);
  C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
  C->SetGenerateOverlapEvents(false);
  C->SetCanEverAffectNavigation(false);
  ConstructorHelpers::FObjectFinder<UStaticMesh> Mesh(*FString::Printf(TEXT("/Highwater/Works/SM_Field%s.SM_Field%s"),Asset,Asset));
  C->SetStaticMesh(Mesh.Object);
  C->SetRelativeLocation(Origin);
  return C;
 };
 bool Crusher=FCString::Strcmp(Key,TEXT("FieldCrusher"))==0;
 bool Furnace=FCString::Strcmp(Key,TEXT("FieldFurnace"))==0;
 Pack=Part(TEXT("PortableDrive"),TEXT("Motor"),Crusher?FVector(57,-35,65):Furnace?FVector(44,-35,60):FVector(55,-28,60));
 Pack->SetVisibility(false);
 if(Crusher){
  Tools.Add(Part(TEXT("JawA"),TEXT("Roll"),FVector(-16,0,87)));
  Tools.Add(Part(TEXT("JawB"),TEXT("Roll"),FVector(16,0,87)));
  Tools.Add(Part(TEXT("OreFeed"),TEXT("Stock"),FVector(0,0,126)));
 }else if(Furnace){
  Tools.Add(Part(TEXT("Trunnion"),TEXT("Pot"),FVector(0,0,118)));
  Tools.Add(Part(TEXT("CastStream"),TEXT("Pour"),FVector(0,-32,108)));
 }else{
  Tools.Add(Part(TEXT("PressDie"),TEXT("Ram"),FVector(0,-12,95)));
  Tools.Add(Part(TEXT("Mandrel"),TEXT("Winder"),FVector(0,-12,66.5)));
  Tools.Add(Part(TEXT("Agitator"),TEXT("Mixer"),FVector(0,-12,66.5)));
  Tools.Add(Part(TEXT("WorkBlank"),TEXT("Blank"),FVector(0,-12,66.5)));
  Tools[1]->SetVisibility(false);
  Tools[2]->SetVisibility(false);
 }
 Tools.Last()->SetVisibility(false);
}
void AHWFieldStand::ToolMotion()
{
 if(Tools.IsEmpty()||!IsValid(Tools[0]))return;
 if(!WasRecentlyRendered(.35f)&&GetWorld()->GetTimeSeconds()>2.)return;
 const bool Live=Drive.Load()&&IsProducing();
 const double P=FMath::Clamp(double(GetProductionProgress()),0.,1.);
 auto Ease=[](double X){X=FMath::Clamp(X,0.,1.);return X*X*(3.-2.*X);};
 if(Tools.Num()==3){
  for(int32 I=0;I<2;I++)Tools[I]->SetRelativeRotation(FQuat(FVector::RightVector,(I?1.:-1.)*P*8.*PI));
  const double Feed=FMath::Frac(P*4.);
  Tools[2]->SetVisibility(Live&&Feed<.88);
  Tools[2]->SetRelativeLocation(FVector(0,0,132.-40.*Ease(Feed/.88)));
  Tools[2]->SetRelativeRotation(FRotator(Feed*98,Feed*28,0));
  Tools[2]->SetRelativeScale3D(FVector(1.-.97*Ease((Feed-.64)/.24)));
 }else if(Tools.Num()==2){
  const double T=1.07*(Ease((P-.45)/.22)-Ease((P-.84)/.16));
  Tools[0]->SetRelativeRotation(FQuat(FVector::ForwardVector,T));
  const double Z=118.-28.*FMath::Sin(T)+19.*FMath::Cos(T);
  const double Y=-28.*FMath::Cos(T)-19.*FMath::Sin(T);
  const double Flow=Ease((P-.628)/.05)-Ease((P-.81)/.045);
  Tools[1]->SetVisibility(Live&&Flow>.001);
  Tools[1]->SetRelativeLocation(FVector(0,Y,Z));
  Tools[1]->SetRelativeScale3D(FVector(Flow,Flow,FMath::Max(.01,(Z-72.)*Flow)));
 }else{
  auto R=GetCurrentRecipe();
  const bool Wind=R==UHWMakeFieldWire::StaticClass()||R==UHWMakeFieldCable::StaticClass()||R==UHWMakeFieldWireRod::StaticClass();
  const bool Mix=R==UHWMakeFieldMix::StaticClass();
  Tools[1]->SetVisibility(Wind);
  Tools[2]->SetVisibility(Mix);
  Tools[3]->SetVisibility(!Wind&&!Mix&&Live);
  if(Wind||Mix){
   Tools[0]->SetRelativeLocation(FVector(0,-12,Mix?98.:95.));
   Tools[Mix?2:1]->SetRelativeRotation(FQuat(FVector::UpVector,P*PI*(Mix?12.:18.)));
  }else{
   const int32 Count=R==UHWMakeFieldOrder::StaticClass()?22:R==UHWMakeFieldTools::StaticClass()?21:1;
   const double F=FMath::Frac(Count*P);
   const double Close=Ease((F-.24)/.32),Open=Ease((F-.61)/.21);
   const double Spread=Ease((F-.50)/.06);
   Tools[0]->SetRelativeLocation(FVector(0,-12,95.-24.8*(Close-Open)-1.75*Spread*(1.-Open)));
   Tools[3]->SetRelativeLocation(FVector(0,-12+34*(1.-Ease(F/.24))-29.*Ease((F-.82)/.18),66.5));
   Tools[3]->SetRelativeScale3D(FVector(1.+.42*Spread,1.+.52*Spread,1.-.54*Spread));
  }
 }
}
