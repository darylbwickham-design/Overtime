// Check the actual placement actor, separately from the finished machine.
// This fixture is compiled only into the disposable build in HWPlay.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterPreviews")))
{
 auto* Player=Cast<AFGCharacterPlayer>(W->GetFirstPlayerController()->GetPawn());
 auto* Settings=UFGFactorySettings::Get();
 if(!Player||!Player->GetBuildGun()||!Settings){PortFailure(TEXT("missing preview context"));return;}
 auto Flags=[](const AFGBuildableHologram* H){
  return FString::Printf(TEXT("%s belt=%d/%d pipe=%d/%d"),*H->GetClass()->GetName(),
   int32(H->ShouldUseConveyorConnectionFrameMesh()),int32(H->ShouldUseConveyorConnectionArrowMesh()),
   int32(H->ShouldUsePipeConnectionFrameMesh()),int32(H->ShouldUsePipeConnectionArrowMesh()));
 };
 UE_LOG(LogHighwater,Display,TEXT("QA previews baseline %s vs %s"),*Flags(GetDefault<AFGGenericBuildableHologram>()),*Flags(GetDefault<AFGFactoryHologram>()));
 int32 Sites=0,WrongSites=0,Probe=0,Scans=0,Stale=0,Sampled=0;
 TSet<UClass*> Seen;
 for(TActorIterator<AFGResourceNode> It(W);It;++It){
  auto* Kind=It->GetResourceClass().Get();if(!Kind)continue;
  if(Kind->IsChildOf(UHWSeam::StaticClass())){
   ++Sites;Seen.Add(Kind);
   if(It->CanPlaceResourceExtractor()&&It->GetResourceAmount()==RA_Infinite&&!It->IsOccupied()&&Probe<10){++Probe;Sampled+=It->ExtractResource(1)==1;}
  }else if(Kind->GetName().StartsWith(TEXT("Desc_Ore"))||Kind->GetName()==TEXT("Desc_Stone_C")||Kind->GetName()==TEXT("Desc_Coal_C"))++WrongSites;
 }
 if(auto* U=AFGUnlockSubsystem::Get(W))for(auto Pair:U->GetScannableResourcePairs()){
  auto* K=Pair.ResourceDescriptor.Get();if(!K)continue;
  if(K->IsChildOf(UHWSeam::StaticClass()))++Scans;else if(K->GetName().StartsWith(TEXT("Desc_Ore"))||K->GetName()==TEXT("Desc_Stone_C"))++Stale;
 }
 UE_LOG(LogHighwater,Display,TEXT("QA geology sites=%d types=%d unconverted=%d extracted=%d/%d scanner=%d stale=%d"),Sites,Seen.Num(),WrongSites,Sampled,Probe,Scans,Stale);
 double BeltInset=100.,PipeInset=100.;
 int32 Tested=0,Errors=0,BeltArrows=0,PipeArrows=0;
 auto Inspect=[&](UClass* Recipe,int32 InB,int32 OutB,int32 InP,int32 OutP,bool Reference,double Length=0){
  const FVector Spot=Start+FVector(4000,0,4000);
  auto* H=Cast<AFGBuildableHologram>(AFGHologram::SpawnHologramFromRecipe(Recipe,Player->GetBuildGun(),Spot,Player));
  if(!H){UE_LOG(LogHighwater,Error,TEXT("QA previews spawn %s"),*GetNameSafe(Recipe));++Errors;return;}
  H->SetActorHiddenInGame(false);
  int32 Frames[2]={},Arrows[2]={},Inputs[2]={},Outputs[2]={};
  int32 Hidden=0;
  TSet<USceneComponent*> Marked;
  TInlineComponentArray<UStaticMeshComponent*> Parts(H);
  if(Reference||Tested==0){
   UE_LOG(LogHighwater,Display,TEXT("QA preview parts=%d root=%s"),Parts.Num(),*GetNameSafe(H->GetRootComponent()));
   for(auto* P:Parts)UE_LOG(LogHighwater,Display,TEXT("QA preview part %s mesh=%s"),*P->GetName(),*GetNameSafe(P->GetStaticMesh().Get()));
  }
  for(auto* Part:Parts){
   UStaticMesh* Mesh=Part->GetStaticMesh();
   if(!Mesh)continue;
   // Both types can share the same arrow asset. Its parent determines the port.
   auto* Parent=Part->GetAttachParent();
   const bool Pipe=IsValid(Parent)&&Parent->IsA<UFGPipeConnectionComponentBase>();
   const bool Arrow=Mesh==Settings->mDefaultConveyorConnectionArrowMesh||Mesh==Settings->mDefaultPipeConnectionArrowMesh;
   if(!Arrow&&Mesh!=Settings->mDefaultConveyorConnectionFrameMesh&&Mesh!=Settings->mDefaultPipeConnectionFrameMesh)continue;
   const int32 K=Pipe?1:0;
   if(Arrow){
    if(!Parent||!Parent->IsRegistered()||Marked.Contains(Parent))++Errors;
    Marked.Add(Parent);
    if(!Reference&&Parent){
     const bool Out=Parent->GetRelativeLocation().X>0;
     if(!Part->ComponentHasTag(Out?AFGBuildableHologram::mOutputConnectionMeshTag:AFGBuildableHologram::mInputConnectionMeshTag))++Errors;
     const auto* Pin=Cast<USceneComponent>(H->GetBuildClass()->GetDefaultObject()->GetDefaultSubobjectByName(Parent->GetFName()));
     if(!Pin||!Pin->GetRelativeTransform().Equals(Parent->GetRelativeTransform(),.01))++Errors;
    }
    ++Arrows[K];
    Inputs[K]+=Part->ComponentHasTag(AFGBuildableHologram::mInputConnectionMeshTag);
    Outputs[K]+=Part->ComponentHasTag(AFGBuildableHologram::mOutputConnectionMeshTag);
   }else{
    ++Frames[K];
    if(!Reference&&Parent){
     const FBox Bounds=Mesh->GetBoundingBox().TransformBy(Part->GetComponentTransform().GetRelativeTransform(H->GetActorTransform()));
     const double Recess=Length*.5-(Pipe?6.:5.)-FMath::Max(FMath::Abs(Bounds.Max.X),FMath::Abs(Bounds.Min.X));
     const double Offset=FMath::Abs(Bounds.GetCenter().Y-Parent->GetRelativeLocation().Y);
     const double Height=FMath::Abs(Bounds.GetCenter().Z-(Pipe?180.:172.384));
     if(Pipe)PipeInset=FMath::Min(PipeInset,Recess);else BeltInset=FMath::Min(BeltInset,Recess);
     if(Recess<7.95||Recess>10.||Offset>1.1||Height>1.1||Bounds.GetExtent().Y>(Pipe?112.1:95.8))++Errors;
    }
   }
   if(!Part->IsRegistered()||!Part->IsVisible()||Part->bHiddenInGame)++Hidden;
   if(Reference||Tested==0||Recipe==UHWPlaceMixer::StaticClass()){
    const FBox Real=Mesh->GetBoundingBox().TransformBy(Part->GetComponentTransform().GetRelativeTransform(H->GetActorTransform()));
    UE_LOG(LogHighwater,Display,TEXT("Preview shape %s parent=%s bounds=%s relative=%s scale=%s"),*Mesh->GetName(),*GetNameSafe(Parent),*Real.ToString(),*Part->GetRelativeLocation().ToString(),*Part->GetRelativeScale3D().ToString());
    UE_LOG(LogHighwater,Display,TEXT("QA marker %s parent=%s pos=%s rot=%s mat=%s tags=%d/%d"),
     *Mesh->GetName(),*GetNameSafe(Part->GetAttachParent()),*H->GetActorTransform().InverseTransformPosition(Part->GetComponentLocation()).ToString(),
     *Part->GetRelativeRotation().ToString(),*GetNameSafe(Part->GetMaterial(0)),Inputs[K],Outputs[K]);
   }
  }
  UE_LOG(LogHighwater,Display,TEXT("QA preview %s %s ports=%d/%d frames=%d/%d arrows=%d/%d in=%d/%d out=%d/%d hidden=%d"),
   *Recipe->GetName(),*Flags(H),H->GetCachedFactoryConnectionComponents().Num(),H->GetCachedPipeConnectionComponents().Num(),
   Frames[0],Frames[1],Arrows[0],Arrows[1],Inputs[0],Inputs[1],Outputs[0],Outputs[1],Hidden);
  if(Reference){
   if(Hidden||Arrows[0]!=2||Inputs[0]!=1||Outputs[0]!=1)++Errors;
  }else{
   ++Tested;BeltArrows+=Arrows[0];PipeArrows+=Arrows[1];
   if(Hidden||Frames[0]!=InB+OutB||Frames[1]!=InP+OutP||Arrows[0]!=InB+OutB||Arrows[1]!=InP+OutP||Inputs[0]!=InB||Outputs[0]!=OutB||Inputs[1]!=InP||Outputs[1]!=OutP||
      H->GetCachedFactoryConnectionComponents().Num()!=InB+OutB||H->GetCachedPipeConnectionComponents().Num()!=InP+OutP)++Errors;
  }
  H->Destroy();
 };
 auto* Vanilla=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConstructorMk1.Recipe_ConstructorMk1_C"));
 if(!Vanilla){PortFailure(TEXT("missing Constructor reference"));return;}
 Inspect(Vanilla,1,1,0,0,true);
 for(const auto& Spec:PortTable)Inspect(Spec.Plan,Spec.InB,Spec.OutB,Spec.InP,Spec.OutP,false,Spec.L);
 if(WrongSites||Stale||!Sites||!Sampled||Probe!=Sampled)++Errors;
 UE_LOG(LogHighwater,Display,TEXT("QA recess belt=%.3f pipe=%.3f cm"),BeltInset,PipeInset);
 UE_LOG(LogHighwater,Display,TEXT("QA previews complete machines=%d belts=%d pipes=%d errors=%d"),Tested,BeltArrows,PipeArrows,Errors);
 FPlatformMisc::RequestExit(false);
 return;
}
