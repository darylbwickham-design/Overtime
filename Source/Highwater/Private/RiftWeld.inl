// Fixed pool of local-space tracers. Each chip keeps the origin of the seam
// when released, so already airborne metal does not follow the moving rig.
void UHighwaterWorld::UpdateWelds(double Now,const FVector* Points,int32 Count,double Size)
{
 constexpr int32 Capacity=192;
 if(Count==0&&HotMetal.IsEmpty())return;
 AActor* Owner=Platform.Get();
 if(!Owner||GetWorld()->GetNetMode()==NM_DedicatedServer)return;
 if(!SiteSpray[0].IsValid()||!SiteSpray[1].IsValid()){
  auto* Mesh=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube.Cube"));
  auto* Paint=LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_Port5Lamp.M_Port5Lamp"));
  if(!Mesh||!Paint)return;
  for(int32 I=0;I<2;++I){
   auto* Batch=NewObject<UInstancedStaticMeshComponent>(Owner,NAME_None,RF_Transient);
   Batch->SetMobility(EComponentMobility::Movable);
   Batch->SetupAttachment(Platform->DeckFrame.Get());
   Batch->SetStaticMesh(Mesh);
   Batch->SetCollisionProfileName(TEXT("NoCollision"));
   Batch->SetCanEverAffectNavigation(false);
   Batch->SetGenerateOverlapEvents(false);
   Batch->SetCastShadow(false);
   Batch->SetVisibility(false);
   auto* Colour=UMaterialInstanceDynamic::Create(Paint,Owner);
   Colour->SetVectorParameterValue(TEXT("Signal"),I?FLinearColor(48.f,8.1f,.35f):FLinearColor(86.f,75.f,53.f));
   Batch->SetMaterial(0,Colour);
   Batch->RegisterComponent();
   SiteSpray[I]=Batch;
  }
  auto* Arc=NewObject<UPointLightComponent>(Owner,NAME_None,RF_Transient);
  Arc->SetupAttachment(Platform->DeckFrame.Get());
  Arc->SetCastShadows(false);
  Arc->SetIntensity(0.f);
  Arc->SetLightColor(FLinearColor(1.f,.57f,.21f));
  Arc->RegisterComponent();
  WeldLight=Arc;
  HotMetal.Reset();WeldCursor=0;LastWeld=-100.;
  UE_LOG(LogHighwater,Display,TEXT("Outpost fabrication emitters ready"));
 }
 if(Count&&Now-LastWeld>=.039){
  LastWeld=Now;
  if(HotMetal.IsEmpty())HotMetal.SetNum(Capacity);
  FRandomStream Jet(FMath::FloorToInt(Now*1000.)+17*WeldCursor);
  for(int32 I=0;I<Count;++I){
   const FVector Out=FVector(Points[I].X,Points[I].Y,0.).GetSafeNormal();
   const FVector Side=FVector::CrossProduct(FVector::UpVector,Out);
   // Keep the spray near the travelling arc. Eight batches of 24 tracers
   // fit in the pool for the full 0.28 s cooling time.
   const int Spray=FMath::Min(3,24/Count+(I<24%Count?1:0));
   for(int32 J=0;J<Spray;++J){
    auto& Ember=HotMetal[WeldCursor];
    WeldCursor=(WeldCursor+1)%Capacity;
    Ember.Origin=Points[I];
    Ember.Birth=Now;
    Ember.Width=float(Size)*Jet.FRandRange(1.32f,2.34f);
    Ember.Velocity=(Out*Jet.FRandRange(62.f,196.f)+Side*Jet.FRandRange(-135.f,135.f)+
     FVector::UpVector*(J==2?Jet.FRandRange(-155.f,-84.f):Jet.FRandRange(-60.f,155.f)))*FMath::Pow(Size,.71);
   }
  }
 }
 if(auto* Arc=WeldLight.Get()){
  if(Count){
   Arc->SetRelativeLocation(Points[0]);
   Arc->SetAttenuationRadius(float(226.*Size));
  }
  Arc->SetIntensity(Count?float((9100.+4330.*FMath::Sin(Now*113.))*Size*Size):0.f);
 }
 TArray<FTransform> Sparks;
 Sparks.Reserve(Capacity);
 for(auto& Ember:HotMetal){
  const double Age=Now-Ember.Birth;
  if(Age<0.||Age>=.28)continue;
  const FVector At=Ember.Origin+Ember.Velocity*Age-FVector(0,0,490.*Age*Age);
  if(At.Z<27.)continue;
  const FVector V=Ember.Velocity-FVector(0,0,980.*Age);
  const double W=Ember.Width*(1.-Age/.28);
  Sparks.Emplace(FQuat::FindBetweenNormals(FVector::ForwardVector,V.GetSafeNormal()),At,
   FVector(FMath::Max(1.,V.Size()*.045)*(1.-Age/.28),W,W)*.01);
 }
 TArray<FTransform> Arcs;
 Arcs.Reserve(24);
 for(int32 I=0;I<Count;++I){
  const double D=Size*(.056+.018*FMath::Sin(Now*83.+I));
  Arcs.Emplace(FQuat::Identity,Points[I],FVector(D,D,D*.86));
 }
 auto Draw=[&](int32 Index,TArray<FTransform>& Instances,int32 Slots){
  auto* Batch=SiteSpray[Index].Get();
  if(Instances.IsEmpty()){
   if(Batch->IsVisible())Batch->SetVisibility(false);
   return;
  }
  const FTransform Off(FQuat::Identity,Instances[0].GetLocation(),FVector::ZeroVector);
  while(Instances.Num()<Slots)Instances.Add(Off);
  if(!Batch->GetInstanceCount())Batch->AddInstances(Instances,false,false,false);
  else Batch->BatchUpdateInstancesTransforms(0,Instances,false,true,true);
  if(!Batch->IsVisible())Batch->SetVisibility(true);
 };
 Draw(0,Arcs,24);
 Draw(1,Sparks,Capacity);
 if(!Count&&Sparks.IsEmpty())HotMetal.Reset();
}
