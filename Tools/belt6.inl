// Fixture only. A separate fresh HWPlay lab world hosts the test. One end
// of each independent 10 m run stays open, as on a hand-built starter belt.
// The far end opposite the machine is deliberately not connected to test
// inventory or powered. No production, grants or save are required here.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterBelts")))
{
 auto PortFailure=[](const FString& Why){
  UE_LOG(LogHighwater,Error,TEXT("QA belts FAILED %s"),*Why);
  FPlatformMisc::RequestExit(false);
 };
 auto* TestBelt=LoadClass<AFGBuildableConveyorBelt>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk3/Build_ConveyorBeltMk3.Build_ConveyorBeltMk3_C"));
 auto* TestBeltRecipe=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorBeltMk3.Recipe_ConveyorBeltMk3_C"));
 auto* TestPipe=LoadClass<AFGBuildablePipeline>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C"));
 auto* TestPipeRecipe=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_Pipeline.Recipe_Pipeline_C"));
 if(!TestBelt||!TestBeltRecipe||!TestPipe||!TestPipeRecipe){PortFailure(TEXT("native transport classes"));return;}
 // An explicit reference table catches drift in the generated constructors.
 struct FPortReference {UClass* Unit;UClass* Plan;int32 L,Wd,InB,OutB,InP,OutP;};
 const FPortReference PortTable[]={
  {AHWPlantBreaker::StaticClass(),UHWPlaceBreaker::StaticClass(),1600,800,1,1,0,0},
  {AHWPlantHearth::StaticClass(),UHWPlaceHearth::StaticClass(),800,800,1,1,0,0},
  {AHWPlantRollstand::StaticClass(),UHWPlaceRollstand::StaticClass(),1600,800,1,1,0,0},
  {AHWPlantToolbench::StaticClass(),UHWPlaceToolbench::StaticClass(),800,800,1,1,0,0},
  {AHWPlantFittingtable::StaticClass(),UHWPlaceFittingtable::StaticClass(),1600,1600,4,1,0,0},
  {AHWPlantShaker::StaticClass(),UHWPlaceShaker::StaticClass(),1600,1600,1,2,0,0},
  {AHWPlantAlloypot::StaticClass(),UHWPlaceAlloypot::StaticClass(),1600,1600,2,1,0,0},
  {AHWPlantKiln::StaticClass(),UHWPlaceKiln::StaticClass(),2400,1600,2,1,1,1},
  {AHWPlantGantry::StaticClass(),UHWPlaceGantry::StaticClass(),3200,2400,4,1,0,0},
  {AHWPlantMelttower::StaticClass(),UHWPlaceMelttower::StaticClass(),1600,1600,1,0,0,1},
  {AHWPlantCastingwheel::StaticClass(),UHWPlaceCastingwheel::StaticClass(),1600,1600,0,1,1,0},
  {AHWPlantStill::StaticClass(),UHWPlaceStill::StaticClass(),2400,1600,0,1,1,1},
  {AHWPlantMixer::StaticClass(),UHWPlaceMixer::StaticClass(),1600,1600,2,1,3,1},
  {AHWPlantCleanbench::StaticClass(),UHWPlaceCleanbench::StaticClass(),1600,1600,4,1,0,0},
  {AHWPlantWetassembly::StaticClass(),UHWPlaceWetassembly::StaticClass(),2400,1600,3,1,1,0},
  {AHWPlantWashdeck::StaticClass(),UHWPlaceWashdeck::StaticClass(),2400,2400,1,2,1,0},
  {AHWPlantCylindermill::StaticClass(),UHWPlaceCylindermill::StaticClass(),2400,1600,1,1,2,0},
  {AHWPlantRidgeRotor::StaticClass(),UHWPlaceRidgeRotor::StaticClass(),800,800,0,0,0,0},
  {AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),1600,1600,0,0,0,0},
  {AHWPlantSettler::StaticClass(),UHWPlaceSettler::StaticClass(),1600,1600,0,0,1,2},
  {AHWPlantPreheater::StaticClass(),UHWPlacePreheater::StaticClass(),2400,1600,0,0,2,1},
  {AHWPlantFractionator::StaticClass(),UHWPlaceFractionator::StaticClass(),2400,1600,0,0,1,2},
  {AHWPlantReactor::StaticClass(),UHWPlaceReactor::StaticClass(),1600,1600,2,1,2,1},
  {AHWPlantFiller::StaticClass(),UHWPlaceFiller::StaticClass(),1600,1600,1,1,1,1},
  {AHWPlantOilMill::StaticClass(),UHWPlaceOilMill::StaticClass(),2400,1600,2,1,1,1},
  {AHWPlantAccelerator::StaticClass(),UHWPlaceAccelerator::StaticClass(),3200,2400,2,1,1,0},
  {AHWPlantTransmuter::StaticClass(),UHWPlaceTransmuter::StaticClass(),2400,1600,2,1,1,1},
  {AHWPlantImprinter::StaticClass(),UHWPlaceImprinter::StaticClass(),2400,1600,3,1,1,1},
  {AHWPlantMineHead::StaticClass(),UHWPlaceMineHead::StaticClass(),2400,1600,1,2,1,0},
  {AHWPlantBoiler::StaticClass(),UHWPlaceBoiler::StaticClass(),2400,1600,2,1,1,1},
  {AHWPlantSteamTurbine::StaticClass(),UHWPlaceSteamTurbine::StaticClass(),2400,1600,0,0,2,1},
  {AHWPlantRopeway::StaticClass(),UHWPlaceRopeway::StaticClass(),1600,1600,1,1,0,0},
 };
 static_assert(UE_ARRAY_COUNT(PortTable)==32);
 /*PREVIEWS*/
 int32 BodyTests=0,SurfaceHits=0,SurfaceGaps=0;
 int32 PortMachines=0,PortBelts=0,PortPipes=0;
 TArray<TFunction<bool()>> PortChecks;
 TArray<TWeakObjectPtr<AFGBuildable>> PortUnits;
 TSet<UClass*> PortClasses;
 for(const auto& Spec:PortTable)
 {
  if(PortClasses.Contains(Spec.Unit)){PortFailure(TEXT("duplicate reference machine"));return;}
  PortClasses.Add(Spec.Unit);
  const FVector Site=Start+FVector((PortMachines%6-3)*6900.,(PortMachines/6-3)*4250.,10000.);
  const FTransform BasePose(FRotator::ZeroRotator,Site);
  auto* Plant=B->BeginSpawnBuildable(Spec.Unit,BasePose);
  if(!Plant){PortFailure(Spec.Unit->GetName()+TEXT(" spawn"));return;}
  Plant->SetBuiltWithRecipe(Spec.Plan);Plant->FinishSpawning(BasePose);
  // Sweep simple and complex queries through the cooked component. An old
  // proxy box would report hits over the open corners or above the deck.
  UStaticMeshComponent* Shell=nullptr;
  for(auto* Piece:TInlineComponentArray<UStaticMeshComponent*>(Plant))if(Piece->GetFName()==TEXT("HighwaterBody"))Shell=Piece;
  if(!Shell||!Shell->GetBodySetup()||Shell->GetBodySetup()->GetCollisionTraceFlag()!=CTF_UseComplexAsSimple||
     Shell->GetCollisionResponseToChannel(ECC_Pawn)!=ECR_Block){PortFailure(Spec.Unit->GetName()+TEXT(" body collision profile"));return;}
  const FBox Bounds=Shell->Bounds.GetBox();
  for(int32 I=0;I<11;++I)for(int32 J=0;J<9;++J){
   const FVector Top=Site+FVector((.037+.091*I-.5)*Spec.L,(.041+.111*J-.5)*Spec.Wd,Bounds.Max.Z-Site.Z+50.);
   const FVector Bottom(Top.X,Top.Y,Site.Z-50.);
   FHitResult Simple,Complex;
   const bool A=Shell->LineTraceComponent(Simple,Top,Bottom,FCollisionQueryParams(SCENE_QUERY_STAT(HWPlantSimple),false));
   const bool C=Shell->LineTraceComponent(Complex,Top,Bottom,FCollisionQueryParams(SCENE_QUERY_STAT(HWPlantComplex),true));
   if(A!=C||(A&&!Simple.ImpactPoint.Equals(Complex.ImpactPoint,.5))){PortFailure(Spec.Unit->GetName()+TEXT(" surface disagreement"));return;}
   ++BodyTests;SurfaceHits+=A;SurfaceGaps+=!A||Simple.ImpactPoint.Z<Bounds.Max.Z-128.;
  }
  TInlineComponentArray<UFGFactoryConnectionComponent*> FactoryPins(Plant);
  TInlineComponentArray<UFGPipeConnectionComponent*> PipePins(Plant);
  if(!IsValid(Plant)||!Plant->GetActorLocation().Equals(Site,.15)||FactoryPins.Num()!=Spec.InB+Spec.OutB||PipePins.Num()!=Spec.InP+Spec.OutP){
   PortFailure(Spec.Unit->GetName()+TEXT(" transform or component count"));return;
  }
  PortUnits.Add(Plant);
  ++PortMachines;
  for(int32 Face=0;Face<2;++Face)
  {
   const int32 Solid=Face?Spec.OutB:Spec.InB,TotalPins=Solid+(Face?Spec.OutP:Spec.InP);
   const double Pitch=FMath::Min(275.,(Spec.Wd-230.)/FMath::Max(1,TotalPins-1));
   const FVector Outward(Face?1.:-1.,0.,0.);
   for(int32 Slot=0;Slot<TotalPins;++Slot)
   {
    const bool Fluid=Slot>=Solid;
    const FString Label=FString::Printf(TEXT("%s%s%d"),Fluid?TEXT("Pipe"):TEXT("FactoryConnection"),Face?TEXT("Output"):TEXT("Input"),Slot+1);
    const FString PinID=Spec.Unit->GetName()+TEXT("/")+Label;
    const FVector Expected=Site+Outward*(Spec.L*.5-(Fluid?14.:35.))+FVector(0.,(Slot-(TotalPins-1)*.5)*Pitch,Fluid?180.:100.);
    const FVector Distant=Expected+Outward*1000.;
    const FVector Origin=Face?Expected:Distant,Run=(Face?Distant:Expected)-Origin;
    const FTransform RunPose(FRotator::ZeroRotator,Origin);
    auto Ready=[&](auto* Pin){
     if(!Pin||!Pin->IsRegistered()||Pin->GetConnection())return false;
     const bool OK=Pin->GetConnectorLocation(false).Equals(Expected,.15)&&Pin->GetConnectorNormal().Equals(Outward,.001)
      &&FMath::Abs(Pin->GetConnectorClearance()-(Fluid?54.f:75.f))<.01f&&Pin->GetConnectorLocation(true).Equals(Expected+Outward*(Fluid?54.:75.),.15);
     if(!OK)UE_LOG(LogHighwater,Error,TEXT("QA port datum %s want=%s got=%s normal=%s clearance=%s"),*PinID,*Expected.ToString(),
      *Pin->GetConnectorLocation(false).ToString(),*Pin->GetConnectorNormal().ToString(),*Pin->GetConnectorLocation(true).ToString());
     return OK;
    };
    auto ConnectRun=[&](auto* Pin,auto* Transport,UClass* Plan){
     if(!Transport||!Transport->GetConnection0()||!Transport->GetConnection1())return false;
     Transport->SetBuiltWithRecipe(Plan);
     auto* Route=Transport->GetMutableSplinePointData();
     if(!Route)return false;
     Route->Reset();
     Route->Emplace(FVector::ZeroVector,Run);
     Route->Emplace(Run,Run);
     auto* NearPin=Face?Transport->GetConnection0():Transport->GetConnection1();
     auto* FarPin=Face?Transport->GetConnection1():Transport->GetConnection0();
     if(NearPin->GetConnection()||FarPin->GetConnection())return false;
     // Deferred pipes do not yet have registered connector components. Follow
     // the game construction order used in the flow labs. Keep the native belt
     // compatibility check and verify both transport classes after registration.
     if(!Fluid&&!Pin->CanConnectTo(NearPin))return false;
     if(Fluid&&!Pin->CanConnectTo(NearPin)){
      UE_LOG(LogHighwater,Display,TEXT("QA pipe deferred %s registered=%d reverse=%d"),*PinID,int32(NearPin->IsRegistered()),int32(NearPin->CanConnectTo(Pin)));
     }
     NearPin->SetConnection(Pin);
     Transport->FinishSpawning(RunPose);
     if(!IsValid(Transport)||Pin->GetConnection()!=NearPin||NearPin->GetConnection()!=Pin)return false;
     // Recheck after construction and native subsystem registration, when
     // conveyor chain creation could have dropped or displaced an endpoint.
     PortChecks.Add([Pin,Transport,NearPin,FarPin,Expected,Outward,Distant,PinID](){
      if(!IsValid(Transport)||!IsValid(Pin)||!IsValid(NearPin)||!IsValid(FarPin))return false;
      const bool Good=Pin->IsRegistered()&&NearPin->IsRegistered()&&FarPin->IsRegistered()&&Pin->GetConnection()==NearPin&&NearPin->GetConnection()==Pin&&!FarPin->GetConnection()
       &&Pin->GetConnectorLocation(false).Equals(Expected,.15)&&NearPin->GetConnectorLocation(false).Equals(Expected,.15)
       &&NearPin->GetConnectorNormal().Equals(-Outward,.002)&&FarPin->GetConnectorLocation(false).Equals(Distant,.15)
       &&FMath::Abs(Transport->GetLength()-1000.f)<.25f;
      if(!Good)UE_LOG(LogHighwater,Error,TEXT("QA port run %s length=%.2f want=%s near=%s far=%s axis=%s"),*PinID,Transport->GetLength(),
       *Expected.ToString(),*NearPin->GetConnectorLocation(false).ToString(),*FarPin->GetConnectorLocation(false).ToString(),*NearPin->GetConnectorNormal().ToString());
      return Good;
     });
     return true;
    };
    if(Fluid){
     UFGPipeConnectionComponent* Socket=nullptr;
     for(auto* Candidate:PipePins)if(Candidate->GetName()==Label)Socket=Candidate;
     if(!Ready(Socket)||Socket->GetPipeConnectionType()!=(Face?EPipeConnectionType::PCT_PRODUCER:EPipeConnectionType::PCT_CONSUMER)){
      PortFailure(PinID+TEXT(" pipe type or datum"));return;
     }
     auto* Tube=Cast<AFGBuildablePipeline>(B->BeginSpawnBuildable(TestPipe,RunPose));
     if(!ConnectRun(Socket,Tube,TestPipeRecipe)){PortFailure(PinID+TEXT(" native pipe connection"));return;}
     ++PortPipes;
    }else{
     UFGFactoryConnectionComponent* Socket=nullptr;
     for(auto* Candidate:FactoryPins)if(Candidate->GetName()==Label)Socket=Candidate;
     if(!Ready(Socket)||Socket->GetDirection()!=(Face?EFactoryConnectionDirection::FCD_OUTPUT:EFactoryConnectionDirection::FCD_INPUT)){
      PortFailure(PinID+TEXT(" belt direction or datum"));return;
     }
     auto* Conveyor=Cast<AFGBuildableConveyorBelt>(B->BeginSpawnBuildable(TestBelt,RunPose));
     if(!Conveyor||!Conveyor->GetConnection0()||!Conveyor->GetConnection1()){PortFailure(PinID+TEXT(" belt spawn"));return;}
     Conveyor->GetConnection0()->SetDirection(EFactoryConnectionDirection::FCD_INPUT);
     Conveyor->GetConnection1()->SetDirection(EFactoryConnectionDirection::FCD_OUTPUT);
     if(!ConnectRun(Socket,Conveyor,TestBeltRecipe)){PortFailure(PinID+TEXT(" native belt connection"));return;}
     ++PortBelts;
    }
   }
  }
 }
 UE_LOG(LogHighwater,Display,TEXT("QA surfaces queries=%d hit=%d belowRoofOrOpen=%d"),BodyTests,SurfaceHits,SurfaceGaps);
 if(SurfaceHits<500||SurfaceGaps<500){PortFailure(TEXT("insufficient physical surfaces"));return;}
 // The ordinary lab sweeps every climb and landing, and previews both
 // straight holograms. Repeat with the complete set of real runs in place.
 HWAccessTest(W,false);
 auto* Walker=Cast<AFGCharacterPlayer>(W->GetFirstPlayerController()->GetPawn());
 auto* WalkGun=Walker?Walker->GetBuildGun():nullptr;
 auto* SpanPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Walkways/Recipe_Walkway_Straight.Recipe_Walkway_Straight_C"));
 if(!IsValid(Walker)||!Walker->IsLocallyControlled()||!IsValid(WalkGun)||WalkGun->GetWorld()!=W||!SpanPlan){PortFailure(TEXT("walkway player or class"));return;}
 auto SpanFloor=[W](const FVector& Foot){
  FHitResult Trace;
  return W->LineTraceSingleByChannel(Trace,Foot+FVector(0,0,24),Foot-FVector(0,0,24),ECC_Pawn)
   &&FMath::Abs(Trace.ImpactPoint.Z-Foot.Z)<10.&&Trace.ImpactNormal.Z>.75;
 };
 int32 Mounts=0;
 TArray<FVector> BridgeEdges;
 for(int32 IX=0;IX<PortUnits.Num();++IX){
  auto* Support=PortUnits[IX].Get();
  if(!Support){PortFailure(TEXT("walkway parent"));return;}
  TInlineComponentArray<UFGLadderComponent*> MountParts(Support);
  TInlineComponentArray<UFGAttachmentPointComponent*> DockParts(Support);
  if(PortTable[IX].Wd<1600){
   if(MountParts.Num()||DockParts.Num()){PortFailure(Support->GetName()+TEXT(" unexpected access"));return;}
   continue;
  }
  if(!MountParts.Num()||DockParts.Num()!=1){PortFailure(Support->GetName()+TEXT(" access components"));return;}
  const FTransform SupportFrame=Support->GetActorTransform();
  const FVector ForwardWall=SupportFrame.GetUnitAxis(EAxis::Y);
  for(auto* Mount:MountParts){
   if(!Mount->IsRegistered()||!Mount->mWallDirection.Equals(ForwardWall,.01)||!Mount->mClimbDirection.Equals(FVector::UpVector,.01)
    ||!Mount->IsQueryCollisionEnabled()||Mount->GetCollisionResponseToChannel(ECC_Pawn)!=ECR_Overlap||!Mount->GetGenerateOverlapEvents()){
    PortFailure(Support->GetName()+TEXT(" ladder registration or orientation"));return;
   }
   ++Mounts;
  }
  const FVector Edge=SupportFrame.TransformPosition(FVector(0,-PortTable[IX].Wd*.5,400));
  const FVector Seek=Edge-FVector(0,0,9);
  FHitResult DockHit;
  const bool HitDock=W->LineTraceSingleByChannel(DockHit,Seek-ForwardWall*100.,Seek+ForwardWall*65.,ECC_Visibility)&&DockHit.GetActor()==Support;
  auto* BridgeGhost=HitDock?AFGHologram::SpawnHologramFromRecipe(SpanPlan,WalkGun,Seek-ForwardWall*350.,Walker):nullptr;
  const bool Docked=IsValid(BridgeGhost)&&BridgeGhost->TrySnapToActor(DockHit);
  const FTransform BridgePose=IsValid(BridgeGhost)?BridgeGhost->GetActorTransform():FTransform::Identity;
  UClass* SpanKind=IsValid(BridgeGhost)?BridgeGhost->GetBuildClass().Get():nullptr;
  if(IsValid(BridgeGhost))BridgeGhost->Destroy();
  if(!Docked||!SpanKind||!SpanKind->IsChildOf(AFGBuildable::StaticClass())||!BridgePose.GetLocation().Equals(Edge-ForwardWall*200.,2.)){
   PortFailure(Support->GetName()+TEXT(" native walkway alignment"));return;
  }
  for(int32 K=0;K<3;++K)if(SpanFloor(Edge-ForwardWall*(75.+125.*K))){PortFailure(Support->GetName()+TEXT(" pre-existing bridge support"));return;}
  auto* SpanUnit=B->BeginSpawnBuildable(SpanKind,BridgePose);
  if(!SpanUnit){PortFailure(Support->GetName()+TEXT(" walkway spawn"));return;}
  SpanUnit->SetBuiltWithRecipe(SpanPlan);
  SpanUnit->FinishSpawning(BridgePose);
  BridgeEdges.Add(Edge);
 }
 FTimerHandle PortDelay;
 W->GetTimerManager().SetTimer(PortDelay,FTimerDelegate::CreateWeakLambda(W,[W,PortChecks,PortUnits,PortMachines,PortBelts,PortPipes,PortFailure,Mounts,BridgeEdges,SpanFloor](){
  int32 Verified=0;
  for(const auto& Unit:PortUnits)if(!Unit.IsValid()){PortFailure(TEXT("machine removed after spawn"));return;}
  for(const auto& Check:PortChecks)Verified+=int32(Check());
  if(PortMachines!=32||PortBelts!=73||PortPipes!=41||Verified!=PortBelts+PortPipes){
   PortFailure(FString::Printf(TEXT("machines=%d belts=%d pipes=%d verified=%d"),PortMachines,PortBelts,PortPipes,Verified));return;
  }
  // Lightweight construction can replace actors with an instance. Verify
  // the new floor underfoot instead of depending on surviving actor IDs.
  int32 Supported=0;
  for(const FVector& Edge:BridgeEdges){
   for(int32 K=0;K<3;++K)if(SpanFloor(Edge-FVector(0,75.+125.*K,0)))++Supported;
   FHitResult Block;
   if(W->SweepSingleByChannel(Block,Edge+FVector(0,-317,106),Edge+FVector(0,103,106),FQuat::Identity,ECC_Pawn,FCollisionShape::MakeCapsule(40.f,96.f))){
    PortFailure(FString::Printf(TEXT("walkway threshold at %s blocked by %s"),*Edge.ToString(),*GetNameSafe(Block.GetActor())));return;
   }
  }
  if(Mounts!=34||BridgeEdges.Num()!=27||Supported!=81){
   PortFailure(FString::Printf(TEXT("ladders=%d snapped=%d floors=%d"),Mounts,BridgeEdges.Num(),Supported));return;
  }
  UE_LOG(LogHighwater,Display,TEXT("QA belts complete machines=%d belts=%d pipes=%d verified=%d ladders=%d walkways=%d floorHits=%d"),PortMachines,PortBelts,PortPipes,Verified,Mounts,BridgeEdges.Num(),Supported);
  FPlatformMisc::RequestExit(false);
 }),2.f,false);
 return;
}
