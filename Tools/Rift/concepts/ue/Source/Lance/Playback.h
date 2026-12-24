#pragma once
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "CanvasItem.h"
#include "Engine/World.h"
#include "Components/PointLightComponent.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "UnrealClient.h"
#include "Misc/FileHelper.h"
#include "Serialization/MemoryReader.h"
#include "UObject/StrongObjectPtr.h"
#include "Studio.h"
#include "Engine/GameViewportClient.h"
#include "AssetCompilingManager.h"

struct FLanceSample { float Frame,M[13]; };
struct FLancePath { TArray<FLanceSample> Keys; int32 Index=0; };
struct FLanceVertex {float X,Y,Z,NX,NY,NZ,Row,Tint;};
struct FLanceRuntime {
 AActor* Owner;
 float& TimeSec;
 FLanceRuntime(AActor* In,float& Seconds):Owner(In),TimeSec(Seconds){}
 UWorld* GetWorld() const{return Owner->GetWorld();}
 TArray<FLancePath> Bodies;
 TMap<FString,int32> Anchors;
 TArray<float> PoseBuffer;
 TStrongObjectPtr<UTexture2D> Transforms;
 UMaterialInstanceDynamic* Paint=nullptr;
 UProceduralMeshComponent* Skin=nullptr;
 // Lighting is sampled from the same baked tracks as the emitters so
 // a reverse stroke or paused frame never leaves a floating highlight.
 static constexpr int32 SparkCount=440;
 TArray<int32> FieldRows;
 UPointLightComponent* Couplers[4]={};
 UPointLightComponent* Arcs[6]={};
 UPointLightComponent* AddGlow(FLinearColor Colour,float Radius){
  auto* L=NewObject<UPointLightComponent>(Owner);
  L->SetMobility(EComponentMobility::Movable);
  L->SetAbsolute(true,true,true);
  L->SetLightColor(Colour,false);
  L->SetCastShadows(false);
  L->bUseInverseSquaredFalloff=false;
  L->LightFalloffExponent=2.4f;
  L->SetAttenuationRadius(Radius);
  L->SetIntensity(0.f);
  Owner->AddInstanceComponent(L);
  L->RegisterComponent();
  return L;
 }
 void Illuminate(float Seconds){
  int32 N=0;
  for(int32 Row:FieldRows){
   const float* Pos=PoseBuffer.GetData()+16*Row;
   if(Pos[12]>=99900.f||Pos[11]<1200.f)continue;
   const FVector P(Pos[3],Pos[7],Pos[11]);
   // Select the lower pole on each outer bank, separated from the
   // two return circuits. Emit towards the middle of the air gap.
   if(FMath::Abs(P.Z-6118.8)<5.) continue;
   const FVector Centre=P-FVector(Pos[1],Pos[5],Pos[9])*47.;
   bool Nearby=false;
   for(int32 J=0;J<N;J++)
    if(FVector::DistSquared(Couplers[J]->GetComponentLocation(),Centre)<325.*325.)Nearby=true;
   if(Nearby)continue;
   const float Gain=FMath::Clamp(float(P.Z-1300.)/8300.f,0.f,1.f);
   const float Strength=FMath::Clamp(FMath::Abs(Pos[10]),0.f,1.f);
   auto* L=Couplers[N++];
   L->SetWorldLocation(Centre);
   L->SetIntensity(Strength*(1.5f+5.65f*Gain)*(1.f+.086f*FMath::Sin(Seconds*6.2f+float(N))));
   if(N==4)break;
  }
  for(;N<4;N++) Couplers[N]->SetIntensity(0.f);
  N=0;
  for(int32 K=Bodies.Num()-SparkCount-1;K<Bodies.Num()-1 && N<6;K+=10){
   const float* M=PoseBuffer.GetData()+16*K;
   if(M[12]>=99900.f)continue;
   auto* L=Arcs[N++];
   const FVector P(M[3],M[7],M[11]);
   L->SetWorldLocation(P+FVector(P.X,P.Y,0.).GetSafeNormal()*13.);
   L->SetIntensity(4.2f+2.7f*FMath::Sin(Seconds*72.f+float(K)));
  }
  for(;N<6;N++) Arcs[N]->SetIntensity(0.f);
 }
 int32 Rate=30;
 float LastSeconds=-100;
 bool Testing=false;
 int32 NextShot=0,Wait=0;
 double MeasureStart=0;
 int32 MeasureFrames=0;
 TArray<FString> List;
 FString Folder;
 FVector Point(FString Name) const{
  int32 Base=Anchors.FindRef(Name)*16;
  return FVector(PoseBuffer[Base+3],PoseBuffer[Base+7],PoseBuffer[Base+11]);
 }
 #include "LancePilot.inl"
 #include "Capture.inl"
 void Load(){
  Folder=FPaths::ProjectSavedDir()/TEXT("Review");
  Testing=FParse::Param(FCommandLine::Get(),TEXT("LanceReview"));
  if(Testing){
   IFileManager::Get().MakeDirectory(*Folder,true);
   FFileHelper::LoadFileToStringArray(List,*(FPaths::ProjectDir()/TEXT("shots.txt")));
   PilotHUD=false;
  }
  TArray<uint8> Bytes;
  if(!FFileHelper::LoadFileToArray(Bytes,*(FPaths::ProjectContentDir()/TEXT("Lance.bin"))))
   UE_LOG(LogTemp,Fatal,TEXT("Missing Lance.bin"));
  FMemoryReader Reader(Bytes);
  int32 Magic=0,Slots=0,Count=0;
  Reader<<Magic<<Rate<<Slots<<Count;
  check((Magic==0x52494633 || Magic==0x52494634) && Slots<=8192);
  for(int32 K=0;K<9;++K){
   int32 Address;Reader<<Address;
   Anchors.Add(K<5?FString::Printf(TEXT("Lift%d"),K):FString::Printf(TEXT("Socket%d"),K-5),Address);
  }
  if(Magic==0x52494634)for(int32 K=0;K<8;++K){
   int32 Address;Reader<<Address;
   check(Address>=0 && Address<Slots);
   Anchors.Add(FString::Printf(TEXT("Sphere%d"),K),Address);
  }
  FColor Pigments[20];
  for(int32 K=0;K<20;++K){
   float R,G,B;Reader<<R<<G<<B;
   Pigments[K]=FLinearColor(R,G,B).ToFColor(false);
   Pigments[K].A=uint8(K);
  }
  PoseBuffer.SetNumZeroed(1024*32*4);
  UTexture2D* Tex=UTexture2D::CreateTransient(1024,32,PF_A32B32G32R32F);
  Transforms.Reset(Tex);
  Tex->SRGB=false;Tex->Filter=TF_Nearest;Tex->NeverStream=true;Tex->UpdateResource();
  auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Lance/M_Lance.M_Lance"));
  check(Base);
  Paint=UMaterialInstanceDynamic::Create(Base,Owner);
  Paint->SetTextureParameterValue(TEXT("RigTex"),Tex);
  Skin=NewObject<UProceduralMeshComponent>(Owner);
  Owner->AddInstanceComponent(Skin);
  Skin->SetMobility(EComponentMobility::Movable);
  Skin->SetCollisionEnabled(ECollisionEnabled::NoCollision);
  Skin->SetCanEverAffectNavigation(false);
  Skin->bUseComplexAsSimpleCollision=false;
  FProcMeshSection Groups[4];
  for(int32 C=0;C<Count;++C){
   int32 N,M,Zone;Reader<<N<<M<<Zone;
   auto& Group=Groups[FMath::Clamp(Zone-4,0,3)];
   const int32 First=Group.ProcVertexBuffer.AddDefaulted(N);
   const auto* Vertices=(const FLanceVertex*)(Bytes.GetData()+Reader.Tell());
   Reader.Seek(Reader.Tell()+N*sizeof(FLanceVertex));
   for(int32 I=0;I<N;++I){
    auto& D=Group.ProcVertexBuffer[First+I];
    const auto& V=Vertices[I];
    if(V.Tint==19.f && FMath::Abs(V.Z)<8.f && V.Y<0.f && V.Y>-92.f)
     FieldRows.AddUnique(int32(V.Row));
    D.Position=FVector(V.X,V.Y,V.Z);
    D.Normal=FVector::UpVector;
    D.Tangent=FProcMeshTangent(1.,0.,0.);
    D.Color=Pigments[int32(V.Tint)];
    D.UV0=FVector2D(int32(V.Row)%256,int32(V.Row)/256);
    D.UV1=FVector2D(V.NX,V.NY);D.UV2=FVector2D(V.NZ,0);
   }
   const int32 Start=Group.ProcIndexBuffer.AddUninitialized(M);
   Reader.Serialize(Group.ProcIndexBuffer.GetData()+Start,M*sizeof(uint32));
   for(int32 I=0;I<M;++I)Group.ProcIndexBuffer[Start+I]+=First;
  }
  for(int32 K=0;K<4;++K){
   auto& Group=Groups[K];
   Group.SectionLocalBox=FBox(FVector(-8500,-8500,-1400),FVector(8500,8500,40000));
   Group.bEnableCollision=false;
   Skin->SetMaterial(K,Paint);
   Skin->SetProcMeshSection(K,Group);
   Group.Reset();
  }
  Bodies.SetNum(Slots);
  for(auto& Track:Bodies){
   int32 N;Reader<<N;
   check(N>0&&N<20000);
   Track.Keys.SetNumUninitialized(N);
   Reader.Serialize(Track.Keys.GetData(),N*sizeof(FLanceSample));
  }
  check(Reader.AtEnd());
  Skin->RegisterComponent();
  LightStudio(Owner);
  for(auto& L:Couplers)L=AddGlow(FLinearColor(.014f,.50f,1.f),490.f);
  for(auto& L:Arcs)L=AddGlow(FLinearColor(1.f,.39f,.076f),128.f);
  FAssetCompilingManager::Get().FinishAllCompilation();
  UE_LOG(LogTemp,Display,TEXT("Lance rig ready: %d pivots at %d Hz"),Slots,Rate);
 }
 void Apply(float Seconds){
  if(Seconds==LastSeconds)return;
  const float Frame=Seconds*Rate;
  for(int32 K=0;K<Bodies.Num();++K){
   FLancePath& Track=Bodies[K];
   const auto& Keys=Track.Keys;
   int32& Id=Track.Index;
   while(Id>0&&Keys[Id].Frame>Frame)--Id;
   while(Id+1<Keys.Num()&&Keys[Id+1].Frame<=Frame)++Id;
   const auto& A=Keys[Id];
   const auto& B=Keys[FMath::Min(Id+1,Keys.Num()-1)];
   float* Out=PoseBuffer.GetData()+16*K;
   if(A.Frame==B.Frame||FMath::Abs(A.M[12]-B.M[12])>400.f){
    FMemory::Memcpy(Out,A.M,sizeof(A.M));continue;
   }
   const float Alpha=(Frame-A.Frame)/(B.Frame-A.Frame);
   float BasisChange=0;
   for(int32 I=0;I<13;++I){
    const float Change=B.M[I]-A.M[I];
    Out[I]=A.M[I]+Change*Alpha;
    if(I<12 && I%4!=3) BasisChange+=Change*Change;
   }
   // Fast guide rollers can rotate nearly a quarter turn in one 30 Hz
   // interval. Matrix interpolation by itself would squash their teeth.
   if(BasisChange>.00008f&&Alpha>0.f&&Alpha<1.f&&K<Bodies.Num()-SparkCount-1){
    const auto Extract=[](const float* Data){
     FMatrix Matrix=FMatrix::Identity;
     for(int32 I=0;I<3;++I)for(int32 J=0;J<3;++J)Matrix.M[J][I]=Data[4*I+J];
     return FTransform(Matrix);
    };
    const FTransform Start=Extract(A.M),End=Extract(B.M);
    const FQuat R=FQuat::Slerp(Start.GetRotation(),End.GetRotation(),Alpha);
    const FVector S=FMath::Lerp(Start.GetScale3D(),End.GetScale3D(),Alpha);
    const FMatrix Result=FTransform(R,FVector::ZeroVector,S).ToMatrixWithScale();
    for(int32 I=0;I<3;++I)for(int32 J=0;J<3;++J)Out[4*I+J]=float(Result.M[J][I]);
   }
  }
  for(int32 I=1;I<=3;++I)if((LastSeconds>PilotEnd(I+4)+4)!=(Seconds>PilotEnd(I+4)+4)||LastSeconds<0)
   Skin->SetMeshSectionVisible(I,Seconds>PilotEnd(I+4)+4);
  Illuminate(Seconds);
  const float Shot=Seconds-242.f;
  const float Glow=PilotEase(Shot,0,2.84f)*(1-PilotEase(Shot,3,4.9f));
  Paint->SetScalarParameterValue(TEXT("Energy"),Glow*2.f);
  const int32 ByteCount=PoseBuffer.Num()*sizeof(float);
  uint8* Values=(uint8*)FMemory::Malloc(ByteCount);
  FMemory::Memcpy(Values,PoseBuffer.GetData(),ByteCount);
  Transforms->UpdateTextureRegions(0,1,new FUpdateTextureRegion2D(0,0,0,0,1024,32),1024*16,16,Values,
    [](uint8* Ptr,const FUpdateTextureRegion2D* Regions){FMemory::Free(Ptr);delete Regions;});
  LastSeconds=Seconds;
 }
 void Review(){
  if(Wait++<8)return;
  if(NextShot<List.Num()){
   if(Wait==9){
    TArray<FString> Args;List[NextShot].ParseIntoArrayWS(Args);
    if(Args.Num()<4){++NextShot;Wait=0;return;}
    Seek(FCString::Atoi(*Args[1]),FCString::Atof(*Args[2]),FCString::Atoi(*Args[3]));
    PilotHUD=Args[0].Contains(TEXT("HUD"));
    if(Args.Num()>4)PilotYaw=FCString::Atof(*Args[4]);
    if(Args.Num()>5)PilotPitch=FCString::Atof(*Args[5]);
    if(Args.Num()>6)PilotZoom=FCString::Atof(*Args[6]);
   }
   if(Wait>18&&!FScreenshotRequest::IsScreenshotRequested()){
    TArray<FString> Args;List[NextShot].ParseIntoArrayWS(Args);
    const FString File=Folder/(Args[0]+TEXT(".png"));
    FScreenshotRequest::RequestScreenshot(File,false,false);
    UE_LOG(LogTemp,Display,TEXT("Lance still %s"),*File);
    ++NextShot;Wait=0;
   }
  }else{
   if(!MeasureFrames){Seek(8,.69f,0);MeasureStart=FPlatformTime::Seconds();}
   TimeSec+=1.f/60;
   if(++MeasureFrames==130){
    UE_LOG(LogTemp,Display,TEXT("Lance benchmark %.1f fps"),130./(FPlatformTime::Seconds()-MeasureStart));
    FPlatformMisc::RequestExit(false);
   }
  }
 }
};
