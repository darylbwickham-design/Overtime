// Injected only in the isolated, disposable HighwaterLab build.
// The pawn is repositioned between independent cases. During a case the only
// driver is camera yaw/pitch and normal movement input, once per simulation tick.
#include "FGCharacterMovementComponent.h"
#include "FGLadderComponent.h"
#include "Components/CapsuleComponent.h"
#include "Equipment/FGBuildGun.h"
#include "Hologram/FGHologram.h"
#include "GameFramework/PlayerController.h"

struct FHWVisitRun
{
 struct FRoute {UClass* Kind; int32 Tier,X,Y,Base,Top,Left,Front,Right,Back,SnapX,SnapY,SnapZ;};
 struct FTrial
 {
  FRoute Route;
  TWeakObjectPtr<AFGBuildableFactory> Plant;
  bool Bridge;
  bool Always=false;
  FString Clip() const {return FString::Printf(TEXT("%s-%d-%s"),Always?TEXT("Hold"):Bridge?TEXT("Span"):TEXT("Climb"),Route.Tier,*Route.Kind->GetName());}
 };
 TArray<FTrial> Trials;
 TWeakObjectPtr<AFGCharacterPlayer> Pioneer;
 TWeakObjectPtr<UFGLadderComponent> Ladder;
 bool Waiting=false,Verified=false,Second=false,Released=false;
 int32 ExtraGrabs=0;
 double SpawnTime=0.;
 TFunction<void()> Finished;
 int32 Index=0,Count=0,Ports=0,Grabs=0,Climbs=0,Exits=0,Snaps=0,Built=0,Crossed=0;
 bool Active=false,Started=false,Grabbed=false,Touch=false,Reached=false,Crest=false,Lost=false;
 double Since=0,StartY=0,High=0,HighOnLadder=0,BestY=0;
 int32 Frames=0,OnRungs=0,Tail=0;
 FTransform Frame=FTransform::Identity;
 FVector Forward=FVector::ForwardVector;
 FString StartFloor;
 float Half=0;

 // Lightweight vanilla buildings exchange their actor for an instanced mesh.
 // Detect new, walkable collision at three points on the span, not a UObject.
 int32 BridgeSupport(UWorld* W,AFGCharacterPlayer* P,const FRoute& R) const
 {
  const FCollisionQueryParams Params(SCENE_QUERY_STAT(HWVisitBridge),false,P);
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
 bool MakeBridge(UWorld* W,AFGCharacterPlayer* P,AFGBuildableFactory* A,const FRoute& R)
 {
  auto* Gun=P->GetBuildGun();
  auto* System=AFGBuildableSubsystem::Get(W);
  const FVector Port=Frame.TransformPosition(FVector(R.SnapX,R.SnapY,R.SnapZ));
  const FVector Edge=Port-FVector(0,0,9);
  FHitResult Hit;
  FCollisionQueryParams Params(SCENE_QUERY_STAT(HWVisitSnap),false,P);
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
  UE_LOG(LogHighwater,Display,TEXT("QA walk placement model=%s hit=%d snap=%d aligned=%d class=%s spawned=%d before=%d offset=%s rotation=%s"),
   *R.Kind->GetName(),int32(Found),int32(Snap),int32(Aligned),*GetNameSafe(Kind),int32(Waiting),Before,
   *(Pose.GetLocation()-Port).ToString(),*Pose.Rotator().ToString());
  return Waiting;
 }

 void Stage(UWorld* W,AFGCharacterPlayer* P,UFGCharacterMovementComponent* Move,const FTrial& T)
 {
  const FRoute& R=T.Route;
  auto* A=T.Plant.Get();
  if(!A){UE_LOG(LogHighwater,Display,TEXT("QA walk missing model=%s tier=%d bridge=%d"),*R.Kind->GetName(),R.Tier,int32(T.Bridge));++Index;return;}
  Frame=A->GetActorTransform();
  Forward=Frame.GetUnitAxis(EAxis::Y);
  Half=P->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
  Ladder.Reset();
  if(T.Bridge)
  {
   if(!Waiting){if(!MakeBridge(W,P,A,R))++Index;return;}
   const int32 After=BridgeSupport(W,P,R);
   if(After!=7&&W->GetTimeSeconds()-SpawnTime<1.2)return;
   Waiting=false;
   Verified=After==7;
   UE_LOG(LogHighwater,Display,TEXT("QA walk support model=%s after=%d built=%d"),*R.Kind->GetName(),After,int32(Verified));
   if(!Verified){++Index;return;}
   ++Built;
  }
  else
  {
   TInlineComponentArray<UFGLadderComponent*> Parts(A);
   for(auto* L:Parts)
    if(L->IsRegistered()&&L->GetComponentLocation().Equals(Frame.TransformPosition(FVector(R.X,R.Y-42,(R.Base+R.Top+10)*.5)),2.)){Ladder=L;break;}
   if(!Ladder.IsValid()){UE_LOG(LogHighwater,Display,TEXT("QA walk missing ladder model=%s tier=%d"),*R.Kind->GetName(),R.Tier);++Index;return;}
  }
  // Start outside the trigger. The upper approach has 186 cm of deck and
  // a guard rail on its outer edge, so start 74 cm in from the lower socket.
  const FVector Local=T.Bridge?FVector(R.SnapX,R.SnapY-325,R.SnapZ):
   FVector(R.X,R.Tier?R.SnapY+74:R.Y-260,R.Base);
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
  Frames=OnRungs=0;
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
    if(Crest&&!R.Tier&&Move->IsClimbingOnLadder()&&!OnTarget&&!Second)
    {
     Second=true;++ExtraGrabs;
     UE_LOG(LogHighwater,Display,TEXT("QA walk second model=%s grabbed=%s feet=%s"),*R.Kind->GetName(),*GetNameSafe(Move->GetOnLadder()),*Feet.ToString());
    }
   }
  }
  const bool Landed=Started&&Ground&&Surface==A&&AtHeight&&Feet.Y>=R.Front+40.&&Feet.Y<R.Back&&Feet.X>R.Left&&Feet.X<R.Right;
  const bool Pass=T.Bridge?(Landed&&!Lost&&Feet.Y-StartY>=370.):(Landed&&Crest);
  if(A&&Started)HWVisitPhoto(W,P,A,T.Clip());
  const bool Timeout=Elapsed>(!Started?1.5:T.Bridge?3.5:!Grabbed?3.:3.+(R.Top-R.Base)/FMath::Max(125.,double(Move->mClimbSpeed)*.55));
  const bool Fell=Feet.Z<Base-45.||(!T.Bridge&&High-Feet.Z>160.);
  if(Pass||Timeout||Fell||!A||(!T.Bridge&&!Ladder.IsValid())||(T.Bridge&&Lost))
  {
   if(T.Bridge)
   {
    Crossed+=Pass;
    UE_LOG(LogHighwater,Display,TEXT("QA walk crossing model=%s started=%d floor=%s landed=%d end=%s distance=%.1f lost=%d crossed=%d feet=%s frames=%d t=%.2f"),
     *R.Kind->GetName(),int32(Started),*StartFloor,int32(Landed),*GetNameSafe(Surface),BestY-StartY,int32(Lost),int32(Pass),*Feet.ToString(),Frames,Elapsed);
   }
   else
   {
    if(!T.Always){Grabs+=Grabbed;Climbs+=Reached;Exits+=Pass;}
    UE_LOG(LogHighwater,Display,TEXT("QA walk ladder model=%s tier=%d start=%d floor=%s overlap=%d grab=%d climb=%d dismount=%d top=%d peak=%.1f ladderZ=%.1f feet=%s end=%s frames=%d nativeFrames=%d t=%.2f released=%d second=%d hold=%d"),
     *R.Kind->GetName(),R.Tier,int32(Started),*StartFloor,int32(Touch),int32(Grabbed),int32(Reached),int32(Pass),R.Top,High,HighOnLadder,*Feet.ToString(),*GetNameSafe(Surface),Frames,OnRungs,Elapsed,int32(Released),int32(Second),int32(T.Always));
   }
   if(!Pass&&!T.Always)
    UE_LOG(LogHighwater,Display,TEXT("QA walk failure model=%s tier=%d bridge=%d mode=%d custom=%d on=%s target=%s ground=%d velocity=%s acceleration=%s input=%s wall=%s yaw=%.1f timeout=%d fell=%d"),
     *R.Kind->GetName(),R.Tier,int32(T.Bridge),int32(Move->MovementMode),int32(Move->CustomMovementMode),*GetNameSafe(Move->GetOnLadder()),*GetNameSafe(Ladder.Get()),int32(Ground),*Move->Velocity.ToString(),
     *Move->GetCurrentAcceleration().ToString(),*P->GetLastMovementInputVector().ToString(),Ladder.IsValid()?*Ladder->mWallDirection.ToString():TEXT("-"),P->GetControlRotation().Yaw,int32(Timeout),int32(Fell));
   if(Pass||T.Always)Tail=18;
   Active=false;++Index;
   return;
  }
  if(!Started)return;
  FRotator Look=Forward.Rotation();
  const double Target=T.Bridge?-28.:Feet.Z<R.Top-30.?23.:-10.;
  Look.Pitch=FMath::FInterpConstantTo(double(FRotator::NormalizeAxis(P->GetControlRotation().Pitch)),Target,1./30.,120.);
  P->GetController()->SetControlRotation(Look);
  if(!T.Always&&!R.Tier&&!T.Bridge&&Crest&&!FParse::Param(FCommandLine::Get(),TEXT("HWHoldForward")))
  {
   // Release W on entering the deck. Tap S to check momentum in the air
   // if needed. No velocity writes, movement-mode changes or jump assists.
   const double Speed=FVector::DotProduct(Move->Velocity,Forward);
   const double Depth=Feet.Y-R.SnapY;
   if(Depth>=72.)Released=true;
   if(R.Kind==AHWPlantMelttower::StaticClass())
    UE_LOG(LogHighwater,Display,TEXT("QA walk crest depth=%.1f z=%.1f vy=%.1f vz=%.1f release=%d ground=%d"),Depth,Feet.Z,Speed,Move->Velocity.Z,int32(Released),int32(Ground));
   if(Released)
   {
    if(!Ground&&!Second&&Speed>95.)P->AddMovementInput(-Forward,1.f,true);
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
   UE_LOG(LogHighwater,Display,TEXT("QA walk aborted, missing active local Pioneer"));
   return false;
  }
  if(Tail>0)
  {
   --Tail;
   const FTrial& Last=Trials[Index-1];
   if(Last.Plant.IsValid())HWVisitPhoto(W,P,Last.Plant.Get(),Last.Clip());
   return true;
  }
  if(!Trials.IsValidIndex(Index))
  {
   UE_LOG(LogHighwater,Display,TEXT("QA walk total grabs=%d/%d climbs=%d/%d dismounts=%d/%d snapped=%d/%d built=%d/%d crossed=%d/%d secondIncludingControls=%d"),
    Grabs,Count,Climbs,Count,Exits,Count,Snaps,Ports,Built,Ports,Crossed,Ports,ExtraGrabs);
   return false;
  }
  if(Active)Travel(W,P,Move,Trials[Index]);else Stage(W,P,Move,Trials[Index]);
  return true;
 }
};

static void HWVisitTick(UWorld* W,TSharedPtr<FHWVisitRun> Run)
{
 if(!Run->Step(W)){if(Run->Finished)Run->Finished();return;}
 W->GetTimerManager().SetTimerForNextTick(FTimerDelegate::CreateWeakLambda(W,[W,Run](){HWVisitTick(W,Run);}));
}

static void HWStartWalk(UWorld* W,AFGCharacterPlayer* Player,const TArray<AFGBuildableFactory*>& Plants,TFunction<void()> Done)
{
 if(!IsValid(W)||W->GetNetMode()!=NM_Standalone||!FParse::Param(FCommandLine::Get(),TEXT("HighwaterWalk"))||
    !FParse::Param(FCommandLine::Get(),TEXT("HighwaterLab"))||!FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay")))
 {
  UE_LOG(LogHighwater,Display,TEXT("QA walk refused outside isolated walk lab"));
  if(Done)Done();
  return;
 }
 const FHWVisitRun::FRoute Routes[]={
/*CASES*/
 };
 auto Run=MakeShared<FHWVisitRun>();
 Run->Pioneer=Player;
 Run->Finished=MoveTemp(Done);
 for(int32 Pass=0;Pass<2;++Pass)
 {
  for(const auto& R:Routes)
  {
   if(Pass&&R.Tier)continue;
   AFGBuildableFactory* Found=nullptr;
   for(auto* Plant:Plants)if(IsValid(Plant)&&Plant->GetWorld()==W&&Plant->GetClass()==R.Kind){Found=Plant;break;}
   Run->Trials.Add(FHWVisitRun::FTrial{R,Found,Pass==1});
   if(Pass)++Run->Ports;else ++Run->Count;
  }
 }
 // Deliberately repeat the aligned approaches without braking, for comparison only.
 for(const auto& R:Routes)if(!R.Tier&&(R.Kind==AHWPlantKiln::StaticClass()||R.Kind==AHWPlantMelttower::StaticClass()))
  for(auto* Plant:Plants)if(IsValid(Plant)&&Plant->GetClass()==R.Kind){Run->Trials.Add(FHWVisitRun::FTrial{R,Plant,false,true});break;}
 UE_LOG(LogHighwater,Display,TEXT("QA walk start models=%d ladders=%d bridges=%d"),Plants.Num(),Run->Count,Run->Ports);
 HWVisitTick(W,Run);
}
