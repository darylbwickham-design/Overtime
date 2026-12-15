// Test-only mixed-load run. Real belt actors transfer every solid through
// two normal factory connections. Only the source inventories are populated.
#include "Buildables/FGBuildableStorage.h"
#include "FGConveyorItemSubSystem.h"
#include "FGConveyorChainSubsystem.h"
struct FHWBelts
{
 TArray<AFGBuildableStorage*> From,To;
 TArray<UClass*> Goods;
 TArray<AFGBuildableConveyorBelt*> Lines;
 int32 Frames=0;
};
static void HWConveyorTick(UWorld* W,TSharedPtr<FHWBelts> T)
{
 const int32 N=T->Frames++;
 if(N==0){
  auto* Registry=AFGConveyorItemSubsystem::Get(W);
  auto* Chains=AFGConveyorChainSubsystem::Get(W);
  int32 ChainCount=0,DrawCount=0,Known=0;
  TSet<UClass*> Unique;
  TSet<int32> Slots;
  for(auto* Kind:T->Goods){
   if(Unique.Contains(Kind))continue;
   Unique.Add(Kind);
   auto* Def=Kind->GetDefaultObject<UFGItemDescriptor>();
   const int32 Index=Def->GetConveyorRendererItemIndex();
   if(Index>=0){++DrawCount;Slots.Add(Index);}
   if(Registry&&Registry->IsKnown(Kind))++Known;
   if(Chains&&Chains->GetIndexOfItemDescClass(Kind)>=0)++ChainCount;
  }
  UE_LOG(LogHighwater,Display,TEXT("QA belt lookup unique=%d indices=%d slots=%d known=%d chain=%d"),Unique.Num(),DrawCount,Slots.Num(),Known,ChainCount);
  if(Slots.Num()!=T->Goods.Num()||ChainCount!=T->Goods.Num()){UE_LOG(LogHighwater,Error,TEXT("Missing belt descriptor"));FPlatformMisc::RequestExit(false);return;}
  for(int32 I=0;I<T->Goods.Num();++I){
   auto* Bag=T->From[I%6]->GetStorageInventory();
   const int32 Ok=Bag?Bag->AddStack(FInventoryStack(1,T->Goods[I])):0;
   if(Ok!=1)UE_LOG(LogHighwater,Error,TEXT("QA belt insert %d"),I);
  }
 }
 if(N>=180&&N<1080)HWFrame(TEXT("Conveyors"));
 if(N%60==0){
  if(N==0||N==360||N==600){
   for(auto* Belt:T->Lines){
    auto* M=Belt->FindComponentByClass<UFGConveyorBeltVisibilityMesh>();
    UE_LOG(LogHighwater,Display,TEXT("QA view significant=%d chain=%d recent=%d relevant=%d origin=%s"),int32(Belt->GetIsSignificant()),int32(Belt->GetConveyorChainActor()!=nullptr),int32(Belt->WasRecentlyRendered()),M?int32(M->IsRelevantToConveyorRenderer()):-1,M?*M->Bounds.Origin.ToString():TEXT("none"));
   }
  }
  int32 In=0,Out=0;
  for(int32 I=0;I<T->Goods.Num();++I){
   // A container stacks equal goods. Count each descriptor only once per lane.
   bool Earlier=false;
   for(int32 J=I-6;J>=0;J-=6)if(T->Goods[J]==T->Goods[I]){Earlier=true;break;}
   if(Earlier)continue;
   auto* A=T->From[I%6]->GetStorageInventory();auto* B=T->To[I%6]->GetStorageInventory();
   if(A)In+=A->GetNumItems(T->Goods[I]);
   if(B)Out+=B->GetNumItems(T->Goods[I]);
  }
  UE_LOG(LogHighwater,Display,TEXT("QA belt time=%d input=%d output=%d"),N/30,In,Out);
  if((N>=900&&Out==T->Goods.Num())||N>=2000){
   UE_LOG(LogHighwater,Display,TEXT("QA film complete %d frames"),HWFrameTotal);
   FPlatformMisc::RequestExit(false);return;
  }
 }
 W->GetTimerManager().SetTimerForNextTick(FTimerDelegate::CreateWeakLambda(W,[W,T](){HWConveyorTick(W,T);}));
}
static void HWConveyorLab(UWorld* W,APlayerController* PC,UClass* Tile,UClass* TilePlan)
{
 auto T=MakeShared<FHWBelts>();
 T->Goods={
/*LOAD*/
 };
 const FVector C(-49200.,226800.,5700.);
 auto* Container=LoadClass<AFGBuildableStorage>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/StorageContainerMk1/Build_StorageContainerMk1.Build_StorageContainerMk1_C"));
 auto* BoxPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_StorageContainerMk1.Recipe_StorageContainerMk1_C"));
 auto* Belt=LoadClass<AFGBuildableConveyorBelt>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk1/Build_ConveyorBeltMk1.Build_ConveyorBeltMk1_C"));
 auto* BeltPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorBeltMk1.Recipe_ConveyorBeltMk1_C"));
 if(!Container||!BoxPlan||!Belt||!BeltPlan||T->Goods.Num()!=/*SOLID_COUNT*/||T->Goods.Contains(nullptr)){UE_LOG(LogHighwater,Error,TEXT("QA belt assets"));FPlatformMisc::RequestExit(false);return;}
 for(int32 I=-4;I<=4;++I)for(int32 J=-1;J<=1;++J)HWLabBuild(W,Tile,TilePlan,C+FVector(I*800,J*800,-50));
 for(int32 L=0;L<6;++L){
  const FVector Line=C+FVector(0,(L-2.5)*216.,0);
  auto Bin=[&](int32 D){return Cast<AFGBuildableStorage>(HWLabBuild(W,Container,BoxPlan,Line+FVector(1610*D,0,0),-90.));};
  auto* A=Bin(-1);auto* B=Bin(1);
  if(!A||!B){FPlatformMisc::RequestExit(false);return;}
  A->SetActorHiddenInGame(true);B->SetActorHiddenInGame(true);
  auto Port=[](AActor* Box,EFactoryConnectionDirection Dir)->UFGFactoryConnectionComponent*{
   TInlineComponentArray<UFGFactoryConnectionComponent*> Ports(Box);
   for(auto* P:Ports)if(P->GetDirection()==Dir)return P;
   return nullptr;
  };
  auto* Output=Port(A,EFactoryConnectionDirection::FCD_OUTPUT);
  auto* Input=Port(B,EFactoryConnectionDirection::FCD_INPUT);
  if(!Output||!Input){FPlatformMisc::RequestExit(false);return;}
  if(Output->GetConnectorNormal().X<-.5){
   Swap(A,B);
   Output=Port(A,EFactoryConnectionDirection::FCD_OUTPUT);
   Input=Port(B,EFactoryConnectionDirection::FCD_INPUT);
  }
  const FVector Origin=Output->GetConnectorLocation(),Delta=Input->GetConnectorLocation()-Origin;
  const FTransform Pose(FRotator::ZeroRotator,Origin);
  auto* Piece=Cast<AFGBuildableConveyorBelt>(AFGBuildableSubsystem::Get(W)->BeginSpawnBuildable(Belt,Pose));
  if(!Piece){FPlatformMisc::RequestExit(false);return;}
  Piece->SetBuiltWithRecipe(BeltPlan);
  auto* Data=Piece->GetMutableSplinePointData();
  Data->Reset();Data->Emplace(FVector::ZeroVector,Delta);Data->Emplace(Delta,Delta);
  Piece->GetConnection0()->SetDirection(EFactoryConnectionDirection::FCD_INPUT);
  Piece->GetConnection1()->SetDirection(EFactoryConnectionDirection::FCD_OUTPUT);
  Piece->GetConnection0()->SetConnection(Output);Piece->GetConnection1()->SetConnection(Input);
  Piece->FinishSpawning(Pose);
  Piece->UpdateVisibilityMesh();T->Lines.Add(Piece);
  UE_LOG(LogHighwater,Display,TEXT("QA belt line=%d delta=%s"),L,*Delta.ToString());
  T->From.Add(A);T->To.Add(B);
 }
 const FVector Middle=C+FVector(0,78,143);
 const FVector Eye=Middle+FVector(0,1150,1850);
 auto* Cam=W->SpawnActor<ACameraActor>(Eye,(Middle-Eye).Rotation());
 Cam->GetCameraComponent()->SetConstraintAspectRatio(false);
 Cam->GetCameraComponent()->SetFieldOfView(55.f);
 auto* Pawn=Cast<ACharacter>(PC->GetPawn());
 Pawn->GetCharacterMovement()->SetMovementMode(MOVE_Flying);
 Pawn->SetActorLocation(Eye-FVector(0,0,200),false,nullptr,ETeleportType::TeleportPhysics);
 Pawn->SetActorHiddenInGame(true);
 PC->SetControlRotation((Middle-Eye).Rotation());
 PC->bAutoManageActiveCameraTarget=false;PC->SetViewTarget(Cam);
 FTimerHandle Begin;
 W->GetTimerManager().SetTimer(Begin,FTimerDelegate::CreateWeakLambda(W,[W,T](){
  FApp::SetFixedDeltaTime(1./30.);FApp::SetUseFixedTimeStep(true);HWConveyorTick(W,T);
 }),4.f,false);
}
