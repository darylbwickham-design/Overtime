// Compiled only in the HighwaterLab staging tree via fixture.cjs.
#include "FGLadderComponent.h"
#include "FGAttachmentPoint.h"
#include "FGAttachmentPointComponent.h"
#include "Components/CapsuleComponent.h"
#include "Equipment/FGBuildGun.h"
#include "Hologram/FGHologram.h"
#include "GameFramework/PlayerController.h"

// Two temporary previews per accessible machine class, no construction or pawn movement.
static void HWAccessPreview(UWorld* W, AFGCharacterPlayer* Player, AFGBuildable* Plant, const FVector& Port, const FVector& Out)
{
 auto* Gun=IsValid(Player)?Player->GetBuildGun():nullptr;
 FHitResult Hit;
 const FVector Edge=Port-FVector(0,0,9);
 FCollisionQueryParams Query(SCENE_QUERY_STAT(HWAccessSnap),false,Player);
 const bool Found=W->LineTraceSingleByChannel(Hit,Edge+Out*100.,Edge-Out*65.,ECC_Visibility,Query)&&Hit.GetActor()==Plant;
 if(!Found||!IsValid(Gun)||Gun->GetWorld()!=W||!Player->IsLocallyControlled())
 {
  UE_LOG(LogHighwater,Display,TEXT("QA access hologram skipped hit=%d gun=%d local=%d"),int32(Found),int32(IsValid(Gun)),int32(Player&&Player->IsLocallyControlled()));
  return;
 }
 const TCHAR* Paths[]={
  TEXT("/Game/FactoryGame/Recipes/Buildings/Walkways/Recipe_Walkway_Straight.Recipe_Walkway_Straight_C"),
  TEXT("/Game/FactoryGame/Recipes/Buildings/Catwalks/Recipe_Catwalk_Straight.Recipe_Catwalk_Straight_C")
 };
 for(const TCHAR* Path:Paths)
 {
  UClass* RecipeClass=LoadClass<UFGRecipe>(nullptr,Path);
  auto* Preview=RecipeClass?AFGHologram::SpawnHologramFromRecipe(RecipeClass,Gun,Edge+Out*350.,Player):nullptr;
  const bool Spawned=IsValid(Preview);
  const bool Snapped=Spawned&&Preview->TrySnapToActor(Hit);
  const FVector Offset=IsValid(Preview)?Preview->GetActorLocation()-Port:FVector::ZeroVector;
  const bool Aligned=Snapped&&Offset.Equals(Out*200.,2.);
  UE_LOG(LogHighwater,Display,TEXT("QA access hologram recipe=%s spawned=%d snap=%d aligned=%d offset=%s model=%s"),*GetNameSafe(RecipeClass),int32(Spawned),int32(Snapped),int32(Aligned),*Offset.ToString(),*Plant->GetClass()->GetName());
  if(IsValid(Preview))Preview->Destroy();
 }
}

static void HWAccessTest(UWorld* W,bool Reload)
{
 struct FAccessRow {UClass* Kind; int32 Tier,X,Y,Base,Top,Left,Front,Right,Back,SnapX,SnapY,SnapZ;};
 const FAccessRow Rows[]={
/*CASES*/
 };
 TMap<UClass*,AFGBuildableFactory*> Plants;
 for(TActorIterator<AFGBuildableFactory> It(W);It;++It)
  if(It->IsA<AHWMachine>()||It->IsA<AHWGenerator>())Plants.FindOrAdd(It->GetClass())=*It;
 auto* Controller=W->GetFirstPlayerController();
 auto* Player=Controller?Cast<AFGCharacterPlayer>(Controller->GetPawn()):nullptr;
 auto* Body=Player?Player->GetCapsuleComponent():nullptr;
 const float Radius=Body?Body->GetScaledCapsuleRadius():40.f;
 const float Half=Body?Body->GetScaledCapsuleHalfHeight():96.f;
 const auto Capsule=FCollisionShape::MakeCapsule(Radius,Half);
 const FCollisionQueryParams Params(SCENE_QUERY_STAT(HWAccess),false,Player);
 UClass* WalkType=LoadClass<UFGAttachmentPointType>(nullptr,TEXT("/Game/FactoryGame/Buildable/-Shared/AttachmentPointTypes/APT_Walkway.APT_Walkway_C"));
 UClass* WalkClass=LoadClass<AFGBuildable>(nullptr,TEXT("/Game/FactoryGame/Buildable/Building/Walkway/Build_WalkwayStraight.Build_WalkwayStraight_C"));
 FFGAttachmentPoint Peer;
 Peer.Type=WalkType;
 Peer.Owner=WalkClass?WalkClass->GetDefaultObject<AFGBuildable>():nullptr;
 Peer.RelativeTransform=FTransform(FRotator(0,180,0),FVector(-200,0,0));
 int32 Expected=0,Present=0,Ladders=0,Climbs=0,Exits=0,Decks=0,Routes=0,Entries=0,Snaps=0,Compatible=0;
 for(const FAccessRow& R:Rows)
 {
  Expected+=int32(!R.Tier);
  auto* A=Plants.FindRef(R.Kind);
  if(!IsValid(A)){UE_LOG(LogHighwater,Display,TEXT("QA access missing %s"),*GetNameSafe(R.Kind));continue;}
  const FTransform Transform=A->GetActorTransform();
  auto At=[&](double X,double Y,double Z){return Transform.TransformPosition(FVector(X,Y,Z));};
  const FVector In=Transform.GetUnitAxis(EAxis::Y);
  const FVector Center=At(R.X,R.Y-42,(R.Base+R.Top+10)*.5);
  const FVector Extent(43,39,(R.Top-R.Base+10)*.5);
  TInlineComponentArray<UFGLadderComponent*> Parts(A);
  bool Live=false;
  for(auto* L:Parts)
  {
   if(!L->GetComponentLocation().Equals(Center,2.))continue;
   Live=L->IsRegistered()&&L->GetUnscaledBoxExtent().Equals(Extent,2.)&&L->GetForwardVector().Equals(In,.01)
     &&L->IsQueryCollisionEnabled()&&L->GetGenerateOverlapEvents()&&L->GetCollisionResponseToChannel(ECC_Pawn)==ECR_Overlap;
   if(!Live||!L->mWallDirection.Equals(In,.01)||!L->mClimbDirection.Equals(FVector::UpVector,.01))
    UE_LOG(LogHighwater,Display,TEXT("QA access ladder %s tier=%d live=%d wall=%s climb=%s expectedWall=%s overlap=%d pawn=%d"),*A->GetName(),R.Tier,int32(Live),*L->mWallDirection.ToString(),*L->mClimbDirection.ToString(),*In.ToString(),int32(L->GetGenerateOverlapEvents()),int32(L->GetCollisionResponseToChannel(ECC_Pawn)));
   break;
  }
  // Sweep a standing Pioneer across the actual collision scene. Floor tests
  // require this machine's own deck, so a nearby foundation cannot pass.
  auto Clear=[&](FVector From,FVector To)
  {
   FHitResult Hit;
   const FVector Lift(0,0,Half+4.f);
   const bool Blocked=W->SweepSingleByChannel(Hit,From+Lift,To+Lift,FQuat::Identity,ECC_Pawn,Capsule,Params);
   if(Blocked)UE_LOG(LogHighwater,Display,TEXT("QA access blocked %s tier=%d by=%s part=%s at=%s"),*A->GetName(),R.Tier,*GetNameSafe(Hit.GetActor()),*GetNameSafe(Hit.GetComponent()),*Transform.InverseTransformPosition(Hit.Location).ToString());
   return !Blocked;
  };
  auto Supported=[&](FVector Feet)
  {
   FHitResult Hit;
   return W->LineTraceSingleByChannel(Hit,Feet+FVector(0,0,18),Feet-FVector(0,0,25),ECC_Pawn,Params)
     &&Hit.GetActor()==A&&FMath::Abs(Hit.ImpactPoint.Z-Feet.Z)<3.&&Hit.ImpactNormal.Z>.76;
  };
  const double Lane=(R.Front+R.Back)*.5;
  const FVector Base=At(R.X,R.Y-42,R.Base),Top=At(R.X,R.Y-42,R.Top),Landing=At(R.X,Lane,R.Top);
  const FVector Left=At(R.Left+Radius+21,Lane,R.Top),Right=At(R.Right-Radius-21,Lane,R.Top);
  const bool Climb=Clear(Base,Top)&&(!R.Tier||Supported(Base));
  const bool Exit=Clear(Top,Landing)&&Supported(Landing);
  const bool Route=Clear(Left,Right);
  const int32 Steps=FMath::Max(1,FMath::CeilToInt(FVector::Distance(Left,Right)/50.));
  bool Deck=true;
  for(int32 K=0;K<=Steps;++K)if(!Supported(FMath::Lerp(Left,Right,double(K)/Steps))){Deck=false;break;}
  Ladders+=Live;Climbs+=Climb;Exits+=Exit;Decks+=Deck;Routes+=Route;
  if(!Live||!Climb||!Exit||!Deck||!Route)
   UE_LOG(LogHighwater,Display,TEXT("QA access check %s tier=%d ladder=%d climb=%d dismount=%d floor=%d route=%d"),*A->GetName(),R.Tier,int32(Live),int32(Climb),int32(Exit),int32(Deck),int32(Route));
  if(R.Tier)continue;
  ++Present;
  const FVector Port=At(R.SnapX,R.SnapY,R.SnapZ);
  const bool Entry=Clear(Port-In*110.,At(R.SnapX,Lane,R.SnapZ))&&Supported(At(R.SnapX,Lane,R.SnapZ));
  Entries+=Entry;
  TInlineComponentArray<UFGAttachmentPointComponent*> Sockets(A);
  bool Component=false;
  for(auto* S:Sockets)
   if(S->IsRegistered()&&S->GetAttachmentPointUsage()==EAttachmentPointUsage::EAPU_BuildableOnly&&S->GetComponentLocation().Equals(Port,1.)&&S->GetForwardVector().Equals(-In,.01))Component=true;
  TArray<const FFGAttachmentPoint*> Points;
  A->GetAttachmentPoints(Points);
  bool Snap=false,Allowed=false;
  for(const FFGAttachmentPoint* Point:Points)
  {
   if(!WalkType||!Point||Point->Owner.Get()!=A||Point->Type.Get()!=WalkType)continue;
   const FTransform Pose=Point->RelativeTransform*Transform;
   if(!Pose.GetLocation().Equals(Port,1.)||!Pose.GetUnitAxis(EAxis::X).Equals(-In,.01))continue;
   Snap=Component;
   Allowed=Peer.Owner.Get()&&Peer.CanAttachTo(Point);
   if(!Reload&&Snap&&Allowed)HWAccessPreview(W,Player,A,Port,-In);
   break;
  }
  Snaps+=Snap;Compatible+=Allowed;
  if(!Entry||!Snap||!Allowed)
   UE_LOG(LogHighwater,Display,TEXT("QA access port %s entry=%d component=%d points=%d snap=%d compatible=%d"),*A->GetName(),int32(Entry),int32(Component),Points.Num(),int32(Snap),int32(Allowed));
 }
 const int32 N=UE_ARRAY_COUNT(Rows);
 UE_LOG(LogHighwater,Display,TEXT("QA access reload=%d machines=%d/%d ladders=%d/%d climb=%d/%d dismount=%d/%d floor=%d/%d route=%d/%d entry=%d/%d snaps=%d/%d compatible=%d/%d capsule=%.1fx%.1f player=%d"),int32(Reload),Present,Expected,Ladders,N,Climbs,N,Exits,N,Decks,N,Routes,N,Entries,Expected,Snaps,Expected,Compatible,Expected,Radius,Half,int32(Body!=nullptr));

}
