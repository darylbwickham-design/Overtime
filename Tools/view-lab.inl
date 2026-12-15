// Built only into an isolated comparison module, never the release DLL.
#include "Engine/GameViewportClient.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/HUD.h"
#include "FGOutlineComponent.h"
#include "Misc/FileHelper.h"
#include "Misc/App.h"
#include "UnrealClient.h"
#include "FGTimeSubsystem.h"
#include "Buildables/FGBuildableManufacturer.h"
#include "FGRecipe.h"

struct FHWCompareCase {UClass* Maker;UClass* Build;UClass* Job;const TCHAR* Name;int32 L,Y,H;UClass* Demo;int32 CraftSeconds;};
static TArray<FHWCompareCase> HWCompareList()
{
 return {
/*MACHINES*/
 };
}
static FString HWFilmPath,HWFrameFile;
static int32 HWFrameTotal=0;
static bool HWDirect=false;
static void HWFrame(const FString& Tag)
{
 if(FScreenshotRequest::IsScreenshotRequested())return;
 HWFrameFile=HWFilmPath/Tag;
 if(HWDirect)FScreenshotRequest::RequestScreenshot(HWFrameFile+TEXT(".png"),false,false);
 else FScreenshotRequest::RequestScreenshot(false);
}
static void HWVisitPhoto(UWorld* W,AFGCharacterPlayer* Player,AFGBuildableFactory* A,const FString& Tag)
{
 HWFrame(Tag);
}
/*STOCK*/
/*WALK*/
static AFGBuildable* HWLabBuild(UWorld* W,UClass* Building,UClass* Recipe,const FVector& At,double Yaw=0.)
{
 auto* Subsystem=AFGBuildableSubsystem::Get(W);
 if(!Building||!Recipe||!Subsystem)return nullptr;
 const FTransform Pose(FRotator(0.,Yaw,0.),At);
 auto* A=Subsystem->BeginSpawnBuildable(Building,Pose);
 if(A){A->SetBuiltWithRecipe(Recipe);A->FinishSpawning(Pose);}
 return A;
}
/*BELTS*/
static void HWFeed(AHWMachine* Unit)
{
 if(!IsValid(Unit)||!Unit->GetCurrentRecipe()||!Unit->GetInputInventory()||!Unit->GetOutputInventory())return;
 auto* Plan=Unit->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
 for(const auto& K:Plan->GetIngredients()){
  const int32 Need=K.Amount*4-Unit->GetInputInventory()->GetNumItems(K.ItemClass);
  if(Need>0)Unit->GetInputInventory()->AddStack(FInventoryStack(Need,K.ItemClass),true);
 }
 for(const auto& K:Plan->GetProducts())if(Unit->GetOutputInventory()->GetNumItems(K.ItemClass)>=K.Amount*2){Unit->GetOutputInventory()->Empty();break;}
}
static void HWConnection(UWorld* W,AFGBuildableFactory* A,bool Supply)
{
 if(!A)return;
 const FVector Loc=A->GetActorLocation()+FVector(0,1200,-3700);
 auto* Mate=Supply?HWLabBuild(W,AHWPlantBreaker::StaticClass(),UHWPlaceBreaker::StaticClass(),Loc)
                  :HWLabBuild(W,AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),Loc);
 if(!Mate)return;
 Mate->SetActorHiddenInGame(true);
 if(auto* Sink=Cast<AHWMachine>(Mate)){Sink->SetRecipe(UHWMakeCrush::StaticClass());HWFeed(Sink);}
 auto* Wire=LoadClass<AFGBuildableWire>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/PowerLine/Build_PowerLine.Build_PowerLine_C"));
 auto* Plan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_PowerLine.Recipe_PowerLine_C"));
 auto* Cord=Cast<AFGBuildableWire>(HWLabBuild(W,Wire,Plan,Loc+FVector(0,0,1900)));
 auto* In=A->FindComponentByClass<UFGPowerConnectionComponent>();
 auto* Out=Mate->FindComponentByClass<UFGPowerConnectionComponent>();
 const bool Connected=Cord&&In&&Out&&Cord->Connect(In,Out);
 if(Cord)Cord->SetActorHiddenInGame(true);
 if(!Connected)UE_LOG(LogHighwater,Warning,TEXT("QA film cable failed %s"),*A->GetName());
}
struct FHWFilm
{
 TArray<FHWCompareCase> Items;
 TArray<AFGBuildableFactory*> Works,Stock;
 TArray<FVector> Centres;
 ACameraActor* Lens=nullptr;
 int32 First=0,Last=0,Index=0,Step=0,Duration=0,Delay=0,PreRoll=0,Warm=0,Seconds=0,OwnLive=0,OtherLive=0;
 double Fov=50.;
 bool Video=false,Work=false;
 double PreviousProgress=0.;
 int32 Wraps=0,Planned=0;
 void SetShot(UWorld* W)
 {
  auto* PC=W->GetFirstPlayerController();
  const auto& P=Items[Index];
  const int32 Lengths[]={6,8,6,8,8,6,9,10,12,15,10,10,11,10,12,15,7,9,13};
  Duration=Video?FMath::Max(Lengths[Index],Seconds)*30:1;OwnLive=0;OtherLive=0;
  const double MaxH=FMath::Max(double(P.H),double(HWStockHeight(Index)));
  const double MaxWidth=FMath::Max(double(P.Y),double(HWStockWidth(Index)));
  const double Length=P.L+540.+double(HWStockLength(Index));
  FVector Centre=Centres[Index]+FVector((double(HWStockLength(Index))-P.L)*.5,0,MaxH*.445);
  double Range=FMath::Max(Length*1.17+MaxWidth*.56,MaxH*2.56+MaxWidth*.6)*((Index==10||Index==12||Index==15||Index==17)?1.14:1.0);
  const bool High=MaxH>=2000;
  double Horizontal=(Index==1||Index==3||Index==10||Index==15)?.32:-.31;
  double Elevation=High?.23:(Index==5||Index==10||Index==12||Index==15)?.56:(Index==3||Index==13||Index==14)?.23:.40;
  if(Index==12)Horizontal=.105;
  if(Work){
   // Camera centre in local centimetres, then distance and view direction.
   // The camera looks down the charge path or across the tool, never up the belt.
   struct FShot {double X,Y,Z,Distance,Side,Pitch;};
   static constexpr FShot Shot[]={
    {0,0,708,1560,.42,1.33},      {0,-90,596,1710,.4,.6},
    {503,-18,520,790,.36,1.18},    {0,-15,415,319,.035,.53},
    {0,0,597,1920,-.35,1.04},    {0,0,693,1950,.36,1.12},
    {0,-223,675,1440,.21,.69},   {1054,-369,650,782,.55,.68},
    {85,0,770,3480,-.35,.32},    {0,-135,1020,3380,-.47,.41},
    {0,0,581,1890,.29,1.34},     {0,228,851,2220,-.095,.143},
    {0,-38,816,1700,.45,.92},  {0,0,561,1100,-.07,.356},
    {0,-120,763,1520,.32,.285},       {0,0,685,2170,.33,1.36},
    {728,0,736,1290,1.18,1.42}
   };
   FShot V=Shot[Index];
   if(FParse::Param(FCommandLine::Get(),TEXT("HWDetail"))){
    switch(Index){
     case 2: V={514,-45,517,675,.10,.70};break;
     case 6: V={0,-458,536,1040,-.34,.46};break;
     case 8: V={0,0,1010,3450,-.13,.255};break;
     case 12: V={0,-42,762,2110,-.175,.635};break;
     case 15: V={0,0,695,1305,-.135,.72};break;
     case 16: V={825,0,742,1160,2.85,1.36};break;
    }
   }
   Centre=Works[Index]->GetActorTransform().TransformPosition(FVector(V.X,V.Y,V.Z));
   Range=V.Distance;Horizontal=V.Side;Elevation=V.Pitch;
   if(FParse::Param(FCommandLine::Get(),TEXT("HWOverview"))){
    Centre=Centres[Index]+FVector(0.,0.,P.H*.416);
    Horizontal=.74;Elevation=Index==12||Index==15?.82:.48;
    Range=FMath::Max(1.43*P.L+.77*P.Y,2.38*P.H+.54*P.Y);
   }
   PreviousProgress=0.;Wraps=0;
   Planned=Duration=FParse::Param(FCommandLine::Get(),TEXT("HWOverview"))?17:30*FMath::Max(P.CraftSeconds,Seconds)+4;
  }
  const FVector Cam=Centre+FVector(-Horizontal,1.,Elevation).GetSafeNormal()*Range;
  if(!Lens){
   Lens=W->SpawnActor<ACameraActor>(Cam,(Centre-Cam).Rotation());
   Lens->GetCameraComponent()->SetConstraintAspectRatio(false);
   Lens->GetCameraComponent()->SetFieldOfView(Fov);
  }
  Lens->SetActorLocationAndRotation(Cam,(Centre-Cam).Rotation());
  auto* Pawn=Cast<ACharacter>(PC->GetPawn());
  Pawn->GetCharacterMovement()->SetMovementMode(MOVE_Flying);
  Pawn->SetActorLocation(Cam+FVector(0,0,-200),false,nullptr,ETeleportType::TeleportPhysics);
  Pawn->SetActorHiddenInGame(true);
  PC->SetControlRotation(FRotator(70.,-90.,0.));
  PC->bAutoManageActiveCameraTarget=false;
  PC->SetViewTarget(Lens);
  UE_LOG(LogHighwater,Display,TEXT("QA film shot %d %s x %s from %s"),Index,P.Name,Work?TEXT("Work"):*HWStockLabel(Index),*Cam.ToString());
 }
 void Tick(UWorld* W)
 {
  if(Index>Last){
   if(++Delay==10){
    UE_LOG(LogHighwater,Display,TEXT("QA film complete %d frames"),HWFrameTotal);
    FPlatformMisc::RequestExit(false);
   }
   return;
  }
  if(Step==0)SetShot(W);
  const int32 Start=(Index==First?90:Warm);
  auto* Machine=Work?Cast<AHWMachine>(Works[Index]):nullptr;
  if(Work&&Step==Start){
   // Empty input inventories hold every later machine at zero progress.
   // Release one real charge only after the camera has settled.
   if(!Machine||Machine->GetCurrentRecipe().Get()!=Items[Index].Demo){
    UE_LOG(LogHighwater,Error,TEXT("QA film wrong work recipe %d"),Index);
    FPlatformMisc::RequestExit(false);return;
   }
   HWFeed(Machine);
   if(!Machine->IsProducing()){
    if(++PreRoll<180)return;
    UE_LOG(LogHighwater,Error,TEXT("QA film no work production %d"),Index);
    FPlatformMisc::RequestExit(false);return;
   }
  }
  if(!Work&&Step==Start&&PreRoll<120&&(!Works[Index]->IsProducing()||!Stock[Index]||!Stock[Index]->IsProducing())){++PreRoll;return;}
  PreRoll=0;
  if(Machine&&Step>=Start&&Step<Start+Duration){
   // Hide only the local camera operator's selection highlight.
   if(auto* Viewer=Cast<AFGCharacterPlayer>(W->GetFirstPlayerController()->GetPawn()))
    if(auto* Outline=Viewer->GetOutline())Outline->HideOutline(Machine);
   const int32 T=Step-Start;
   const double U=Machine->GetProductionProgress();
   const bool Finished=PreviousProgress>.65&&U<.35;
   if(Finished)++Wraps;
   if(T%30==0||Finished||T==Duration-1){
    UE_LOG(LogHighwater,Display,TEXT("QA film work id=%02d recipe=%s frame=%d producing=%d progress=%.5f cycle=%.3f wraps=%d"),
     Index,*GetNameSafe(Machine->GetCurrentRecipe().Get()),T,int32(Machine->IsProducing()),U,Machine->GetProductionCycleTime(),Wraps);
    if((!T||Finished||T==Duration-1)&&Machine->GetOutputInventory()&&Machine->GetCurrentRecipe()){
     const auto* Plan=Machine->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
     for(const auto& K:Plan->GetProducts()){
      UE_LOG(LogHighwater,Display,TEXT("QA film product id=%02d frame=%d item=%s stored=%d batch=%d"),
       Index,T,*GetNameSafe(K.ItemClass.Get()),Machine->GetOutputInventory()->GetNumItems(K.ItemClass),K.Amount);
     }
    }
    if(T>0&&T%30==0&&Seconds>Items[Index].CraftSeconds)HWFeed(Machine);
   }
   PreviousProgress=U;
   if(T==Duration-1&&Wraps==0&&Duration<Planned+90&&Planned>17)++Duration;
  }
  if(Step==Start||Step==Start+Duration-1){
   auto* P=Works[Index];auto* S=Stock[Index];
   const auto* PC=W->GetFirstPlayerController();
   auto* D=P->FindComponentByClass<UHWDrive>();
   UE_LOG(LogHighwater,Display,TEXT("QA film state %02d t=%d high=%d stock=%d clock=%.4f speed=%.4f view=%s camera=%s"),Index,Step-Start,int32(P&&P->IsProducing()),int32(S&&S->IsProducing()),D?D->Phase:-1.,D?D->Speed:-1.,*GetNameSafe(PC->GetViewTarget()),*PC->PlayerCameraManager->GetCameraLocation().ToString());
  }
  if(Step>=Start&&Step<Start+Duration){
   OwnLive+=int32(Works[Index]&&Works[Index]->IsProducing());
   OtherLive+=int32(Stock[Index]&&Stock[Index]->IsProducing());
   const FString Tag=FString::Printf(TEXT("%02d-%s"),Index,Items[Index].Name);
   HWFrame(HWDirect?Tag+FString::Printf(TEXT("-%04d"),Step-Start):Tag);
  }
  if(++Step>=Start+Duration+2){
   UE_LOG(LogHighwater,Display,TEXT("QA film recorded id=%02d model=%s vanilla=%s frames=%d high=%d stock=%d"),Index,Items[Index].Name,Work?TEXT("None"):*HWStockLabel(Index),Duration,OwnLive,OtherLive);
   if(Work&&!Wraps&&Planned>17)UE_LOG(LogHighwater,Error,TEXT("QA film missing recipe wrap id=%02d"),Index);
   Step=0;++Index;
   if(Work&&FParse::Param(FCommandLine::Get(),TEXT("HWDetail"))){
    while(Index<=Last&&Index!=6&&Index!=8&&Index!=12&&Index!=15&&Index!=16)++Index;
   }
  }
 }
};
static void HWNextFrame(UWorld* W,TSharedPtr<FHWFilm> Run)
{
 Run->Tick(W);
 if(Run->Delay<10)W->GetTimerManager().SetTimerForNextTick(FTimerDelegate::CreateWeakLambda(W,[W,Run](){ HWNextFrame(W,Run); }));
}
static void HWViewLab(UWorld* W)
{
 if(W->GetNetMode()!=NM_Standalone||!FParse::Param(FCommandLine::Get(),TEXT("RenderOffScreen"))||!FParse::Param(FCommandLine::Get(),TEXT("nosound")))return;
 auto* PC=W->GetFirstPlayerController();auto* Pioneer=PC?Cast<AFGCharacterPlayer>(PC->GetPawn()):nullptr;
 if(!Pioneer){UE_LOG(LogHighwater,Error,TEXT("QA film missing player"));FPlatformMisc::RequestExit(false);return;}
 if(PC->GetHUD())PC->GetHUD()->bShowHUD=false;
 if(auto* Sun=AFGTimeOfDaySubsystem::Get(W)){Sun->SetDaySeconds(49300.f);Sun->SetTimeSpeedMultiplier(0.f);}
 FString Name;
 FParse::Value(FCommandLine::Get(),TEXT("HWRun="),Name);
 HWFilmPath=FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()/TEXT("../Frames")/FPaths::MakeValidFileName(Name));
 HWDirect=FParse::Param(FCommandLine::Get(),TEXT("HWDirect"));
 const bool Compact=FParse::Param(FCommandLine::Get(),TEXT("HWWork"));
 if(!HWDirect)UGameViewportClient::OnScreenshotCaptured().AddLambda([Compact](int32 X,int32 Y,const TArray<FColor>& Pixels){
  if(HWFrameFile.IsEmpty())return;
  // Omit the unused alpha plane for the 1080p production films.
  static TArray<uint8> Packed;
  if(Compact){
   Packed.SetNumUninitialized(3*Pixels.Num());
   for(int32 I=0;I<Pixels.Num();I++){
    const auto& P=Pixels[I];Packed[3*I]=P.B;Packed[3*I+1]=P.G;Packed[3*I+2]=P.R;
   }
  }
  const auto Data=TArrayView64<const uint8>(Compact?Packed.GetData():reinterpret_cast<const uint8*>(Pixels.GetData()),int64(Pixels.Num())*(Compact?3:4));
  const bool OK=FFileHelper::SaveArrayToFile(Data,*(HWFrameFile+(Compact?TEXT(".bgr"):TEXT(".bgra"))),&IFileManager::Get(),FILEWRITE_Append);
  if(!OK||HWFrameTotal%30==0)UE_LOG(LogHighwater,Display,TEXT("QA film frame %d %dx%d OK=%d %s"),HWFrameTotal,X,Y,int32(OK),*HWFrameFile);
  if(OK)++HWFrameTotal;
 });
 auto L=MakeShared<FHWFilm>();L->Items=HWCompareList();
 const bool Walk=FParse::Param(FCommandLine::Get(),TEXT("HighwaterWalk"));
 FParse::Value(FCommandLine::Get(),TEXT("HWFirst="),L->First);
 FParse::Value(FCommandLine::Get(),TEXT("HWLast="),L->Last);
 int32 Sec=5;FParse::Value(FCommandLine::Get(),TEXT("HWSeconds="),Sec);
 L->Work=!Walk&&FParse::Param(FCommandLine::Get(),TEXT("HWWork"));
 if(L->Work&&(L->First<0||L->Last>16||L->Last<L->First)){FPlatformMisc::RequestExit(false);return;}
 L->Video=L->Work||FParse::Param(FCommandLine::Get(),TEXT("HWFilm"));
 L->Seconds=Sec;
 L->Warm=L->Video?48:32;
 if(Walk){L->First=0;L->Last=18;}
 L->Index=L->First;
 L->Works.SetNumZeroed(19);L->Stock.SetNumZeroed(19);L->Centres.SetNumZeroed(19);
 auto* Tile=LoadClass<AFGBuildable>(nullptr,TEXT("/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x1_01.Build_Foundation_8x1_01_C"));
 auto* TilePlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Foundations/Recipe_Foundation_8x1_01.Recipe_Foundation_8x1_01_C"));
 if(FParse::Param(FCommandLine::Get(),TEXT("HWBelts"))){HWConveyorLab(W,PC,Tile,TilePlan);return;}
 if(FParse::Param(FCommandLine::Get(),TEXT("HWParts"))){
  struct FItemView {UClass* Type; const TCHAR* Key;};
  const FItemView List[]={
/*PARTS*/
  };
  const FVector Base(-49200.,226800.,5670.);
  auto* Ref=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Resource/Parts/IronPlate/Desc_IronPlate.Desc_IronPlate_C"));
  if(!Ref){UE_LOG(LogHighwater,Error,TEXT("Missing comparison plate"));FPlatformMisc::RequestExit(false);return;}
  int32 Loaded=0;
  constexpr int32 TrayCount=UE_ARRAY_COUNT(List)/4;
  static_assert(UE_ARRAY_COUNT(List)%4==0);
  for(int32 I=0;I<TrayCount;++I){
   const FVector Row=Base+FVector(850*(I%5),850*(I/5),0);
   if(!HWLabBuild(W,Tile,TilePlan,Row+FVector(0,0,-50)))continue;
   for(int32 J=0;J<5;++J){
    UClass* Kind=J==0?Ref:List[I*4+J-1].Type;
    auto* Mesh=UFGItemDescriptor::GetItemMesh(Kind);
    if(!Mesh||(J&&Mesh->GetName()!=List[I*4+J-1].Key)){
     UE_LOG(LogHighwater,Error,TEXT("QA item mapping %s"),*GetNameSafe(Kind));continue;
    }
    auto* Piece=W->SpawnActor<AStaticMeshActor>();
    Piece->SetMobility(EComponentMobility::Movable);
    auto* Shape=Piece->GetStaticMeshComponent();
    Shape->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Shape->SetStaticMesh(Mesh);
    const auto Box=Mesh->GetBoundingBox();
    const FRotator Facing(0,J?143.:180.,0);
    const auto Middle=Box.GetCenter();
    Piece->SetActorLocationAndRotation(Row+FVector((J-2)*129.,0,.4)-Facing.RotateVector(FVector(Middle.X,Middle.Y,Box.Min.Z)),Facing);
    UE_LOG(LogHighwater,Display,TEXT("QA part row=%d slot=%d mesh=%s size=%s"),I,J,*Mesh->GetName(),*Box.GetSize().ToString());
    Loaded+=int32(J>0);
   }
  }
  UE_LOG(LogHighwater,Display,TEXT("QA parts loaded=%d/%d"),Loaded,4*TrayCount);
  auto* Camera=W->SpawnActor<ACameraActor>();
  Camera->GetCameraComponent()->SetConstraintAspectRatio(false);
  Camera->GetCameraComponent()->SetFieldOfView(45.f);
  PC->bAutoManageActiveCameraTarget=false;
  FTimerHandle Timer;
  W->GetTimerManager().SetTimer(Timer,FTimerDelegate::CreateWeakLambda(W,[Base,Camera,PC,N=0,PreRoll=7]()mutable{
   const int32 Row=N/2;
   if(Row>=TrayCount){
    UE_LOG(LogHighwater,Display,TEXT("QA film complete %d frames"),HWFrameTotal);
    FPlatformMisc::RequestExit(false);return;
   }
   if((N++%2)==0){
    const FVector Centre=Base+FVector(850*(Row%5),850*(Row/5),33.);
    const FVector Eye=Centre+FVector(0,703,507);
    Camera->SetActorLocationAndRotation(Eye,(Centre-Eye).Rotation());
    PC->SetViewTarget(Camera);
    // Wait on the first foundation for the full-resolution material to stream.
    if(Row==0&&PreRoll>0){--PreRoll;--N;}
   }else HWFrame(FString::Printf(TEXT("Tray-%02d"),Row));
  }),.72f,true,5.f);
  return;
 }
 int32 Floors=0;
 for(int32 I=L->First;I<=L->Last;++I){
  const auto& P=L->Items[I];
  if(Walk&&P.Y<1600)continue;
  const int32 J=I-L->First;
  const bool Single=L->First==L->Last;
  const FVector C=Walk?FVector(-49200,231600,1550)+FVector((J%5-2)*5600,(J/5-1)*6400,0):
    FVector(-49200.+(Single?0:I-9)*8800.,226800.,5700.);
  L->Centres[I]=C;
  const FVector Own=C+FVector(Walk||L->Work?0:-P.L*.5-270.,0,0);
  const FVector Reference=C+FVector(double(HWStockLength(I))*.5+270.,0,0);
  const int32 TilesX=Walk?P.L/1600+1:5;
  const int32 TilesY=Walk?P.Y/1600+1:4;
  for(int32 X=-TilesX;X<=TilesX;++X)for(int32 Y=-TilesY;Y<=(Walk?1:TilesY);++Y)
   if(HWLabBuild(W,Tile,TilePlan,C+FVector(800*X,800*Y,-50)))++Floors;
  auto* Plant=Cast<AFGBuildableFactory>(HWLabBuild(W,P.Maker,P.Build,Own,Walk?0.:180.));
  if(!Plant){UE_LOG(LogHighwater,Error,TEXT("QA film missing plant %s"),P.Name);FPlatformMisc::RequestExit(false);return;}
  if(auto* Maker=Cast<AHWMachine>(Plant)){Maker->SetRecipe(L->Work?P.Demo:P.Job);if(!L->Work)HWFeed(Maker);}
  L->Works[I]=Plant;HWConnection(W,Plant,I>=17);
  if(!Walk&&!L->Work){
   auto* Stock=HWStockMachine(W,I,Reference);L->Stock[I]=Stock;
   HWConnection(W,Stock,I>=17);
  }
 }
 UE_LOG(LogHighwater,Display,TEXT("QA film stage %d..%d floors=%d folder=%s"),L->First,L->Last,Floors,*HWFilmPath);
 FTimerHandle Feed,Begin;
 W->GetTimerManager().SetTimer(Feed,FTimerDelegate::CreateWeakLambda(W,[L](){
  if(!L->Work)for(auto* A:L->Works)if(auto* Plant=Cast<AHWMachine>(A))HWFeed(Plant);
 }),2.f,true);
 W->GetTimerManager().SetTimer(Begin,FTimerDelegate::CreateWeakLambda(W,[W,L,Pioneer,Walk](){
  FApp::SetFixedDeltaTime(1./30.);
  FApp::SetUseFixedTimeStep(true);
  if(Walk)HWStartWalk(W,Pioneer,L->Works,[W](){
   FTimerHandle Stop;
   W->GetTimerManager().SetTimer(Stop,FTimerDelegate::CreateWeakLambda(W,[](){
    UE_LOG(LogHighwater,Display,TEXT("QA film complete %d frames"),HWFrameTotal); FPlatformMisc::RequestExit(false);
   }),.6f,false);
  });
  else HWNextFrame(W,L);
 }),3.f,false);
}
