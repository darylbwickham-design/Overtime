// Injected only in the isolated, disposable HighwaterLab build.
// The pawn is repositioned between independent cases. During a case the only
// driver is camera yaw/pitch and normal movement input, once per simulation tick.
#include "Engine/World.h"
#include "Misc/App.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "FGCharacterPlayer.h"
#include "FGCharacterMovementComponent.h"
#include "FGBuildableSubsystem.h"
#include "Buildables/FGBuildable.h"
#include "FGRecipe.h"
#include "TimerManager.h"
#include "FGLadderComponent.h"
#include "Components/CapsuleComponent.h"
#include "Equipment/FGBuildGun.h"
#include "Hologram/FGHologram.h"
#include "GameFramework/PlayerController.h"

struct FHWTraverseRun6
{
 struct FRoute {UClass* Kind; int32 Tier,X,Y,Base,Top,Left,Front,Right,Back,SnapX,SnapY,SnapZ;};
 struct FTrial
 {
  FRoute Route;
  TWeakObjectPtr<AFGBuildable> Plant;
  bool Bridge;
 };
 TArray<FTrial> Trials;
 TWeakObjectPtr<AFGCharacterPlayer> Pioneer;
 TWeakObjectPtr<UFGLadderComponent> Ladder;
 bool Waiting=false,Verified=false,Second=false,Released=false;
 int32 ExtraGrabs=0;
 double SpawnTime=0.;
 int32 Index=0,Count=0,Ports=0,Grabs=0,Climbs=0,Exits=0,Snaps=0,Built=0,Crossed=0;
 bool Active=false,Started=false,Grabbed=false,Touch=false,Reached=false,Crest=false,Lost=false;
 double Since=0,StartY=0,High=0,HighOnLadder=0,BestY=0;
 int32 Frames=0,OnRungs=0,Stable=0;
 FTransform Frame=FTransform::Identity;
 FVector Forward=FVector::ForwardVector;
 FString StartFloor;
 float Half=0,Radius=0;

 // Lightweight vanilla buildings exchange their actor for an instanced mesh.
 // Detect new, walkable collision at three points on the span, not a UObject.
 int32 BridgeSupport(UWorld* W,AFGCharacterPlayer* P,const FRoute& R) const
 {
  const FCollisionQueryParams Params(SCENE_QUERY_STAT(HWTraverseBridge),false,P);
  int32 Mask=0;
  for(int32 K=0;K<3;++K)
  {
   const FVector At=Frame.TransformPosition(FVector(R.SnapX,R.SnapY-325+K*125,R.SnapZ));
   FHitResult Hit;
   if(W->LineTraceSingleByChannel(Hit,At+FVector(0,0,24),At-FVector(0,0,24),ECC_Pawn,Params)
    &&FMath::Abs(Hit.ImpactPoint.Z-At.Z)<10.&&Hit.ImpactNormal.Z>.75)Mask|=1<<K;
  }
  return Mask;
 }

 // The pose and class come from a real, snapped vanilla hologram. Use the
 // buildable subsystem to materialise it without touching a player's inventory.
 bool MakeBridge(UWorld* W,AFGCharacterPlayer* P,AFGBuildable* A,const FRoute& R)
 {
  auto* Gun=P->GetBuildGun();
  auto* System=AFGBuildableSubsystem::Get(W);
  const FVector Port=Frame.TransformPosition(FVector(R.SnapX,R.SnapY,R.SnapZ));
  const FVector Edge=Port-FVector(0,0,9);
  FHitResult Hit;
  FCollisionQueryParams Params(SCENE_QUERY_STAT(HWTraverseSnap),false,P);
  const bool Found=W->LineTraceSingleByChannel(Hit,Edge-Forward*100.,Edge+Forward*65.,ECC_Visibility,Params)&&Hit.GetActor()==A;
  auto* Recipe=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Walkways/Recipe_Walkway_Straight.Recipe_Walkway_Straight_C"));
  auto* H=Found&&Recipe&&System&&IsValid(Gun)&&Gun->GetWorld()==W?
   AFGHologram::SpawnHologramFromRecipe(Recipe,Gun,Edge-Forward*350.,P):nullptr;
  const bool Snap=IsValid(H)&&H->TrySnapToActor(Hit);
  const FTransform Pose=IsValid(H)?H->GetActorTransform():FTransform::Identity;
  UClass* Kind=IsValid(H)?H->GetBuildClass().Get():nullptr;
  const bool Aligned=Snap&&Pose.GetLocation().Equals(Port-Forward*200.,2.);
  if(IsValid(H))H->Destroy();
  const int32 Before=BridgeSupport(W,P,R);
  if(Aligned&&!Before&&Kind&&Kind->IsChildOf(AFGBuildable::StaticClass()))
  {
   ++Snaps;
   auto* Segment=System->BeginSpawnBuildable(Kind,Pose);
   if(IsValid(Segment))
   {
    Segment->SetBuiltWithRecipe(Recipe);
    Segment->FinishSpawning(Pose);
    Waiting=true;
    SpawnTime=W->GetTimeSeconds();
   }
  }
  UE_LOG(LogHighwater,Display,TEXT("QA traverse placement model=%s hit=%d snap=%d aligned=%d class=%s spawned=%d before=%d offset=%s rotation=%s"),
   *R.Kind->GetName(),int32(Found),int32(Snap),int32(Aligned),*GetNameSafe(Kind),int32(Waiting),Before,
   *(Pose.GetLocation()-Port).ToString(),*Pose.Rotator().ToString());
  return Waiting;
 }

 void Stage(UWorld* W,AFGCharacterPlayer* P,UFGCharacterMovementComponent* Move,const FTrial& T)
 {
  const FRoute& R=T.Route;
  auto* A=T.Plant.Get();
  if(!A){UE_LOG(LogHighwater,Display,TEXT("QA traverse missing model=%s tier=%d bridge=%d"),*R.Kind->GetName(),R.Tier,int32(T.Bridge));++Index;return;}
  Frame=A->GetActorTransform();
  Forward=Frame.GetUnitAxis(EAxis::Y);
  Half=P->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
  Radius=P->GetCapsuleComponent()->GetScaledCapsuleRadius();
  Ladder.Reset();
  if(T.Bridge)
  {
   if(!Waiting){if(!MakeBridge(W,P,A,R))++Index;return;}
   const int32 After=BridgeSupport(W,P,R);
   if(After!=7&&W->GetTimeSeconds()-SpawnTime<1.2)return;
   Waiting=false;
   Verified=After==7;
   UE_LOG(LogHighwater,Display,TEXT("QA traverse support model=%s after=%d built=%d"),*R.Kind->GetName(),After,int32(Verified));
   if(!Verified){++Index;return;}
   ++Built;
  }
  else
  {
   TInlineComponentArray<UFGLadderComponent*> Parts(A);
   for(auto* L:Parts)
    if(L->IsRegistered()&&L->GetComponentLocation().Equals(Frame.TransformPosition(FVector(R.X,R.Y-42,(R.Base+R.Top+10)*.5)),2.)){Ladder=L;break;}
   if(!Ladder.IsValid()){UE_LOG(LogHighwater,Display,TEXT("QA traverse missing ladder model=%s tier=%d"),*R.Kind->GetName(),R.Tier);++Index;return;}
  }
  // Start outside the trigger. The upper approach has 186 cm of deck and
  // a guard rail on its outer edge, so start 74 cm in from the lower socket.
  const FVector Local=T.Bridge?FVector(R.SnapX,R.SnapY-325,R.SnapZ):
   FVector(R.X,R.Tier?R.SnapY+74:R.Y-260,R.Base);
  // Assert three walkable samples on the ground-level foundation apron.
  // A different trial cannot pass this test by supplying a nearby floor.
  if(!T.Bridge&&!R.Tier){
   const FCollisionQueryParams Filter(SCENE_QUERY_STAT(HWTraverseFloor),false,P);
   for(int32 J=0;J<3;++J){
    const FVector Probe=Frame.TransformPosition(Local+FVector(0,J*101.,0));
    FHitResult GroundHit;
    if(!W->LineTraceSingleByChannel(GroundHit,Probe+FVector(0,0,20),Probe-FVector(0,0,20),ECC_Pawn,Filter)
     ||FMath::Abs(GroundHit.ImpactPoint.Z-Probe.Z)>3.||GroundHit.ImpactNormal.Z<.95||GroundHit.GetActor()==A){
     UE_LOG(LogHighwater,Error,TEXT("QA traverse missing foundation model=%s sample=%d"),*R.Kind->GetName(),J);
     ++Index;return;
    }
   }
  }
  if(Move->IsClimbingOnLadder())Move->StopClimbLadder(); // clean up a preceding timeout only
  P->ConsumeMovementInputVector();
  Move->StopMovementImmediately();
  Move->SetMovementMode(MOVE_Falling);
  P->GetController()->SetControlRotation(Forward.Rotation());
  P->SetActorLocationAndRotation(Frame.TransformPosition(Local+FVector(0,0,Half+4.)),Forward.Rotation(),false,nullptr,ETeleportType::TeleportPhysics);
  Since=W->GetTimeSeconds();
  StartY=BestY=Local.Y;
  High=HighOnLadder=Local.Z;
  Started=Grabbed=Touch=Reached=Crest=Lost=Second=Released=false;
  Frames=OnRungs=Stable=0;
  StartFloor=TEXT("none");
  Active=true;
 }

 void Travel(UWorld* W,AFGCharacterPlayer* P,UFGCharacterMovementComponent* Move,const FTrial& T)
 {
  const FRoute& R=T.Route;
  auto* A=T.Plant.Get();
  const FVector Feet=Frame.InverseTransformPosition(P->GetActorLocation()-FVector(0,0,Half));
  const bool Ground=Move->IsMovingOnGround()&&Move->CurrentFloor.IsWalkableFloor();
  const double Elapsed=W->GetTimeSeconds()-Since;
  const double Base=T.Bridge?R.SnapZ:R.Base;
  const bool OnTarget=!T.Bridge&&Ladder.IsValid()&&Move->IsClimbingOnLadder()&&Move->GetOnLadder()==Ladder.Get();
  const bool AtHeight=FMath::Abs(Feet.Z-R.Top)<10.;
  auto* Surface=Move->CurrentFloor.HitResult.GetActor();
  ++Frames;
  if(!Started&&Ground&&FMath::Abs(Feet.Z-Base)<10.&&FMath::Abs(Feet.Y-StartY)<6.)
  {
   // Vanilla floors can be instanced. Confirm the actual standing position
   // lies on the built segment, 325 cm outside the machine at full deck height.
   Started=T.Bridge?(Verified&&FMath::Abs(Feet.X-R.SnapX)<5.&&Feet.Y<R.SnapY-300):
    (!R.Tier||Surface==A);
   StartFloor=GetNameSafe(Surface);
  }
  if(Started)
  {
   High=FMath::Max(High,Feet.Z);
   BestY=FMath::Max(BestY,Feet.Y);
   if(T.Bridge)
   {
    if(!AtHeight||!Ground||FMath::Abs(Feet.X-R.SnapX)>55.)Lost=true;
   }
   else
   {
    Touch|=Ladder.IsValid()&&Ladder->IsOverlappingActor(P);
    if(OnTarget)
    {
     ++OnRungs;
     Grabbed=true;
     HighOnLadder=FMath::Max(HighOnLadder,Feet.Z);
    }
    // Require an observed ascent in the expected native ladder mode, not
    // just a jump, ledge assist, or a correct final elevation.
    Reached|=Grabbed&&OnRungs>=2&&HighOnLadder>=R.Base+.70*(R.Top-R.Base)&&High>=R.Top-12.;
    Crest|=Reached&&!OnTarget;
    if(Move->IsClimbingOnLadder()&&!OnTarget&&!Second)
    {
     Second=true;++ExtraGrabs;
     UE_LOG(LogHighwater,Display,TEXT("QA traverse second model=%s grabbed=%s feet=%s"),*R.Kind->GetName(),*GetNameSafe(Move->GetOnLadder()),*Feet.ToString());
    }
   }
  }
  // The centre of the Pioneer must be on the walking lane, a capsule's
  // radius from the working side of the rail. Count only stable stops on
  // the machine itself, never a single frame while passing through it.
  const double SideMargin=Radius-3.;
  const bool Inside=Feet.Y>=R.Front+SideMargin&&Feet.Y<=R.Back-SideMargin
   &&Feet.X>R.Left+SideMargin&&Feet.X<R.Right-SideMargin;
  const bool Landed=Started&&Ground&&Surface==A&&AtHeight&&Inside;
  if(Started&&Feet.Y>R.Back-8.)Lost=true;
  const bool Finish=T.Bridge?(Verified&&Feet.Y-StartY>=370.):(Grabbed&&Reached&&Crest&&!Second);
  const double Speed=FVector::DotProduct(Move->Velocity,Forward);
  if(Landed&&Finish&&!Lost&&Move->Velocity.Size2D()<25.&&!Move->IsClimbingOnLadder())++Stable;
  else Stable=0;
  const bool Pass=Stable>=6;
  // The uppermost climb to the gantry is 12.1 m. Use the actual climb
  // speed and interval rather than one fixed deadline for every ladder.
  const double Limit=4.+(R.Top-R.Base)/FMath::Max(110.,double(Move->mClimbSpeed)*.5);
  const bool Timeout=Elapsed>(!Started?2.:T.Bridge?4.5:!Grabbed?3.:Limit);
  const bool Fell=Feet.Z<Base-45.||(!T.Bridge&&High-Feet.Z>160.);
  if(Pass||Timeout||Fell||!A||(!T.Bridge&&!Ladder.IsValid())||Lost||Second)
  {
   if(T.Bridge)
   {
    Crossed+=Pass;
    UE_LOG(LogHighwater,Display,TEXT("QA traverse crossing model=%s started=%d floor=%s landed=%d end=%s distance=%.1f lost=%d crossed=%d feet=%s frames=%d t=%.2f"),
     *R.Kind->GetName(),int32(Started),*StartFloor,int32(Landed),*GetNameSafe(Surface),BestY-StartY,int32(Lost),int32(Pass),*Feet.ToString(),Frames,Elapsed);
   }
   else
   {
    Grabs+=Grabbed;Climbs+=Reached;Exits+=Pass;
    UE_LOG(LogHighwater,Display,TEXT("QA traverse ladder model=%s tier=%d start=%d floor=%s overlap=%d grab=%d climb=%d landing=%d top=%d peak=%.1f ladderZ=%.1f feet=%s end=%s frames=%d nativeFrames=%d t=%.2f released=%d second=%d"),
     *R.Kind->GetName(),R.Tier,int32(Started),*StartFloor,int32(Touch),int32(Grabbed),int32(Reached),int32(Pass),R.Top,High,HighOnLadder,*Feet.ToString(),*GetNameSafe(Surface),Frames,OnRungs,Elapsed,int32(Released),int32(Second));
   }
   if(!Pass)
    UE_LOG(LogHighwater,Error,TEXT("QA traverse case failed model=%s tier=%d bridge=%d mode=%d custom=%d on=%s target=%s ground=%d velocity=%s wall=%s timeout=%d fell=%d lost=%d"),
     *R.Kind->GetName(),R.Tier,int32(T.Bridge),int32(Move->MovementMode),int32(Move->CustomMovementMode),*GetNameSafe(Move->GetOnLadder()),*GetNameSafe(Ladder.Get()),int32(Ground),*Move->Velocity.ToString(),
     Ladder.IsValid()?*Ladder->mWallDirection.ToString():TEXT("-"),int32(Timeout),int32(Fell),int32(Lost));
   Active=false;++Index;
   return;
  }
  if(!Started)return;
  FRotator Look=Forward.Rotation();
  const double Target=T.Bridge?-28.:Feet.Z<R.Top-30.?23.:-10.;
  Look.Pitch=FMath::FInterpConstantTo(double(FRotator::NormalizeAxis(P->GetControlRotation().Pitch)),Target,1./30.,120.);
  P->GetController()->SetControlRotation(Look);
  // Release as the leading foot passes the lip. A dismount has forward
  // momentum for several more frames of flight. Brief reverse input brakes
  // that motion over the lane, before a second ladder can be grabbed.
  if(T.Bridge||Crest){
   const double Depth=Feet.Y-R.Front;
   if(Depth>=(T.Bridge?53.:8.))Released=true;
   if(Released){
    if(!Ground&&Speed>70.)P->AddMovementInput(-Forward,1.f,true);
    if(Ground&&Speed<30.&&Depth<Radius+3.)P->AddMovementInput(Forward,.24f,true);
    if(Ground&&Speed>-30.&&Feet.Y>R.Back-Radius)P->AddMovementInput(-Forward,.24f,true);
    return;
   }
  }
  P->AddMovementInput(Forward,T.Bridge?.85f:1.f,true);
 }

 bool Step(UWorld* W)
 {
  auto* P=Pioneer.Get();
  auto* Move=P?P->GetFGMovementComponent():nullptr;
  if(!P||!Move||!P->GetController()||!P->IsLocallyControlled()||P->GetWorld()!=W||!P->HasAuthority())
  {
   UE_LOG(LogHighwater,Error,TEXT("QA traverse FAILED local Pioneer missing"));
   return false;
  }
  if(!Trials.IsValidIndex(Index))
  {
   if(Count==34&&Ports==27&&Grabs==Count&&Climbs==Count&&Exits==Count&&!ExtraGrabs&&Snaps==Ports&&Built==Ports&&Crossed==Ports){
    UE_LOG(LogHighwater,Display,TEXT("QA traverse complete ladders=%d climbs=%d landings=%d snapped=%d built=%d crossed=%d"),Grabs,Climbs,Exits,Snaps,Built,Crossed);
   }else{
    UE_LOG(LogHighwater,Error,TEXT("QA traverse FAILED ladders=%d/%d climbs=%d landings=%d snapped=%d/%d built=%d crossed=%d extra=%d"),Grabs,Count,Climbs,Exits,Snaps,Ports,Built,Crossed,ExtraGrabs);
   }
   return false;
  }
  if(Active)Travel(W,P,Move,Trials[Index]);else Stage(W,P,Move,Trials[Index]);
  return true;
 }
};

static void HWTraverseTick6(UWorld* W,TSharedPtr<FHWTraverseRun6> Run)
{
 if(!Run->Step(W)){FPlatformMisc::RequestExit(false);return;}
 W->GetTimerManager().SetTimerForNextTick(FTimerDelegate::CreateWeakLambda(W,[W,Run](){HWTraverseTick6(W,Run);}));
}

static void HWTraverse6(UWorld* W,const FVector& Origin)
{
 if(!IsValid(W)||W->GetNetMode()!=NM_Standalone||!FParse::Param(FCommandLine::Get(),TEXT("HighwaterTraverse"))||
    !FParse::Param(FCommandLine::Get(),TEXT("HighwaterLab"))||!FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay")))
 {
  UE_LOG(LogHighwater,Error,TEXT("QA traverse refused outside isolated lab"));
  return;
 }
 auto Fail=[](const FString& S){
  UE_LOG(LogHighwater,Error,TEXT("QA traverse FAILED setup %s"),*S);
  FPlatformMisc::RequestExit(false);
 };
 auto* PC=W->GetFirstPlayerController();
 auto* Player=PC?Cast<AFGCharacterPlayer>(PC->GetPawn()):nullptr;
 auto* System=AFGBuildableSubsystem::Get(W);
 auto* Tile=LoadClass<AFGBuildable>(nullptr,TEXT("/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x1_01.Build_Foundation_8x1_01_C"));
 auto* TilePlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Foundations/Recipe_Foundation_8x1_01.Recipe_Foundation_8x1_01_C"));
 if(!IsValid(Player)||!Player->IsLocallyControlled()||!Player->HasAuthority()||!IsValid(Player->GetBuildGun())||!System||!Tile||!TilePlan){
  Fail(TEXT("player or foundation unavailable"));return;
 }
 const FHWTraverseRun6::FRoute Routes[]={
/*CASES*/
 };
 struct FMachine {UClass* Kind;UClass* Plan;int32 Length,Width;};
 const FMachine Buildings[]={
  {AHWPlantFittingtable::StaticClass(),UHWPlaceFittingtable::StaticClass(),1600,1600},
  {AHWPlantShaker::StaticClass(),UHWPlaceShaker::StaticClass(),1600,1600},
  {AHWPlantAlloypot::StaticClass(),UHWPlaceAlloypot::StaticClass(),1600,1600},
  {AHWPlantKiln::StaticClass(),UHWPlaceKiln::StaticClass(),2400,1600},
  {AHWPlantGantry::StaticClass(),UHWPlaceGantry::StaticClass(),3200,2400},
  {AHWPlantMelttower::StaticClass(),UHWPlaceMelttower::StaticClass(),1600,1600},
  {AHWPlantCastingwheel::StaticClass(),UHWPlaceCastingwheel::StaticClass(),1600,1600},
  {AHWPlantStill::StaticClass(),UHWPlaceStill::StaticClass(),2400,1600},
  {AHWPlantMixer::StaticClass(),UHWPlaceMixer::StaticClass(),1600,1600},
  {AHWPlantCleanbench::StaticClass(),UHWPlaceCleanbench::StaticClass(),1600,1600},
  {AHWPlantWetassembly::StaticClass(),UHWPlaceWetassembly::StaticClass(),2400,1600},
  {AHWPlantWashdeck::StaticClass(),UHWPlaceWashdeck::StaticClass(),2400,2400},
  {AHWPlantCylindermill::StaticClass(),UHWPlaceCylindermill::StaticClass(),2400,1600},
  {AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),1600,1600},
  {AHWPlantSettler::StaticClass(),UHWPlaceSettler::StaticClass(),1600,1600},
  {AHWPlantPreheater::StaticClass(),UHWPlacePreheater::StaticClass(),2400,1600},
  {AHWPlantFractionator::StaticClass(),UHWPlaceFractionator::StaticClass(),2400,1600},
  {AHWPlantReactor::StaticClass(),UHWPlaceReactor::StaticClass(),1600,1600},
  {AHWPlantFiller::StaticClass(),UHWPlaceFiller::StaticClass(),1600,1600},
  {AHWPlantOilMill::StaticClass(),UHWPlaceOilMill::StaticClass(),2400,1600},
  {AHWPlantAccelerator::StaticClass(),UHWPlaceAccelerator::StaticClass(),3200,2400},
  {AHWPlantTransmuter::StaticClass(),UHWPlaceTransmuter::StaticClass(),2400,1600},
  {AHWPlantImprinter::StaticClass(),UHWPlaceImprinter::StaticClass(),2400,1600},
  {AHWPlantMineHead::StaticClass(),UHWPlaceMineHead::StaticClass(),2400,1600},
  {AHWPlantBoiler::StaticClass(),UHWPlaceBoiler::StaticClass(),2400,1600},
  {AHWPlantSteamTurbine::StaticClass(),UHWPlaceSteamTurbine::StaticClass(),2400,1600},
  {AHWPlantRopeway::StaticClass(),UHWPlaceRopeway::StaticClass(),1600,1600},
 };
 static_assert(UE_ARRAY_COUNT(Buildings)==27&&UE_ARRAY_COUNT(Routes)==34);
 auto Spawn=[System](UClass* Kind,UClass* Recipe,const FVector& Location){
  const FTransform Pose(FRotator::ZeroRotator,Location);
  auto* Actor=System->BeginSpawnBuildable(Kind,Pose);
  if(Actor){Actor->SetBuiltWithRecipe(Recipe);Actor->FinishSpawning(Pose);}
  return Actor;
 };
 // The test sits high above terrain. Each footprint has a flush, tiled
 // floor with an extra eight metres of approach beyond the service edge.
 // No power, production inputs, cheats or custom movement physics.
 TMap<UClass*,AFGBuildable*> Sites;
 int32 Tiles=0;
 for(const auto& Unit:Buildings)
 {
  if(Sites.Contains(Unit.Kind)){Fail(TEXT("duplicate machine"));return;}
  const int32 Index=Sites.Num();
  const FVector Center=Origin+FVector((Index%6-2.5)*5100.,(Index/6-2)*4700.,16000.);
  for(int32 X=0;X<Unit.Length;X+=800)for(int32 Y=-800;Y<Unit.Width;Y+=800)
  {
   const FVector At=Center+FVector(X+400.-Unit.Length*.5,Y+400.-Unit.Width*.5,-50.);
   if(!Spawn(Tile,TilePlan,At)){Fail(Unit.Kind->GetName()+TEXT(" foundation spawn"));return;}
   ++Tiles;
  }
  auto* A=Spawn(Unit.Kind,Unit.Plan,Center);
  if(!IsValid(A)||!A->GetActorLocation().Equals(Center,.25)){Fail(Unit.Kind->GetName()+TEXT(" machine spawn"));return;}
  Sites.Add(Unit.Kind,A);
 }
 auto Run=MakeShared<FHWTraverseRun6>();
 Run->Pioneer=Player;
 TSet<UClass*> Tested;
 for(const auto& Route:Routes)
 {
  auto* Target=Sites.FindRef(Route.Kind);
  if(!Target){Fail(Route.Kind->GetName()+TEXT(" route missing"));return;}
  TInlineComponentArray<UFGLadderComponent*> Ladders(Target);
  if(!Ladders.IsValidIndex(Route.Tier)||Route.Top<=Route.Base||Route.Back-Route.Front<110){
   Fail(Route.Kind->GetName()+TEXT(" ladder unavailable"));return;
  }
  if(!Route.Tier){
   if(Tested.Contains(Route.Kind)){Fail(Route.Kind->GetName()+TEXT(" repeated ground approach"));return;}
   Tested.Add(Route.Kind);
  }
  Run->Trials.Add(FHWTraverseRun6::FTrial{Route,Target,false});
  ++Run->Count;
 }
 if(Tested.Num()!=Sites.Num()){Fail(TEXT("machine missing ground route"));return;}
 for(const auto& Route:Routes)if(!Route.Tier){
  Run->Trials.Add(FHWTraverseRun6::FTrial{Route,Sites.FindRef(Route.Kind),true});
  ++Run->Ports;
 }
 UE_LOG(LogHighwater,Display,TEXT("QA traverse start machines=%d ladders=%d bridges=%d foundations=%d"),Sites.Num(),Run->Count,Run->Ports,Tiles);
 FTimerHandle Begin;
 W->GetTimerManager().SetTimer(Begin,FTimerDelegate::CreateWeakLambda(W,[W,Run](){
  // Match the lab's 30 Hz simulation so frame-dependent input and the
  // game's dismount impulse see the same cadence in hidden runs.
  FApp::SetFixedDeltaTime(1./30.);
  FApp::SetUseFixedTimeStep(true);
  HWTraverseTick6(W,Run);
 }),3.f,false);
}
