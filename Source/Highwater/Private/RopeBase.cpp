#include "RopeBase.h"
#include "WorksCatalog.h"
#include "Civil.h"
#include "FGInventoryComponent.h"
#include "Engine/World.h"
#include "Engine/StaticMesh.h"
#include "EngineUtils.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "TimerManager.h"

namespace HWRope
{
 constexpr int Segments=16;
 constexpr float Step=.05f;
 static bool Opposite(UClass* A,UClass* B)
 {
  if(!A||!B)return false;
  struct FLine{UClass* Out;UClass* Back;};
  static const FLine Lines[]={
#include "WorksRoutes.inl"
  };
  for(auto& Pair:Lines)if((A==Pair.Out&&B==Pair.Back)||(B==Pair.Out&&A==Pair.Back))return true;
  return false;
 }
 bool LinkedNear(UWorld* W,const FVector& At,double RadiusCm)
 {
  for(TActorIterator<AHWRopeBase> It(W);It;++It)
   if(It->Connected()&&FVector::DistSquared(At,It->GetActorLocation())<=RadiusCm*RadiusCm)return true;
  return false;
 }
 void Poll(APlayerController* PC)
 {
  if(!PC||!PC->GetPawn()||PC->GetWorld()->GetNetMode()!=NM_Standalone)return;
  static TWeakObjectPtr<AHWRopeBase> Origin;
  static bool HeldKey=false;
  const bool Press=PC->IsInputKeyDown(EKeys::J);
  const bool Tap=Press&&!HeldKey;
  HeldKey=Press;
  if(!Tap||PC->bShowMouseCursor||(!PC->IsInputKeyDown(EKeys::LeftControl)&&!PC->IsInputKeyDown(EKeys::RightControl)))return;
  auto* W=PC->GetWorld();
  if(Origin.IsValid()&&Origin->GetWorld()!=W)Origin.Reset();
  FVector Eye;FRotator Face;PC->GetPlayerViewPoint(Eye,Face);
  FHitResult Hit;
  W->LineTraceSingleByChannel(Hit,Eye,Eye+Face.Vector()*3000.,ECC_Visibility,FCollisionQueryParams(SCENE_QUERY_STAT(HWRopePair),false,PC->GetPawn()));
  auto* End=Cast<AHWRopeBase>(Hit.GetActor());
  FString Message;
  if(PC->IsInputKeyDown(EKeys::LeftShift)||PC->IsInputKeyDown(EKeys::RightShift)){
   Origin.Reset();
   if(End)End->DisconnectSpan();
   Message=End?TEXT("Line removed. Undelivered freight stays in the sending terminal."):TEXT("Selection cleared.");
  }else if(!End)Message=TEXT("Aim at a terminal within 30 m. Press Ctrl + J again at its partner.");
  else if(End->Connected())Message=End->RopeStatus();
  else if(Origin.Get()==End){Origin.Reset();Message=TEXT("Selection cleared.");}
  else if(!Origin.IsValid()){
   Origin=End;
   Message=TEXT("First terminal selected. Aim at another and press Ctrl + J. Choose the same freight with opposite directions.");
  }else if(Origin->Link(End,Message))Origin.Reset();
  if(auto* Desk=AHWStockyard::Get(W))Desk->Show(Message,true);
 }
}

void AHWRopeBase::BeginPlay()
{
 Super::BeginPlay();
 mCanChangePotential=false;mCanChangeProductionBoost=false;
 if(HasAuthority()&&GetWorld()->GetNetMode()==NM_Standalone)
  GetWorldTimerManager().SetTimer(DispatchTimer,this,&AHWRopeBase::DispatchSkip,HWRope::Step,true,.25f);
}
void AHWRopeBase::EndPlay(const EEndPlayReason::Type Reason)
{
 GetWorldTimerManager().ClearTimer(DispatchTimer);
 ClearLine();
 Super::EndPlay(Reason);
}
void AHWRopeBase::Dismantle_Implementation()
{
 DisconnectSpan();
 Super::Dismantle_Implementation();
}
bool AHWRopeBase::Connected() const
{
 return IsValid(Peer.Get())&&Peer.Get()!=this&&Peer->Peer.Get()==this&&Master!=Peer->Master;
}
void AHWRopeBase::ResetLeg()
{
 Manifest=0;Booked=nullptr;InTransit=false;LegSeconds=0;Travel.Store(0);
}
void AHWRopeBase::DisconnectSpan()
{
 if(Connected()){
  auto* Other=Peer.Get();
  Other->Running.Store(false);Other->ClearLine();Other->ResetLeg();
  Other->Peer=nullptr;Other->Returning=Other->Master=false;
 }
 Running.Store(false);ClearLine();ResetLeg();Peer=nullptr;Returning=Master=false;
}
FVector AHWRopeBase::Point(double T) const
{
 const FVector A=GetActorLocation(),B=Peer->GetActorLocation();
 return A+(B-A)*T+FVector(0,0,1626.-4.*T*(1.-T)*FMath::Min(400.,.015*FVector::Dist2D(A,B)));
}
bool AHWRopeBase::ClearPath() const
{
 FCollisionQueryParams Q(SCENE_QUERY_STAT(HWLine),false,this);
 Q.AddIgnoredActor(Peer.Get());
 // Leave room below the wire for the entire suspended carrier.
 for(int i=0;i<HWRope::Segments;i++){
  FVector Down(0,0,132.);
  if(GetWorld()->SweepTestByChannel(Point(double(i)/HWRope::Segments)-Down,Point(double(i+1)/HWRope::Segments)-Down,
      FQuat::Identity,ECC_WorldStatic,FCollisionShape::MakeBox(FVector(132.,132.,154.)),Q))return false;
 }
 return true;
}
double AHWRopeBase::Duration(bool Back) const
{
 const FVector D=Peer->GetActorLocation()-GetActorLocation();
 return 3.+(D.Size()+.5*FMath::Max(0.,Back?-D.Z:D.Z))/1500.;
}
bool AHWRopeBase::Link(AHWRopeBase* Other,FString& Message)
{
 if(!IsValid(Other)||Other==this||Other->GetWorld()!=GetWorld()||Connected()||Other->Connected()||
    GetWorld()->GetNetMode()!=NM_Standalone||!HasAuthority()){
  Message=TEXT("Select two unused terminals in a local game.");return false;
 }
 const auto D=Other->GetActorLocation()-GetActorLocation();
 if(D.Size2D()<3600.||D.Size()>60000.||FMath::Abs(D.Z)>D.Size2D()*.8){
  Message=TEXT("Allow at least 36 m horizontally and 600 m maximum span. Limit the slope to 80%.");return false;
 }
 Peer=Other;
 if(!ClearPath()){Peer=nullptr;Message=TEXT("Obstruction in the freight path. Raise a terminal or reroute the line.");return false;}
 Other->Peer=this;Master=true;Other->Master=false;
 ResetLeg();Other->ResetLeg();Returning=false;NextCheck=0.;
 Message=FString::Printf(TEXT("Linked %.0f m    /    %.1f s round trip\nSet matching Loading and Receiving jobs. Power both ends."),D.Size()/100.,Duration(false)+Duration(true));
 ShowLine();return true;
}
FString AHWRopeBase::RopeStatus() const
{
 if(!Connected())return TEXT("Ropeway Terminal\nCtrl + J at each end to connect.");
 const auto* A=Master?this:Peer.Get();
 const double Seconds=A->Duration(false)+A->Duration(true);
 FString S=FString::Printf(TEXT("Ropeway    %.0f m    /    %.1f s return\n%s"),FVector::Dist(GetActorLocation(),Peer->GetActorLocation())/100.,Seconds,*A->State);
 if(auto R=GetCurrentRecipe()){
  const auto& Ingredients=R->GetDefaultObject<UFGRecipe>()->GetIngredients();
  if(Ingredients.Num())S+=FString::Printf(TEXT("\nSend up to %.1f/min    %s"),60.*Ingredients[0].Amount/Seconds,*UFGItemDescriptor::GetItemName(Ingredients[0].ItemClass).ToString());
 }
 return S+TEXT("\nCtrl + Shift + J to unlink");
}
void AHWRopeBase::ClearLine()
{
 for(auto& Part:LineParts)if(IsValid(Part.Get()))Part->DestroyComponent();
 LineParts.Reset();
 if(IsValid(Skip.Get()))Skip->DestroyComponent();
 Skip=nullptr;
}
void AHWRopeBase::ShowLine()
{
 if(!FApp::CanEverRender()||!Master||!Connected())return;
 if(!Skip){
  auto Make=[this](UStaticMesh* Mesh){
   auto* Part=NewObject<UStaticMeshComponent>(this);
   Part->SetMobility(EComponentMobility::Movable);
   Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
   Part->SetCanEverAffectNavigation(false);
   Part->SetStaticMesh(Mesh);Part->RegisterComponent();
   return Part;
  };
  auto* Wire=LoadObject<UStaticMesh>(nullptr,TEXT("/Highwater/Works/SM_Span.SM_Span"));
  auto* Basket=LoadObject<UStaticMesh>(nullptr,TEXT("/Highwater/Works/SM_P_HaulSkip.SM_P_HaulSkip"));
  if(!Wire||!Basket)return;
  for(int i=0;i<HWRope::Segments;i++){
   auto P=Point(double(i)/HWRope::Segments),Q=Point(double(i+1)/HWRope::Segments);
   auto* Part=Make(Wire);
   Part->SetWorldTransform(FTransform(FRotationMatrix::MakeFromZ(Q-P).ToQuat(),(P+Q)*.5,FVector(1.,1.,((Q-P).Size()+.4)/100.)));
   LineParts.Add(Part);
  }
  Skip=Make(Basket);
 }
 const double Frac=FMath::Clamp((LegSeconds-1.5)/(Duration(Returning)-3.),0.,1.);
 const double T=Returning?1.-Frac:Frac;
 const FVector Span=Peer->GetActorLocation()-GetActorLocation();
 const double Scale=2.65;
 // The cradle locks against the uphill side of the sheave, never inside it.
 const double Offset=FMath::Min(.2,390./Span.Size2D());
 const double U=Offset+T*(1.-2.*Offset);
 Skip->SetWorldTransform(FTransform(FRotator(0,Span.Rotation().Yaw,0),Point(U)-FVector(0,0,84.*Scale),FVector(Scale)));
}
void AHWRopeBase::StopBoth(const TCHAR* Why)
{
 Running.Store(false);Peer->Running.Store(false);State=Why;
}
void AHWRopeBase::DispatchSkip()
{
 if(!Connected()){Running.Store(false);if(Skip)ClearLine();return;}
 if(!Master)return;
 if(!Skip)ShowLine();
 const double Time=GetWorld()->GetTimeSeconds();
 if(NextCheck<=Time){NextCheck=Time+1.5;Blocked=!ClearPath();}
 if(Blocked){StopBoth(TEXT("Obstructed span"));return;}
 if(!HWRope::Opposite(GetCurrentRecipe().Get(),Peer->GetCurrentRecipe().Get())||
    (InTransit&&Booked.Get()!=(Returning?Peer.Get():this)->GetCurrentRecipe().Get())){
  ResetLeg();Peer->Travel.Store(0.f);Returning=false;ShowLine();
  StopBoth(TEXT("Select matching Loading and Receiving jobs"));return;
 }
 if(IsProductionPaused()||Peer->IsProductionPaused()){StopBoth(TEXT("Terminal on standby"));return;}
 if(!HasPower()||!Peer->HasPower()){StopBoth(TEXT("Power required at both ends"));return;}
 auto* From=Returning?Peer.Get():this;
 auto* To=Returning?this:Peer.Get();
 auto* Source=From->GetInputInventory();auto* Sink=To->GetOutputInventory();
 auto* Reverse=To->GetInputInventory();
 if(!Source||!Sink||!Reverse){StopBoth(TEXT("Initializing"));return;}
 auto Job=From->GetCurrentRecipe();
 const auto& Bill=Job->GetDefaultObject<UFGRecipe>()->GetIngredients();
 const auto& Reply=To->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetIngredients();
 if(Bill.Num()!=1||Reply.Num()!=1){StopBoth(TEXT("No freight specified"));return;}
 const auto Item=Bill[0].ItemClass;
 const int32 Stock=Source->GetNumItems(Item);
 if(!InTransit){
  if(Stock<=0&&Reverse->GetNumItems(Reply[0].ItemClass)<=0){StopBoth(TEXT("Waiting for freight"));return;}
  const int32 Proposed=FMath::Min(Stock,Bill[0].Amount);
  if(Proposed>0&&!Sink->HasEnoughSpaceForStack(FInventoryStack(Proposed,Item))){
   StopBoth(TEXT("Clear the receiving belt"));return;
  }
  Manifest=Proposed;Booked=Job;InTransit=true;
 }
 // Top up from the inbound belt during loading. An empty crossing collects
 // a load at the far end even if no return supplies have been requested.
 if(LegSeconds<1.5f)Manifest=FMath::Min(Stock,Bill[0].Amount);
 Running.Store(true);Peer->Running.Store(true);
 LegSeconds+=HWRope::Step;
 const double Limit=Duration(Returning);
 float Fraction=float(FMath::Min(1.,LegSeconds/Limit));
 Travel.Store(Fraction);Peer->Travel.Store(Fraction);
 State=FString::Printf(TEXT("%s    %d aboard    %.1f s"),From==this?TEXT("Outbound"):TEXT("Inbound"),Manifest,FMath::Max(0.,Limit-LegSeconds));
 ShowLine();
 if(LegSeconds<Limit)return;
 // Inventory edits are serialized on the game thread. Anything withdrawn
 // while the skip travels is absent from the delivery. Never duplicate a
 // reserved stack, even if the player unlinks or dismantles mid-span.
 const int32 Amount=FMath::Min(Manifest,Stock);
 if(Amount>0){
  const FInventoryStack Load(Amount,Item);
  if(!Sink->HasEnoughSpaceForStack(Load)){LegSeconds=float(Limit);StopBoth(TEXT("Clear the receiving belt"));return;}
  const int32 Added=Sink->AddStack(Load,false);
  if(Added>0)Source->Remove(Item,Added);
  if(Added!=Amount){Manifest-=Added;StopBoth(TEXT("Unloading"));return;}
 }
 ResetLeg();Returning=!Returning;Peer->Travel.Store(0.f);
}
