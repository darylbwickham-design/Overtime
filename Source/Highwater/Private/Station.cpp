#include "Works.h"
#include "WorksPreview.h"
#include "MineHead.h"
#include "RiftArtwork.h"
#include "Engine/Texture2D.h"
#include "Components/BoxComponent.h"
#include "OutpostFootprint.h"
#include "FGFactoryColoringTypes.h"
#include "FGItemPickup.h"
#include "FGPlayerStartTradingPost.h"
#include "Components/ChildActorComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "EngineUtils.h"
#include "TimerManager.h"
#include "LanceRuntime.inl"
#include "OutpostWildlife.inl"

namespace HWInduction
{
 enum class ERiftRig : uint8 {Deck, TowerJack, TowerPad, Knee, Spine, JackBody, Race, Socket, Yoke, Hanger, Bay, Console, Flange, Seal, Fork, Derrick, Cassette, Mirror, Iris, Breech, Shield, Rail, Barrel, Bore, Rotor, Seat, Strut, Gantry, Lift, Bridge, Dog, Clasp, Petal, Feed, Heel, Jacket, Plenum, Gimbal, Cover, Leaf, Shroud, Knuckle, Footing, Brace, MastFoot, TopPlate, Well, Apron, PitDoor, Crown, Jack, Shoe, Slat, Spar, Toe, Pile, Saddle, Stay, Scute, Hatch};
 struct FRow
 {
  int Level;
  ERiftRig Rig;
  int Index;
  const TCHAR* Name;
  double X,Y,Z,QX,QY,QZ,QW,SX,SY,SZ;
  double Stroke=0.;
  FTransform Pose() const {
   // The outdoor screen is used from local +X. Correct its authored yaw
   // at the desk pivot for both construction and deployment playback.
   FQuat Facing=FQuat(QX,QY,QZ,QW).GetNormalized();
   if(Rig==ERiftRig::Console)Facing=FQuat(FVector::UpVector,PI)*Facing;
   return FTransform(Facing,FVector(X,Y,Z),FVector(SX,SY,SZ));
  }
 };
 static const FRow Rows[]={
 #include "RiftParts.inl"
 #include "RiftSkin.inl"
 };
 static bool IsSolidRig(ERiftRig Type){return Type==ERiftRig::Toe||Type==ERiftRig::Pile||Type==ERiftRig::Saddle||Type==ERiftRig::Stay||Type==ERiftRig::Deck||Type==ERiftRig::Console||Type==ERiftRig::Seal||Type==ERiftRig::Flange||Type==ERiftRig::Breech||Type==ERiftRig::Strut||Type==ERiftRig::Rail||Type==ERiftRig::Shield||Type==ERiftRig::Barrel||Type==ERiftRig::Knuckle||Type==ERiftRig::Shroud||Type==ERiftRig::Gantry||Type==ERiftRig::Seat||Type==ERiftRig::Footing||Type==ERiftRig::Brace||Type==ERiftRig::Crown;}
 // Parts shadowed below the lip of the deployment well.
 static bool Core(ERiftRig K){
  using R=ERiftRig;
  return K==R::Breech||K==R::Shield||K==R::Feed||K==R::Heel||K==R::Clasp||K==R::Petal||K==R::Leaf||K==R::Iris||K==R::Mirror;
 }
 // Use the same manufactured parts at landing and in service. No new
 // geometry is introduced when the first support unlocks.
 static bool Parked(const FRow& R,int L){
  using K=ERiftRig;
  if(L<4&&R.Level==4&&(R.Rig==K::Brace||R.Rig==K::Crown||R.Rig==K::Socket||R.Rig==K::Yoke||(R.Rig==K::Footing&&R.Index<2)))return true;
  // Keep the upper brace sockets with their host course even before docking.
  if(R.Rig==K::Rotor&&R.Index>=384&&((L==6&&R.Level==7&&R.Index%8==1)||
     (L==7&&R.Level==8&&R.Index%8==2)))return true;
  return L<6&&R.Level==6&&(R.Rig==K::TowerPad||R.Rig==K::TowerJack);
 }
 static int Tier(int Order){int L=0; for(int N:{9,14,18,21,23,25,27,28})L+=Order>=N;return L;}
 // Drives are pooled by FieldStand.cpp. Every physical seat accepts any free drive.
 static constexpr int Bays(int){return 12;}
 static double Ease(double T,double A,double B){double F=FMath::Clamp((T-A)/(B-A),0.,1.);return F*F*F*(F*(F*6.-15.)+10.);}
 static UStaticMeshComponent* Add(AActor* Owner,USceneComponent* Parent,UStaticMesh* Mesh,const FTransform& Pose,bool Solid=false,bool PendingPose=false)
 {
  auto* C=NewObject<UStaticMeshComponent>(Owner,NAME_None,RF_Transient);
  C->SetMobility(EComponentMobility::Movable);
  C->SetupAttachment(Parent);C->SetStaticMesh(Mesh);
  // Never publish a newly registered component at its export pose. That
  // pose is the fully deployed machine, even when the first stroke is zero.
  if(PendingPose)C->SetHiddenInGame(true);
  C->SetRelativeTransform(Pose);
  C->SetCollisionProfileName(Solid?TEXT("BlockAll"):TEXT("NoCollision"));
  C->SetGenerateOverlapEvents(false);C->SetCanEverAffectNavigation(false);
  C->RegisterComponent();
  return C;
 }
 static FTransform Centre(UStaticMesh* Mesh,const FVector& CentrePoint,double Diameter)
 {
  auto Bounds=Mesh->GetBounds();
  // The carriage rolls. Contain even the diagonal tips of the artifact
  // within the same 39 cm swept radius used to machine the recess.
  const double Scale=Diameter/FMath::Max(1.,2.*Bounds.SphereRadius);
  return FTransform(FQuat::Identity,CentrePoint-Bounds.Origin*Scale,FVector(Scale));
 }
}

void UHighwaterWorld::PrepareSpheres()
{
 if(!Lance&&GetWorld()->GetNetMode()!=NM_DedicatedServer){
  Lance=MakeShared<FLanceRuntime>();
  TArray<FSoftObjectPath> Paths;
  for(const TCHAR* Name:{TEXT("M_Lance"),TEXT("M_OutpostPaint"),TEXT("M_OutpostTravel")})
   Paths.Emplace(FString::Printf(TEXT("/Highwater/Works/%s.%s"),Name,Name));
  using namespace HWInduction;
  for(const auto& R:Rows){
   if(R.Level!=0&&!Parked(R,0))continue;
   if(R.Rig==ERiftRig::Deck||R.Rig==ERiftRig::Console||R.Rig==ERiftRig::Bay||R.Rig==ERiftRig::Toe||
      R.Rig==ERiftRig::Pile||R.Rig==ERiftRig::Saddle||R.Rig==ERiftRig::Seal||R.Rig==ERiftRig::Jack||R.Rig==ERiftRig::Shoe)
    Paths.AddUnique(FSoftObjectPath(FString::Printf(TEXT("/Highwater/Works/%s.%s"),R.Name,R.Name)));
  }
  SiteStream=UAssetManager::GetStreamableManager().RequestAsyncLoad(MoveTemp(Paths));
 }
 UClass* Kind=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Prototype/WAT/Desc_WAT2.Desc_WAT2_C"));
 if(!Kind)return;
 SphereKind=Kind;
 // Inventory and milestone previews share the supplied Early Access icon.
 if(auto* Icon=HWRiftArtwork::MercerSphere()){
  for(const TCHAR* Name:{TEXT("mSmallIcon"),TEXT("mPersistentBigIcon")})
   if(auto* Field=FindFProperty<FObjectPropertyBase>(Kind,Name))
    Field->SetObjectPropertyValue_InContainer(Kind->GetDefaultObject(),Icon);
 }
 // Resolve against the player's installation. The SDK editor meshes are placeholder cubes.
 LegacySphere=LoadObject<UStaticMesh>(nullptr,TEXT("/Game/FactoryGame/World/Benefit/AlienArtifact/Mesh/AlienArtifact_03_static.AlienArtifact_03_static"));
 if(!LegacySphere){UE_LOG(LogHighwater,Warning,TEXT("Outpost legacy Sphere unavailable"));return;}
 if(auto* Field=FindFProperty<FObjectPropertyBase>(UFGItemDescriptor::StaticClass(),TEXT("mConveyorMesh")))
  Field->SetObjectPropertyValue_InContainer(Kind->GetDefaultObject(),LegacySphere.Get());
 UE_LOG(LogHighwater,Display,TEXT("Outpost reflector mesh %s"),*LegacySphere->GetName());
 for(TActorIterator<AFGItemPickup> It(GetWorld());It;++It)CommissionSphere(*It);
 GetWorld()->AddOnActorSpawnedHandler(FOnActorSpawned::FDelegate::CreateUObject(this,&UHighwaterWorld::CommissionSphere));
}

void UHighwaterWorld::CommissionSphere(AActor* Actor)
{
 if(auto* Hatcher=Cast<AFGCrabHatcher>(Actor)){
  if(Landing.IsValid()&&Hatcher->HasActorBegunPlay())HWOutpostWildlife::Update(Hatcher,Landing->DeckFrame.Get());
  return;
 }
 auto* Pickup=Cast<AFGItemPickup>(Actor);
 if(!IsValid(Pickup)||Pickup->GetWorld()!=GetWorld())return;
 const auto PickupClass=Pickup->GetClass()->GetFName();
 if((PickupClass==TEXT("BP_WAT1_C")||PickupClass==TEXT("BP_WAT2_C"))&&
    Pickup->GetClass()->GetPathName().StartsWith(TEXT("/Game/FactoryGame/Prototype/WAT/"))&&
    GetWorld()->GetNetMode()!=NM_DedicatedServer)ProximitySpeakers.Add(Pickup);
 if(!LegacySphere)return;
 if(!Pickup->GetClass()->GetName().StartsWith(TEXT("BP_WAT2"))&&Pickup->GetPickupItemClass().Get()!=SphereKind.Get())return;
 if(WildSpheres.Contains(Actor))return;
 WildSpheres.Add(Actor);
 // Batch all pickups loaded by the same partition on the next tick.
 if(!SphereRefreshQueued){
  SphereRefreshQueued=true;
  GetWorld()->GetTimerManager().SetTimerForNextTick(this,&UHighwaterWorld::RefreshSpheres);
 }
}

void UHighwaterWorld::RefreshSpheres()
{
 SphereRefreshQueued=false;
 HWOutpostWildlife::Refresh(GetWorld(),Landing.IsValid()?Landing->DeckFrame.Get():nullptr);
 // Replication and significance changes can restore native visuals. Only
 // revisit the loaded candidates during the existing deposit survey.
 for(auto It=WildSpheres.CreateIterator();It;++It){
  auto* Item=Cast<AFGItemPickup>((*It).Get());
  if(!Item||Item->GetWorld()!=GetWorld()){It.RemoveCurrent();continue;}
  if(!Item->HasActorBegunPlay()||Item->IsPickedUp()||Item->GetPickupItemClass().Get()!=SphereKind.Get())continue;
  // BP_WAT2 already carries the metallic pickup on its native interaction
  // root. Keep that component's scale, pivot, collision and outline together.
  // Dropped inventory uses its own component and the descriptor mesh.
  if(!Item->GetClass()->GetName().StartsWith(TEXT("BP_WAT2")))continue;
  auto* Model=Cast<UStaticMeshComponent>(Item->GetRootComponent());
  if(!Model||!Model->IsRegistered()||Model->GetStaticMesh()!=LegacySphere.Get())continue;
  if(Model->GetMaterial(0)!=LegacySphere->GetMaterial(0))
   Model->SetMaterial(0,LegacySphere->GetMaterial(0));
  Model->SetRenderInMainPass(true);
  Model->SetRenderInDepthPass(true);
  Model->SetVisibility(true,false);
  Model->SetHiddenInGame(false,false);
  TInlineComponentArray<UStaticMeshComponent*> Pieces(Item);
  for(auto* C:Pieces){
   if(C==Model||!C->GetStaticMesh()||!C->GetStaticMesh()->GetName().StartsWith(TEXT("SM_Mercer_Ring")))continue;
   C->SetRenderInMainPass(false);C->SetRenderInDepthPass(false);
   C->SetHiddenInGame(true,false);C->SetCastShadow(false);
  }
 }
}

void UHighwaterWorld::BeginSiteMotion(int NextTier)
{
 // Read the next tier while the old one is releasing its locks.
 TArray<FSoftObjectPath> Paths;
 TSet<FName> Assets;
 for(const auto& R:HWInduction::Rows)if(R.Level==NextTier||HWInduction::Parked(R,NextTier)){
  bool bMeshQueued=false;
  Assets.Add(FName(R.Name),&bMeshQueued);
  if(!bMeshQueued)Paths.Emplace(FString::Printf(TEXT("/Highwater/Works/%s.%s"),R.Name,R.Name));
 }
 SiteStream=UAssetManager::GetStreamableManager().RequestAsyncLoad(MoveTemp(Paths));
 SiteNext=NextTier;
 SiteFoldSeconds=NextTier<SiteRift?RiftSeconds(SiteRift)*.63:4.;
 SiteDeploy=GetWorld()->GetTimeSeconds()+SiteFoldSeconds+4.;
 SiteRested=false;
 AnimateSite();
}

void UHighwaterWorld::AnimateSite()
{
 // Only run at render cadence during a deployment or a data exchange.
 FTimerManagerTimerParameters Rate;
 Rate.bLoop=true;Rate.bMaxOncePerFrame=true;
 GetWorld()->GetTimerManager().SetTimer(RigTimer,FTimerDelegate::CreateWeakLambda(this,[this](){
  auto* World=GetWorld();if(!World)return;
  const double Now=World->GetTimeSeconds();
  if(!Platform.IsValid()||Now>FMath::Max(SiteDeploy+42.2,SitePulse+7.4)){
   World->GetTimerManager().ClearTimer(RigTimer);return;
  }
  if(Now>=SiteDeploy&&SiteNext!=SiteRift&&Now<SiteDeploy+.25)return;
  if(SiteLastUpdate!=Now)MoveSite(Now);
 }),.005f,Rate);
}

void AHWOutpostFoundation::BeginPlay()
{
 // Recovery decks in existing campaigns were spawned without a build recipe.
 SetBuiltWithRecipe(UHWPlaceOutpost::StaticClass());
 Super::BeginPlay();
 LandingMesh->SetVisibility(false,false);
 LandingMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 if(auto* Site=GetWorld()->GetSubsystem<UHighwaterWorld>())Site->Landing=this;
 HWOutpostWildlife::Refresh(GetWorld(),DeckFrame.Get());
 // Native HUB starts take priority over the initial landing zone. Leave
 // explicit personal respawn points and blocked-start selection to the game.
 // Recreate these transient children on load and retire them with the deck.
 if(HasAuthority()){
  for(double Y:{-360.,-120.,120.,360.}){
   auto* Berth=NewObject<UChildActorComponent>(this,NAME_None,RF_Transient);
   Berth->SetupAttachment(DeckFrame);
   Berth->SetRelativeLocationAndRotation(FVector(1810.,Y,132.),FRotator::ZeroRotator);
   Berth->SetChildActorClass(AFGPlayerStartTradingPost::StaticClass());
   Berth->RegisterComponent();
   if(!Berth->GetChildActor())UE_LOG(LogHighwater,Warning,TEXT("Outpost could not create HUB respawn point"));
  }
 }
 // The pad meshes are decorative, and the deck below them uses simplified
 // collision. Recreate a flat Build Gun target on every load, including old saves.
 for(const auto& R:HWInduction::Rows){
  if(R.Level)break;
  if(R.Rig!=HWInduction::ERiftRig::Bay)continue;
  auto* Pad=NewObject<UBoxComponent>(this,NAME_None,RF_Transient);
  Pad->SetupAttachment(DeckFrame);
  Pad->SetRelativeLocation(FVector(R.X,R.Y,R.Z+4.));
  Pad->SetBoxExtent(FVector(135.,135.,3.));
  Pad->SetCollisionProfileName(TEXT("BlockAll"));
  Pad->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
  Pad->SetCollisionResponseToChannel(ECC_Pawn,ECR_Ignore);
  Pad->SetCollisionResponseToChannel(ECC_Camera,ECR_Ignore);
  Pad->SetGenerateOverlapEvents(false);
  Pad->SetCanEverAffectNavigation(false);
  Pad->RegisterComponent();
 }
}
void AHWOutpostFoundation::ReleaseRiftDisplay()
{
 if(auto* World=GetWorld()){
  if(auto* Site=World->GetSubsystem<UHighwaterWorld>();Site&&Site->Lance&&Site->Lance->Foundation.Get(true)==this){
   Site->Lance->ReleaseDisplay();
   Site->Lance.Reset();
  }
 }
}
void AHWOutpostFoundation::EndPlay(const EEndPlayReason::Type Reason)
{
 ReleaseRiftDisplay();
 Super::EndPlay(Reason);
}
void AHWOutpostFoundation::ApplyCustomizationData_Native(const FFactoryCustomizationData& Data)
{
 Super::ApplyCustomizationData_Native(Data);
 if(GetWorld())if(auto* Site=GetWorld()->GetSubsystem<UHighwaterWorld>();Site&&Site->Platform.Get()==this)
  Site->PaintSite(Data);
}
void UHighwaterWorld::PaintSite(const FFactoryCustomizationData& Swatch)
{
 if(Lance && Lance->Display.IsValid() && Lance->Paint && Platform.IsValid())HWPaintEnamel(Lance->Paint,Swatch);
 if(GetWorld()->GetNetMode()==NM_DedicatedServer)return;
 for(auto* M:{SitePaint.Get(),WellFinish.Get(),NeckFinish.Get(),TowerFinish.Get()}){
  HWPaintEnamel(M,Swatch);
 }
}
void UHighwaterWorld::BuildSite(int32 S,FVector At)
{
 if(Book.IsValid()&&Book->bOutpostPacked)return;
 using namespace HWInduction;
 const int Goal=FMath::Max(Tier(S),(bRiftInstalled&&!VisualOrder)?1:0);
 if(S>0&&Platform.IsValid()&&SiteRift==Goal){SiteRested=false;return;}
 const bool KeepDeck=Platform.IsValid()&&S&&SitePaint.IsValid();
 if(!KeepDeck&&Lance&&Lance->Skin){Lance->ReleaseDisplay();Lance.Reset();}
 SiteFrom=KeepDeck?SiteRift:0;
 // Carry installed assemblies across upgrades without resetting their world
 // transforms, materials or sphere attachments even for one render frame.
 auto Identity=[](const FRow& Row){
  return FString::Printf(TEXT("%s/%d/%d"),Row.Name,int(Row.Rig),Row.Index);
 };
 TMap<FString,TArray<UStaticMeshComponent*>> Reuse;
 if(KeepDeck){
  for(int32 I=0;I<SiteParts.Num();++I)if(auto* C=SiteParts[I].Get())
   Reuse.FindOrAdd(Identity(Rows[SiteRows[I]])).Add(C);
  if(SiteRay.IsValid())SiteRay->DestroyComponent();
  if(SiteBurst.IsValid())SiteBurst->DestroyComponent();
 }else if(Platform.IsValid())Platform->Destroy();
 SiteParts.Reset();SiteRows.Reset();SiteRested=false;
 SiteRay.Reset();SiteBurst.Reset();
 if(!S){WellFinish=nullptr;NeckFinish=nullptr;TowerFinish=nullptr;return;}
 SiteRift=Goal;SiteLastUpdate=-100.;
 auto* Finish=LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_OutpostPaint.M_OutpostPaint"));
 if(!Finish){UE_LOG(LogHighwater,Error,TEXT("Outpost material unavailable"));return;}
 FActorSpawnParameters Opt;Opt.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
 const FRotator Heading=Book.IsValid()?Book->SiteRotation():FRotator::ZeroRotator;
 auto* Owner=KeepDeck?Platform.Get():Landing.Get();
 // Migrate sites made before a colourable foundation was saved with the site.
 if(!Owner&&GetWorld()->GetNetMode()!=NM_Client)
  Owner=GetWorld()->SpawnActor<AHWOutpostFoundation>(At-FVector(0,0,HWOutpostFootprint::DeckRise),Heading,Opt);
 if(!Owner)return;
 Platform=Owner;
 auto* Base=Owner->DeckFrame.Get();
 if(!KeepDeck){

  SitePaint=UMaterialInstanceDynamic::Create(Finish,Owner);
  if(GetWorld()->GetNetMode()!=NM_DedicatedServer){
   if(!Lance)Lance=MakeShared<FLanceRuntime>();
   if(!Lance->Load(Base,LegacySphere.Get())){Lance.Reset();UE_LOG(LogHighwater,Warning,TEXT("Lance unavailable, using legacy Rift"));}
  }
  if(auto* StrokeMat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_OutpostTravel.M_OutpostTravel"))){
   WellFinish=UMaterialInstanceDynamic::Create(StrokeMat,Owner);
   NeckFinish=UMaterialInstanceDynamic::Create(StrokeMat,Owner);
   TowerFinish=UMaterialInstanceDynamic::Create(StrokeMat,Owner);
   WellFinish->SetScalarParameterValue(TEXT("WellZ"),float(At.Z+11.));
  }else UE_LOG(LogHighwater,Error,TEXT("Missing Outpost stroke material"));
 }
 // All stages reuse these four MIDs, including live swatch previews.
 if(!KeepDeck)PaintSite(Owner->GetCustomizationData_Native());
 auto* Paint=SitePaint.Get();
 int Installed=0;
 // Sample once per base, before the sockets become visible. A single
 // ground hit serves both the rigid pad and the telescoping leg.
 // Many linked parts share a single mesh. Resolve each asset once per
 // handoff, without repeating package loads for the thousands of leaves.
 TMap<FName,UStaticMesh*> Meshes;
 TMap<int,double> HeelZ;
 for(int Lane=0;Lane<4;Lane++)PreviousGround[Lane]=AnchorGround[Lane];
 FCollisionQueryParams FootTrace(SCENE_QUERY_STAT(OutpostFeet),false,Owner);
 if(auto* PC=GetWorld()->GetFirstPlayerController())FootTrace.AddIgnoredActor(PC->GetPawn());
 for(int I=0;I<int(UE_ARRAY_COUNT(Rows));++I){
  const FRow& R=Rows[I];
  if(R.Level!=SiteRift&&!Parked(R,SiteRift))continue;
  const bool Leg=R.Rig==ERiftRig::Jack||R.Rig==ERiftRig::Shoe;
  if(Lance&&!Leg&&R.Rig!=ERiftRig::Deck&&R.Rig!=ERiftRig::Console&&R.Rig!=ERiftRig::Bay&&R.Rig!=ERiftRig::Toe&&R.Rig!=ERiftRig::Pile&&R.Rig!=ERiftRig::Saddle&&R.Rig!=ERiftRig::Seal)continue;
  if(KeepDeck&&(Leg||R.Rig==ERiftRig::Deck||R.Rig==ERiftRig::Well))continue;
  auto*& Mesh=Meshes.FindOrAdd(FName(R.Name));
  if(!Mesh)Mesh=LoadObject<UStaticMesh>(nullptr,*FString::Printf(TEXT("/Highwater/Works/%s.%s"),R.Name,R.Name));
  if(!Mesh){UE_LOG(LogHighwater,Error,TEXT("Missing Outpost part %s"),R.Name);continue;}
  const auto Type=R.Rig;
  const bool Solid=IsSolidRig(Type);
  FTransform Pose=R.Pose();
  if(Type==ERiftRig::TowerPad){
   const FVector A=Base->GetComponentTransform().TransformPosition(FRotator(0.,-48.,0.).RotateVector(FVector(R.X,R.Y,0)));
   FHitResult Hit;
   if(GetWorld()->LineTraceSingleByChannel(Hit,A+FVector(0,0,320),A-FVector(0,0,50000),ECC_Visibility,FootTrace))
    MastGround=Hit.ImpactPoint.Z-A.Z-15.;
   else if(!KeepDeck)MastGround=-70.;
  }
  // The four permanent castings are seated once. Never move a foundation
  // because an upgrade fires or a player later builds across the trace.
  if(Type==ERiftRig::Toe&&!KeepDeck){
   const FVector A=Base->GetComponentTransform().TransformPosition(FVector(R.X,R.Y,0));
   FHitResult H;
   const double Z=GetWorld()->LineTraceSingleByChannel(H,A+FVector(0,0,190),A-FVector(0,0,50000),ECC_Visibility,FootTrace)?
    H.ImpactPoint.Z-A.Z-12.:-67.;
   AnchorGround[R.Index]=FMath::Min(Z,120.);
  }
  if(Leg){
   if(!HeelZ.Contains(R.Index)){
    const FVector Anchor=Base->GetComponentTransform().TransformPosition(FVector(R.X,R.Y,0.));
    FHitResult Hit;
    const bool HitFloor=GetWorld()->LineTraceSingleByChannel(Hit,Anchor+FVector(0,0,12),Anchor-FVector(0,0,50000),ECC_Visibility,FootTrace);
    HeelZ.Add(R.Index,HitFloor?Hit.ImpactPoint.Z-Anchor.Z-6.:-61.);
   }
   const double Z=HeelZ[R.Index];
   if(Type==ERiftRig::Shoe)Pose.SetLocation(FVector(R.X,R.Y,Z));
   else Pose.SetScale3D(FVector(1,1,FMath::Max(.015,(-58.-Z)/100.)));
  }
  auto* Pool=KeepDeck?Reuse.Find(Identity(R)):nullptr;
  const bool Kept=Pool&&!Pool->IsEmpty();
  const bool Articulated=!Leg&&Type!=ERiftRig::Deck&&Type!=ERiftRig::Well;
  auto* Part=Kept?Pool->Pop(EAllowShrinking::No):Add(Owner,Base,Mesh,Pose,Solid,Articulated);
  // Deck lines and shoe stripes use the gold tile as paint. The cartridge
  // contacts and crane hardware use the same tile as bare metal.
  if(Type==ERiftRig::Deck||Type==ERiftRig::Shoe)Part->SetCustomPrimitiveDataFloat(20,1.f);
  if(Leg){Part->SetMaterial(0,Paint);continue;}
  if(!Kept)Part->SetMaterial(0,Paint);
  if(!SiteRift&&Type==ERiftRig::Console)Part->SetVisibility(false);
  if(Type==ERiftRig::Bay)Part->SetVisibility(R.Index<Bays(S));
  if(Lance&&Type==ERiftRig::Seal)Part->SetHiddenInGame(true);
  if(Type==ERiftRig::Deck||Type==ERiftRig::Well)continue;
  if(Type==ERiftRig::Mirror){
   auto* Sphere=LegacySphere.Get();
   if(Sphere){if(!Kept)Add(Owner,Part,Sphere,Centre(Sphere,FVector(50.6,0,0),78.),false,true);++Installed;}
  }
  SiteParts.Add(Part);SiteRows.Add(I);
 }
 for(auto& Remaining:Reuse)for(auto* C:Remaining.Value){
  for(int N=C->GetAttachChildren().Num()-1;N>=0;--N)C->GetChildComponent(N)->DestroyComponent();
  C->DestroyComponent();
 }
 SiteStream.Reset();
 if(!KeepDeck){
 auto* Light=NewObject<UPointLightComponent>(Owner);
 Light->SetupAttachment(Base);Light->SetCastShadows(false);Light->SetIntensity(0.f);
 Light->SetLightColor(FLinearColor(.23f,.78f,1.f));Light->SetAttenuationRadius(1400.f);
 Light->SetRelativeLocation(FVector(90,40,409));Light->RegisterComponent();SiteLight=Light;
 // The shared landing pad carries independent, low-cost interior work lights.
 for(double Sign:{-1.,1.}){
  auto* BenchLight=NewObject<UPointLightComponent>(Owner);
  BenchLight->SetupAttachment(Base);BenchLight->SetCastShadows(false);BenchLight->SetIntensity(5700.f);
  BenchLight->SetLightColor(FLinearColor(.78f,.91f,1.f));BenchLight->SetAttenuationRadius(790.f);
  BenchLight->SetRelativeLocation(FVector(2025,Sign*298,366));BenchLight->RegisterComponent();
 }
 }
 if(!Lance&&SiteRift==8){
  auto Effect=[&](const TCHAR* Name,FLinearColor Tint)->UStaticMeshComponent* {
   auto* Shape=LoadObject<UStaticMesh>(nullptr,Name);
   auto* Mat=LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_Port5Lamp.M_Port5Lamp"));
   if(!Mat||!Shape)return nullptr;
   auto* C=Add(Owner,Base,Shape,FTransform::Identity);
   C->SetVisibility(false);C->SetCastShadow(false);
   if(auto* M=C->CreateDynamicMaterialInstance(0,Mat))M->SetVectorParameterValue(TEXT("Signal"),Tint);
   return C;
  };
  SiteRay=Effect(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"),FLinearColor(5,24,46));
  SiteBurst=Effect(TEXT("/Engine/BasicShapes/Sphere.Sphere"),FLinearColor(19,7,1));
 }
 UE_LOG(LogHighwater,Display,TEXT("Outpost tier %d order %d, %d moving parts, %d captured spheres"),SiteRift,S,SiteParts.Num(),Installed);
}

#include "RiftWeld.inl"

void UHighwaterWorld::MoveSite(double Now)
{
 using namespace HWInduction;
 if(!Platform.IsValid())return;
 const double DeployTime=RiftSeconds(SiteRift);
 const double DeployAge=Now-SiteDeploy,H=Now-SitePulse;
 const double D=DeployAge<0.?FMath::Max(-2.65,DeployAge*(2.65/SiteFoldSeconds)):DeployAge;
 const bool Before=D<0.;
 const bool Folding=Before&&SiteNext<SiteRift;
 const bool Opening=Before&&!Folding;
 const bool Settling=!Before&&SiteFrom>SiteRift;
 const bool Forming=D<DeployTime;
 const double Unlock=Ease(D,-2.65,-1.20);
 const int Adjacent=Before?SiteNext:SiteFrom;
 const int Shared=FMath::Min(Adjacent,SiteRift);
 const int Widest=FMath::Max(Adjacent,SiteRift);
 const bool Writing=H<7.2&&H<D;
 const bool Firing=SiteRift==8&&D<DeployTime+6.&&D>=DeployTime;
 const bool Cycling=Forming||Writing||Firing;
 if(SiteRested&&!Cycling)return;
 if(SiteLastUpdate==Now&&!SiteLens.IsValid())return;
 const auto* PC=GetWorld()->GetFirstPlayerController();
 const APawn* Pawn=PC?PC->GetPawn().Get():nullptr;
 if(Cycling&&Pawn&&!SiteLens.IsValid()&&FVector::DistSquared(Pawn->GetActorLocation(),Platform->GetActorLocation())>40000.*40000.&&Now-SiteLastUpdate<.18)return;
 SiteLastUpdate=Now;
 // U follows the very same mechanical path in reverse for a downgrade.
 // An upgrade only unlocks the hatch during pre-roll. No installed part falls.
 const double U=Opening||Settling?1.:Folding?1.-Ease(D,-2.65,0.):FMath::Clamp(D/DeployTime,0.,1.);
 const double Release=Opening?Ease(D,-2.65,-.24):Settling?1.-Ease(D,.04,4.):0.;

 if(Lance&&Lance->Skin){
  const int Step=Opening?SiteNext:SiteRift;
  const float Start=FLanceRuntime::PilotEnd(Step-1),End=FLanceRuntime::PilotEnd(Step);
  const float Position=Step==0?0.f:Opening?Start+4.f*float(Release):
   Folding?FMath::Lerp(Start,End,float(U)):FMath::Lerp(Start+4.f,End,float(U));
  Lance->Apply(Position);
 }
 const double A=D-DeployTime;
 const double Charge=Opening?.48*Unlock*(1.-Ease(D,-1.3,-.02)):Writing?Ease(H,.25,4.45)*(1.-Ease(H,4.49,5.25)):Forming?Ease(U,.53,.89)*(1.-Ease(U,.89,1.)):Firing?Ease(A,0.,1.65)*(1.-Ease(A,3.,4.4)):0.;
 const double Snap=Writing?Ease(H,4.14,4.43)*(1.-Ease(H,4.43,4.81)):0.;
 const double Break=Firing?Ease(A,2.72,3.04)*(1.-Ease(A,3.04,4.5)):0.;
 if(auto* M=SitePaint.Get())M->SetScalarParameterValue(TEXT("Charge"),float(Charge+Snap+Break*3.));
 // A single carriage path drives both trunnion beds and all four arms.
 // Interpolate along each machined rake, preserving already installed courses.
 static constexpr double Height[]={0.,640.,1700.,2820.,5400.,8500.};
 static constexpr double Reach[]={2038.,2038.,2168.,2525.,2937.,3128.};
 const int Top=FMath::Max(0,SiteRift-3),Fixed=FMath::Max(0,Shared-3);
 const double Travel=Ease(U,Fixed?.243:.052,.598);
 const double Park=Fixed?Height[Fixed]:49.;
 const double Bed=!Top?Park:Top==Fixed?Height[Top]:FMath::Lerp(Park,Height[Top],Travel);
 auto Progress=[&](int N){return FMath::Clamp((Bed-Height[N])/(Height[N+1]-Height[N]),0.,1.);};
 // Consecutive piers have different rakes. Conceal the travelling section
 // below the last bearing plate or its tail cuts through the older wall.
 const bool RaisingPier=TowerFinish&&Fixed>0&&Top>Fixed&&Bed<Height[Top];
 if(RaisingPier){
  const double Sill=Height[Fixed]-.75-118.*Ease(U,.552,.598);
  TowerFinish->SetScalarParameterValue(TEXT("WellZ"),float(Platform->DeckFrame->GetComponentLocation().Z+Sill));
 }
 double RadiusNow=Reach[Fixed];
 for(int N=Fixed;N<Top;++N)RadiusNow+=(Reach[N+1]-Reach[N])*Progress(N);
 if(Forming&&WellFinish){
  WellFinish->SetScalarParameterValue(TEXT("WellZ"),float(Platform->DeckFrame->GetComponentLocation().Z-44.));
  WellFinish->SetScalarParameterValue(TEXT("Charge"),float(Charge));
 }
 // Only the incoming magazine is shaded below its own feed throat.
 // Previous courses keep the ordinary opaque finish throughout.
 static constexpr double Seats[]={3400.,6500.,9600.,12750.,15900.,19100.,22300.,25600.};
 const int Courses=SiteRift==8?7:SiteRift==7?4:SiteRift==6?2:0;
 const int Locked=Shared==8?7:Shared==7?4:Shared==6?2:0;
 const int NewCount=FMath::Max(1,Courses-Locked);
 const double CourseTime=SiteRift==7?.505:.82;
 const double Advance=(U-.06)*NewCount/CourseTime;
 const int Feed=Locked+FMath::Max(0,FMath::FloorToInt(Advance));
 if(NeckFinish&&Feed<Courses){
  const double FeedT=Advance-(Feed-Locked);
  // The next folded load starts behind the closed collar. Release its
  // finish as the carrier climbs, so vent slits never show a new stack.
  const double Lip=Seats[Feed]+155.*(1.-Ease(FeedT,0.,.106))-140.*Ease(FeedT,.53,.72);
  NeckFinish->SetScalarParameterValue(TEXT("WellZ"),float(Platform->DeckFrame->GetComponentLocation().Z+Lip));
  NeckFinish->SetScalarParameterValue(TEXT("Charge"),float(Charge));
 }
 double CourseZ[8]={3400.},Extension[7]={};
 for(int N=0;N<Courses;++N){
  const double T=(U-.06)*NewCount/CourseTime-(N-Locked);
  Extension[N]=N<Locked?1.:Ease(T,0.,.53);
  CourseZ[N+1]=CourseZ[N]+(Seats[N+1]-Seats[N])*Extension[N];
 }
 const double Neck=Seats[Courses];
 // Levels I-V are additive. Only the very first receiver ever crosses
 // the floor. Every subsequent stroke starts at a locked flange.
 const double FirstRise=Shared>=1?1.:Ease(U,.085,.695);
 const double DrumDrop=611.*(1.-FirstRise);
 static constexpr double ShoulderZ[]={0.,500.,700.,1000.,1600.,3400.};
 auto ExtensionAt=[&](int N){return Shared>=N?1.:Ease(U,.03,.675);};
 auto UnlockCage=[&](int N){
  return (N==2?46.:N==3?29.:N==4?62.:0.)*(SiteRift==N && Adjacent==N+1 ? Release :
    SiteRift==N+1 && Shared==N ? 1.-Ease(ExtensionAt(N+1),.58,.94) : 0.);
 };
 double HeaderZ=500.-DrumDrop;
 for(int N=2;N<=FMath::Min(5,SiteRift);++N)HeaderZ+=(ShoulderZ[N]-ShoulderZ[N-1])*ExtensionAt(N);
 if(Courses)HeaderZ=CourseZ[Courses];
 const double Tooling=SiteRift<5?0.:Shared>=5?1.:Ease(U,.585,.80);
 const double UnlockPort=SiteRift==7&&Shared<7?Ease(U,.439,.521)*(1.-Ease(U,.913,.984)):0.;
 const double LidZ=HeaderZ+301.*Tooling;

 if(auto* Lamp=SiteLight.Get()){
  Lamp->SetRelativeLocation(Writing&&H>4.58?FVector(2000,-351,223):FVector(80,38,SiteRift>=5?3150.:190.+SiteRift*217.));
  Lamp->SetIntensity(float(Charge*48000.+Snap*260000.+Break*510000.));
  Lamp->SetLightColor(Break>0.?FLinearColor(1.f,.37f,.065f):FLinearColor(.22f,.86f,1.f));
 }
 // One-shot visual discharge. Loading a completed save must never replay it.
 if(auto* Ray=SiteRay.Get()){
  const double B=Ease(A,1.58,1.93)*(1.-Ease(A,2.76,3.2));
  Ray->SetVisibility(Firing&&B>.001);
  if(Firing&&B>.001){
   Ray->SetRelativeLocation(FVector(0,0,50500));
   Ray->SetRelativeScale3D(FVector(4.1*B,4.1*B,492));
  }
 }
 if(auto* Flash=SiteBurst.Get()){
  Flash->SetVisibility(Firing&&Break>.001);
  if(Firing&&Break>.001){
   Flash->SetRelativeLocation(FVector(0,0,27200));
   Flash->SetRelativeScale3D(FVector(135*Break,135*Break,88*Break));
  }
 }
 // Traverse the closed seams in mesh-local centimetres. The pose below
 // includes the carrier, hinge and slide travel, including the final cam.
 FVector Welds[24];
 int32 WeldCount=0;
 const bool Welding=Forming&&!Before&&!Settling&&SiteRift>Shared;
 for(int32 I=0;I<SiteParts.Num();++I){
  auto* Part=SiteParts[I].Get();if(!Part)continue;
  const FRow& Row=Rows[SiteRows[I]];
  auto Pose=Row.Pose();
  FVector P=Pose.GetLocation();FQuat Q=Pose.GetRotation();
  const double J=Row.Index;
  auto Spin=[&](double Degrees){Q=FQuat(FVector::UpVector,FMath::DegreesToRadians(Degrees))*Q;};
  auto Local=[&](double Radius){P+=Q.GetForwardVector()*Radius;};
  auto Tilt=[&](double Radians){Q=Q*FQuat(FVector::RightVector,Radians);};
  auto Pivot=[&](double R,double Radians){Local(R);Tilt(Radians);Local(-R);};
  const auto Kind=Row.Rig;
  auto* Surface=SitePaint.Get();
  if(WellFinish&&(Core(Kind)||Kind==ERiftRig::Rail||Kind==ERiftRig::Jacket||
    Kind==ERiftRig::Strut||Kind==ERiftRig::TopPlate||Kind==ERiftRig::Footing||Kind==ERiftRig::Gantry||Kind==ERiftRig::Bridge||Kind==ERiftRig::Console||Kind==ERiftRig::MastFoot||
    Kind==ERiftRig::Derrick||Kind==ERiftRig::Lift))
   Surface=WellFinish.Get();
  if(RaisingPier&&Kind==ERiftRig::Footing&&Row.Index/2==Fixed)Surface=TowerFinish.Get();

  if(NeckFinish&&Feed<Courses&&(Kind==ERiftRig::Hanger||Kind==ERiftRig::Barrel||
     Kind==ERiftRig::Plenum||Kind==ERiftRig::Bore||Kind==ERiftRig::Shroud||
     Kind==ERiftRig::Flange||Kind==ERiftRig::Rotor)){
   const int Section=Kind==ERiftRig::Hanger?0:Kind==ERiftRig::Shroud?(Row.Index%300)/32:
    Kind==ERiftRig::Flange?(Row.Index/6)%8:Row.Index%8;
   if(Section==Feed)Surface=NeckFinish.Get();
  }
  if(Part->GetMaterial(0)!=Surface)Part->SetMaterial(0,Surface);
  const bool Solid=IsSolidRig(Row.Rig);
  const bool Foundation=Kind==ERiftRig::Seal||Kind==ERiftRig::Toe||Kind==ERiftRig::Pile||Kind==ERiftRig::Saddle;
  const bool Moving=(Forming&&!Foundation&&!(Kind==ERiftRig::Stay&&(SiteRift!=6||Shared>=6)))||(Kind==ERiftRig::Console&&!SiteRift);
  if(Solid&&Part->GetCollisionEnabled()!=(Moving?ECollisionEnabled::NoCollision:ECollisionEnabled::QueryAndPhysics))
   Part->SetCollisionProfileName(Moving?TEXT("NoCollision"):TEXT("BlockAll"));
  switch(Row.Rig){
   case ERiftRig::Console:{
    const double Up=Shared?1.:Ease(U,.122,.535);
    P.Z-=304.*(1.-Up);
    Part->SetVisibility(SiteRift>0&&Up>.001);break;
   }
   case ERiftRig::Seal:{
    // Three interleaved floor leaves under each shutter. Stagger both
    // unlocking and closing, then return to a sealed court at every stop.
    const int Ring=Row.Index/16;
    const double Delay=.004*(Row.Index%8)+.008*Ring;
    const double Open=Shared>=1?0.:Opening||Settling?Release:1.-Ease(U,.704+Delay,.924+Delay);
    Local((467.-149.*Ring)*Open+43.*(1.-Open)*(SiteRift>0&&Ring==0?1.:0.));
    break;
   }
   case ERiftRig::Toe:
    P.Z+=AnchorGround[Row.Index];break;
   case ERiftRig::Pile:
    Pose.SetScale3D(FVector(1.,1.,(P.Z-AnchorGround[Row.Index]-25.)/100.));break;
   case ERiftRig::Saddle:break;
   case ERiftRig::Stay:{
    // All four feet are fixed at 39 m. Only the barrels slew, then nine
    // nested tubes extend, widest first. The pins stay locked in VII/VIII.
    constexpr double Run=3900.-1420., Rise=6118.8-485.;
    const int Sleeve=Row.Index%10;
    const double T=SiteRift<6?0.:Shared>=6?1.:U;
    const double Pitch=-FMath::Atan2(Run,Rise);
    Tilt(FMath::Lerp(-1.3962634016,Pitch,Ease(T,.123,.389)));
    const double Stroke=(FMath::Sqrt(Run*Run+Rise*Rise)-950.)/9.;
    double TravelCm=0.;
    const double Dist=9.*FMath::Clamp((T-.39)/.556,0.,1.);
    for(int N=0;N<Sleeve;N++)TravelCm+=FMath::Lerp(8.,Stroke,Ease(Dist,N,N+1.));
    P+=Q.GetUpVector()*TravelCm;
    break;
   }
   case ERiftRig::Bay:Part->SetVisibility(Row.Index<Bays(SiteStage));break;
   case ERiftRig::MastFoot:
   case ERiftRig::Derrick:{
    // The handling crane is permanent. The jib slews on its turntable.
    if(Kind==ERiftRig::Derrick)Spin(12.*Charge+31.*(SiteRift?1.:Release));
    break;
   }
   case ERiftRig::Slat:
   case ERiftRig::Apron:{
    // Outer panels unlock first. Inner petals slide underneath them and
    // the second bank remains open farther on each larger installation.
    const int Bank=Row.Index/16;
    const double Offset=.009*(Row.Index%8)+(Bank?0.:.098);
    auto Aperture=[](int L){return L>0?8.:0.;};
    const double Open=Aperture(SiteRift);
    const double Peak=Aperture(Widest)+54.;
    const double Lift=Shared>=1?0.:Opening||Settling?Release:1.-Ease(U,.696+Offset*.5,.904+Offset*.43);
    const double Linked=FMath::Lerp(Open,Peak,Lift);
    Local(Linked);
    P.Z-=Lift*(Bank?7.:15.);
    // Four paired service bays. The inner shoes and their attached
    // travellers sink clear, then slide into the pockets under the deck.
    if(Widest>=6&&Row.Index%4!=1&&Row.Index%4!=2){
     const double Draw=Shared>=6?1.:Opening||Settling?Release:1.;
     P.Z-=(Bank?226.:160.)*Ease(Draw,0.,.54);
     Local((Bank?251.:608.)*Ease(Draw,.511,1.));
    }
    break;
   }
   case ERiftRig::PitDoor:{
    // Withdraw the keys, then draw the way covers into a stack behind
    // the casting before either arm rises. Reverse on the return trip.
    const double Open=SiteRift>=4?1.:Adjacent>=4?Release:0.;
    if(Row.Index>=40)break;
    if(Row.Index>=16){
     const int Blade=(Row.Index-16)%12;
     Local(-134.5*(12-Blade)*(1.-Ease(Open,.23,.991)));
     break;
    }
    const double Delay=.027*(Row.Index%4);
    P+=Q.GetRightVector()*((Row.Index%8<4?-54.:54.)*Ease(Open,Delay,.21+Delay));
    break;
   }
   case ERiftRig::Footing:{
    // Rigid sliding boxes share the cap's actual displacement and rake.
    const int N=Row.Index/2;
    const double Back=1.-Progress(N);
    P.Z-=Back*(Height[N+1]-Height[N]);
    Local(-(Reach[N+1]-Reach[N])*Back);
    Part->SetVisibility(Back<1.||N==0);
    break;
   }
   case ERiftRig::Crown:
    Local(RadiusNow-Reach[FMath::Max(1,Top)]);P.Z+=Bed-Height[FMath::Max(1,Top)];break;
   #include "RiftBrace.inl"
   case ERiftRig::Cover:{
    const double F=SiteRift>0?1.:Release;
    Local(F*409.);break;
   }
   case ERiftRig::Dog:{
    const double F=Shared>=1?0.:Opening||Settling?Release:1.-Ease(U,.72+.019*J,.856+.018*J);
    const double Shift=.009*((Row.Index*2)%8)+.098;
    const double Track=Shared>=1?0.:Opening||Settling?Release:1.-Ease(U,.696+Shift*.5,.904+Shift*.43);
    Local(FMath::Lerp(SiteRift?8.:0.,(Widest?8.:0.)+54.,Track));
    Tilt(-.41*F);P.Z-=15.*Track;break;
   }
   case ERiftRig::Clasp:
   case ERiftRig::Petal:{
    const double F=Shared>=1?0.:1.-Ease(U,.695+.004*J,.89+.004*J);
    const double Radius=186.;
    P.Z-=DrumDrop;
    if(Row.Rig==ERiftRig::Petal)Pivot(.932*Radius,.36*F+.025*Charge);
    else Tilt(-.138*F);
    break;
   }
   case ERiftRig::Feed:
   case ERiftRig::Heel:
    P.Z-=DrumDrop;break;
   case ERiftRig::Cassette:
    if(Writing)Local(87.*Ease(H,5.1,5.79)-5.*Ease(H,5.79,6.05)+33.*Ease(H,6.43,7.1));
    P.Z+=Writing?16.*Ease(H,5.88,6.45):0.;
    Part->SetVisibility(Writing&&H>5.06&&H<7.);
    break;
   case ERiftRig::Breech:
    P.Z-=DrumDrop;break;
   case ERiftRig::Shield:{
    P.Z-=DrumDrop;
    if(Row.Index>=8){
     const int Lane=(Row.Index-8)/3, Blade=(Row.Index-8)%3;
     const double A0=.41+.015*(Lane%4)+.048*(2-Blade);
     const double Lock=Shared?1.:Ease(U,A0,A0+.314);
     P.Z-=70.4*Blade*(1.-Lock);
    }
    break;
   }
   case ERiftRig::Rail:
   case ERiftRig::Jacket:
    P.Z-=DrumDrop;break;
   case ERiftRig::Strut:
    {
     const double TravelZ=Shared>=6?1.:Ease(U,.048,.467);
     P.Z-=3510.*(1.-TravelZ);
     if(Row.Index>=8){
      const int Id=(Row.Index-8)%12;
      const int Slide=Id%2;
      const double Side=(Id%4)<2?-1.:1.;
      const double Delay=.046*(2-Id/4);
      const double First=Shared>=6?1.:Ease(U,.394+Delay,.567+Delay);
      const double Second=Shared>=6?1.:Ease(U,.521+Delay,.72+Delay);
      const double Sweep=.205*(1.-First)+.264*Slide*(1.-Second);
      Q=Q*FQuat(FVector::UpVector,-Side*Sweep);
     }
     Part->SetVisibility(TravelZ>0.);
    }
    break;
   case ERiftRig::Hanger:{
    // Follow the first header, unfold at the retaining collar, then
    // withdraw both pins until the eye arrives. Nothing on this bearing
    // moves again when the upper field sections are commissioned.
    const double T=Shared>=6?1.5:(U-.06)*NewCount/CourseTime;
    const double Delay=Row.Index%4<2?.022:0.;
    const double Radius=FMath::Lerp(310.,1235.,Ease(T,.534+Delay,.807+Delay));
    P.Z=CourseZ[1]-381.2-1260.*(1.-Extension[0]);
    if(Row.Index>=4&&Row.Index<8)Local(Radius-1235.);
    else{
     const double Turn=1.55*(1.-Ease(T,.85,1.125));
     Local(Radius-1420.);Tilt(Turn);Local(185.);
     if(Row.Index>=8){
      const double Open=Shared>=6?0.:Ease(U,.54,.655)*(1.-Ease(U,.95,.997));
      P+=Q.GetRightVector()*((Row.Index<12?-59.:59.)*Open);
     }
    }
    break;
   }
   case ERiftRig::Hatch:
   case ERiftRig::Mirror:{
    const int N=Row.Index%10+1;
    const int Carrier=FMath::Min(N,5);
    const double Deploy=Shared>=Carrier?1.:Ease(U,.245,.621);
    if(N==1)P.Z-=DrumDrop;
    else{
     // Raise the complete cassette out of its parent, then open both
     // doors before the reflector can travel past their hinge line.
     const double Entry=ShoulderZ[Carrier-1]-142.;
     const double R=P.Size2D();
     const double Parking=Carrier==2?68.:Carrier==3?91.:Carrier==4?126.:174.;
     const double Stroke=Shared>=Carrier?1.:Ease(U,.355,.664);
     P.Z=FMath::Lerp(Entry,P.Z,Deploy);
     Local((Parking-R)*(1.-Stroke)+UnlockCage(Carrier));
     const bool Present=Deploy>0.&&N<=SiteRift&&(Shared>=N||U>.018);
     if(Kind==ERiftRig::Hatch){
      Part->SetVisibility(Deploy>0.);
      if(Row.Index>=10){
       const double Side=Row.Index>=20?1.:-1.;
       const double Swing=!Present?0.:Shared>=N?1.:Ease(U,.638,.802);
       P+=Q.RotateVector(FVector(24.4,98.4*Side,0.));
       Q=Q*FQuat(FVector::UpVector,Side*1.692*Swing);
      }
      break;
     }
     // The socket is already sealed at the handoff. Its carrier remains
     // behind the two closed leaves until the flanking armour clears.
     // The 78 cm ball rests 2.2 cm behind the shutter ribs at park.
     // Keep the entire cartridge behind the leaves until both are open.
     const double Engage=Shared>=N?1.:Ease(U,.808,.971);
     Local(-81.*(1.-Engage));
     if(Part->IsVisible()!=Present)Part->SetVisibility(Present,true);
    }
    Q=Q*FQuat(FVector::ForwardVector,FMath::DegreesToRadians(Charge*38.));
    break;
   }
   case ERiftRig::Leaf:
   case ERiftRig::Iris:
   case ERiftRig::TopPlate:{
    // The same optical stop follows the head all the way from I to VIII.
    // It parks sideways on a rail while the four jaw packs are unloaded.
    P.Z+=LidZ-500.;
    P.X+=511.*UnlockPort;
    if(Kind!=ERiftRig::TopPlate)Spin(-51.*Charge);
    if(Kind==ERiftRig::Leaf)Local(12.*Charge);
    break;
   }
   #include "RiftReceiver.inl"
   #include "RiftBarrel.inl"
   case ERiftRig::TowerJack:
   case ERiftRig::TowerPad:
   case ERiftRig::Gantry:
   case ERiftRig::Lift:{
    // Feed the mast through its fixed shoe. The cage tracks the highest
    // completed cross-brace, remaining on the same vertical rails.
    const double Lead=Shared>=6?1.:Ease(U,.004,.074);
    const double Floor=FMath::Max(0.,MastGround+71.);
    const double TopZ=(CourseZ[Courses]-400.)*Lead;
    if(Kind==ERiftRig::TowerPad){
     P.Z=MastGround;
    }else if(Kind==ERiftRig::TowerJack){
     P.Z+=Floor;
     Pose.SetScale3D(FVector(1.,1.,(Floor+45.-MastGround-58.)/100.));
    }else if(Kind==ERiftRig::Gantry){
     if(Row.Index)P.Z+=TopZ-(Neck-400.);
     else P.Z=Floor-370.*(1.-Lead);
    }else{
     P.Z+=Floor+Charge*996.*Lead-1275.*(1.-Ease(Lead,.366,1.));
    }
    Part->SetVisibility(Kind==ERiftRig::TowerJack||Kind==ERiftRig::TowerPad||Lead>0.);
    break;
   }
   #include "RiftHead.inl"
   default:break;
  }
  // Route the mast between the two wings, clear of the rear workshop yard.
  if(Kind==ERiftRig::Gantry||Kind==ERiftRig::Lift||Kind==ERiftRig::Bridge||Kind==ERiftRig::TowerJack||Kind==ERiftRig::TowerPad){
   const FQuat Slew(FVector::UpVector,FMath::DegreesToRadians(-48.));
   P=Slew.RotateVector(P);Q=Slew*Q;
  }
  Pose.SetLocation(P);Pose.SetRotation(Q.GetNormalized());
  if(!Part->GetRelativeTransform().Equals(Pose,.00001))
   Part->SetRelativeTransform(Pose,false,nullptr,ETeleportType::TeleportPhysics);
  if(Part->bHiddenInGame)Part->SetHiddenInGame(false,true);
  if(Welding&&WeldCount<24&&Part->IsVisible()){
   const int Id=Row.Index;
   auto Weld=[&](double X,double Y,double Z){
    const FVector Tip=P+Q.RotateVector(FVector(X,Y,Z));
    if(Tip.Z>35.)Welds[WeldCount++]=Tip;
   };
   if(SiteRift==1&&Kind==ERiftRig::Shield&&Id>=8){
    const int Blade=(Id-8)%3,Lane=(Id-8)/3;
    // Each louvre locks at the end of its 0.314 slide. Sweep its upper
    // return along the actual arc, reversing direction on the next row.
    const double SeamT=(U-.724-.015*(Lane%4)-.048*(2-Blade))/.075;
    if(SeamT>=0.&&SeamT<1.){
     const double Angle=(SeamT-.5)*(Lane%2?.282:.48)*(Blade%2?-.93:.93);
     const double R=191.8+Blade*8.1;
     Weld(R*FMath::Cos(Angle),R*FMath::Sin(Angle),68.3);
    }
   }else if(Kind==ERiftRig::Scute&&Id%10==SiteRift){
    // Follow the outside edge of the inset face after the retaining cam
    // seats. Alternate hands to avoid an entire ring flashing in unison.
    const int Track=(Id%10000)/10-120,Lane=Track%8,PlateRow=Track/8;
    const int RowsOfPlate=SiteRift==5?10:SiteRift==4?6:SiteRift==3?4:3;
    const double Delay=.142*PlateRow/(RowsOfPlate-1)+.013*(Lane%4);
    const double SeamT=(U-.791-Delay)/FMath::Min(.035,.208-Delay);
    if(SeamT>=0.&&SeamT<1.&&(Id>=10000)==((PlateRow+Lane)%2!=0)){
     const double HeightCm=(ShoulderZ[SiteRift]-ShoulderZ[SiteRift-1]-50.)/RowsOfPlate-6.9;
     const double Width=(SiteRift==2?54.3:SiteRift==3?71.:SiteRift==4?94.8:126.)-2.3*PlateRow;
     Weld(3.015,(Id>=10000?1.:-1.)*(.387*Width*.94-.335),(SeamT-.5)*(HeightCm-7.));
    }
   }else if(Kind==ERiftRig::Shroud&&Id>=1500){
    // Run along the hinge-side edge of each unfolded return, once its
    // long pin has stopped turning. Each tile hands off to the next.
    const int Section=(Id%300)/32,Tile=Id%4,Bank=((Id%300)/4)%8;
    const double Clock=Advance-(Section-Locked);
    const double SeamT=(Clock-.914-.046*Tile-.0066*((2*Bank+1)%4))/.107;
    if(Section>=Locked&&SeamT>=0.&&SeamT<1.&&(Id>=1800)==((Tile+Bank)%2!=0)){
     const double Length=(Seats[Section+1]-Seats[Section]-800.)*.25;
     Weld(-1.15,Id>=1800?6.:-6.,55.+SeamT*(Length-110.));
    }
   }
  }
 }
 UpdateWelds(Now,Welds,WeldCount,SiteRift>=6?3.8:SiteRift>=4?1.6:1.);
 SiteRested=!Cycling;
}

const TCHAR* HWOutpostDeck()
{
 for(const auto& R:HWInduction::Rows)if(R.Rig==HWInduction::ERiftRig::Deck)return R.Name;
 return TEXT("");
}
// Resolve against the permanent ground-floor layout, including during upgrades.
// The hologram and authority both derive the seat from the deck, not a cached hit.
static const HWInduction::FRow* HWWorkshopSeat(const FVector& Local,double HalfSize,double Height)
{
 for(const auto& R:HWInduction::Rows){
  if(R.Level)break;
  if(R.Rig!=HWInduction::ERiftRig::Bay)continue;
  const FVector D=Local-FVector(R.X,R.Y,R.Z+7.);
  if(FMath::Abs(D.X)<=HalfSize&&FMath::Abs(D.Y)<=HalfSize&&FMath::Abs(D.Z)<=Height)return &R;
 }
 return nullptr;
}
static const HWInduction::FRow* HWWorkshopHit(const FHitResult& Hit,FTransform& Deck)
{
 auto* Foundation=Cast<AHWOutpostFoundation>(Hit.GetActor());
 if(!Foundation&&Hit.GetComponent())Foundation=Cast<AHWOutpostFoundation>(Hit.GetComponent()->GetOwner());
 if(!Foundation||!Foundation->DeckFrame||Foundation->IsActorBeingDestroyed())return nullptr;
 Deck=Foundation->DeckFrame->GetComponentTransform();
 return HWWorkshopSeat(Deck.InverseTransformPosition(Hit.ImpactPoint),135.,18.);
}
bool AHWWorksPreview::WorkshopSeat(int32& Seat) const
{
 Seat=INDEX_NONE;
 const FVector Here=GetActorLocation();
 for(TActorIterator<AHWOutpostFoundation> It(GetWorld());It;++It){
  if(!It->DeckFrame||It->GetIsDismantled()||It->IsActorBeingDestroyed())continue;
  const auto Local=It->DeckFrame->GetComponentTransform().InverseTransformPosition(Here);
  const auto* Row=HWWorkshopSeat(Local,99.,22.);
  if(!Row)continue;
  if(HWWorkshopSeat(Local,1.,1.)!=Row)return false;
  Seat=Row->Index;
  break;
 }
 // Free-standing workshops are allowed too. During the dismantle animation
 // the old actor can still exist after its seat has been released.
 for(TActorIterator<AHWFieldStand> It(GetWorld());It;++It){
  if(!It->IsActorBeingDestroyed()&&!It->GetIsDismantled()&&!It->GetIsPendingDismantleRemoval()
      &&Here.Equals(It->GetActorLocation(),5.))return false;
 }
 return true;
}
bool HWSnapWorkshop(AActor* Ghost,const FHitResult& Hit)
{
 FTransform Deck;
 const auto* R=HWWorkshopHit(Hit,Deck);
 if(!R)return false;
 // Workshop fronts face local -Y. The central aisle is -X from row one, +X from row two.
 Ghost->SetActorLocationAndRotation(Deck.TransformPosition(FVector(R->X,R->Y,R->Z+7.)),
  Deck.TransformRotation(FRotator(0.,R->Index<6?-90.:90.,0.).Quaternion()));
 return true;
}
bool AHWWorksPreview::IsValidHitResult(const FHitResult& Hit) const
{
 if(mBuildClass&&mBuildClass->IsChildOf(AHWCompactDrill::StaticClass())&&Cast<AFGResourceNode>(Hit.GetActor()))return true;
 FTransform Deck;
 if(mBuildClass&&mBuildClass->IsChildOf(AHWFieldStand::StaticClass())&&HWWorkshopHit(Hit,Deck))return true;
 return Super::IsValidHitResult(Hit);
}
void AHWWorksPreview::SetHologramLocationAndRotation(const FHitResult& Hit)
{
 // Factory holograms also use this path when native attachment snapping is off.
 if(mBuildClass&&mBuildClass->IsChildOf(AHWGridDrill::StaticClass())&&TrySnapToActor(Hit))return;
 if(mBuildClass&&mBuildClass->IsChildOf(AHWFieldStand::StaticClass())&&HWSnapWorkshop(this,Hit))return;
 Super::SetHologramLocationAndRotation(Hit);
}
void AHWOutpostPreview::GetIgnoredClearanceActors(TSet<AActor*>& IgnoredActors) const
{
 Super::GetIgnoredClearanceActors(IgnoredActors);
 if(!GetWorld())return;
 // Replacing the platform under workshops left on their original pads is safe.
 const auto* Base=GetDefault<AHWOutpostFoundation>();
 const auto Deck=Base->DeckFrame->GetRelativeTransform()*GetActorTransform();
 for(TActorIterator<AHWFieldStand> It(GetWorld());It;++It){
  const FVector At=Deck.InverseTransformPosition(It->GetActorLocation());
  if(HWWorkshopSeat(At,1.,1.))IgnoredActors.Add(*It);
 }
}
void AHWWorksPreview::GetIgnoredClearanceActors(TSet<AActor*>& IgnoredActors) const
{
 Super::GetIgnoredClearanceActors(IgnoredActors);
 if(mBuildClass&&mBuildClass->IsChildOf(AHWGridDrill::StaticClass())){
  extern AFGResourceNode* HWPoweredNode(UWorld*,FVector,AFGResourceNode*);
  if(auto* Node=HWPoweredNode(GetWorld(),GetActorLocation(),nullptr))
   if(Node->GetPlacementLocation(Node->GetActorLocation()).Equals(GetActorLocation(),2.))IgnoredActors.Add(Node);
  return;
 }
 if(!mBuildClass||!mBuildClass->IsChildOf(AHWFieldStand::StaticClass())||!GetWorld())return;
 // The Outpost reserves the entire workshop wing, including the air over the pads.
 // Exempt only its own volume at a docked origin. Occupants still block duplicates.
 for(TActorIterator<AHWOutpostFoundation> It(GetWorld());It;++It){
  if(!It->DeckFrame)continue;
  const FVector Local=It->DeckFrame->GetComponentTransform().InverseTransformPosition(GetActorLocation());
  if(HWWorkshopSeat(Local,1.,1.)){IgnoredActors.Add(*It);break;}
 }
}

#include "FGClearanceData.h"
#include "Hologram/FGGenericBuildableHologram.h"

AHWPortableRift::AHWPortableRift()
{
 using namespace HWInduction;
 mHologramClass=AFGGenericBuildableHologram::StaticClass();
 mDisplayName=NSLOCTEXT("Overtime","PortableRift","Portable Rift");
 mDescription=NSLOCTEXT("Overtime","PortableHelp","Placement prototype. Transport is offline.");
 FFGClearanceData Volume;
 Volume.ClearanceBox=FBox(FVector(-200,-200,1),FVector(200,200,340));
 mClearanceData.Add(Volume);
 auto* Case=CreateDefaultSubobject<UBoxComponent>(TEXT("ReceiverCabinet"));
 Case->SetupAttachment(GetRootComponent());
 Case->SetBoxExtent(FVector(149,149,155));
 Case->SetRelativeLocation(FVector(0,0,155));
 Case->SetCollisionProfileName(TEXT("BlockAll"));
 ConstructorHelpers::FObjectFinder<UMaterialInterface> Paint(TEXT("/Highwater/Works/M_Rift10.M_Rift10"));
 // Use the actual closed receiver tooling, with a compact service plinth.
 int Id=0;
 for(const auto& Row:Rows){
  using K=ERiftRig;
  if(Row.Level!=1)continue;
  if(Row.Rig!=K::Breech&&Row.Rig!=K::Shield&&Row.Rig!=K::Iris&&Row.Rig!=K::Leaf&&Row.Rig!=K::TopPlate&&!(Row.Rig==K::Bay&&Row.Index==0))continue;
  auto* Part=CreateDefaultSubobject<UStaticMeshComponent>(FName(*FString::Printf(TEXT("Receiver_%d"),Id++)));
  Part->SetupAttachment(GetRootComponent());
  ConstructorHelpers::FObjectFinder<UStaticMesh> Mesh(*FString::Printf(TEXT("/Highwater/Works/%s.%s"),Row.Name,Row.Name));
  Part->SetStaticMesh(Mesh.Object);
  Part->SetMaterial(0,Paint.Object);
  FTransform Local=Row.Pose();
  Local.SetTranslation(Local.GetTranslation()*.58+FVector(0,0,4));
  Local.SetScale3D(Local.GetScale3D()*.58);
  if(Row.Rig==K::Bay)Local=FTransform(FQuat::Identity,FVector::ZeroVector,FVector(.78));
  Part->SetRelativeTransform(Local);
  Part->SetCollisionProfileName(TEXT("NoCollision"));
 }
}
