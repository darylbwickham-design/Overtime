// A Wet Machining Center and Process Reactor. The two U bends run around opposite ends
// of the pair. No pump, tank or inventory writes after the initial charge.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterSolvent")))
{
 auto SolventFail=[](const TCHAR* SStage){
  UE_LOG(LogHighwater,Error,TEXT("QA solvent FAILED stage=%s"),SStage);
  FPlatformMisc::RequestExit(false);
 };
 auto SolventSpawn=[B](UClass* SType,UClass* SPlan,const FVector& SPos,double SYaw=0.){
  const FTransform SPose(FRotator(0,SYaw,0),SPos);
  auto* SActor=B->BeginSpawnBuildable(SType,SPose);
  if(SActor){SActor->SetBuiltWithRecipe(SPlan);SActor->FinishSpawning(SPose);}
  return SActor;
 };
 auto SolventStation=[&](UClass* SJob,const FVector& SPos,double SYaw)->AFGBuildableManufacturer*{
  for(const auto& SCandidate:Cases)if(SCandidate.Job==SJob){
   if(!SCandidate.Maker||!SCandidate.Build||!R->IsRecipeAvailable(SJob))return nullptr;
   auto* SUnit=Cast<AFGBuildableManufacturer>(SolventSpawn(SCandidate.Maker,SCandidate.Build,SPos,SYaw));
   if(!SUnit)return nullptr;
   SUnit->SetRecipe(SJob);
   if(SUnit->GetCurrentRecipe().Get()!=SJob||!SUnit->GetInputInventory()||!SUnit->GetOutputInventory())return nullptr;
   return SUnit;
  }
  return nullptr;
 };
 auto RunWire=[&](AFGBuildableManufacturer* SUnit,const FVector& SSide){
  const FVector SP=SUnit->GetActorLocation();
  auto* SMast=SolventSpawn(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),SP+SSide*2900.);
  auto* SLead=Cast<AFGBuildableWire>(SolventSpawn(Wire,Power,SP+SSide*1450.));
  auto* SSource=SMast?SMast->FindComponentByClass<UFGPowerConnectionComponent>():nullptr;
  auto* SLoad=SUnit->FindComponentByClass<UFGPowerConnectionComponent>();
  return SLead&&SSource&&SLoad&&SLead->Connect(SSource,SLoad);
 };
 // The reactor can take two different liquids. SetRecipe maps ports onto
 // inventory slots. Pick the connected ingredient, not actor component order.
 auto LiquidPort=[](AFGBuildableManufacturer* SUnit,EPipeConnectionType SType,UClass* SItem)->UFGPipeConnectionComponent*{
  const bool SInput=SType==EPipeConnectionType::PCT_CONSUMER;
  auto* SInv=SInput?SUnit->GetInputInventory():SUnit->GetOutputInventory();
  const auto* SRecipe=SUnit->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
  const auto& SBill=SInput?SRecipe->GetIngredients():SRecipe->GetProducts();
  TInlineComponentArray<UFGPipeConnectionComponent*> SPins(SUnit);
  UFGPipeConnectionComponent* SFallback=nullptr;
  for(auto* SPin:SPins){
   if(SPin->GetPipeConnectionType()!=SType)continue;
   const int32 SSlot=SPin->GetInventoryAccessIndex();
   UClass* SAllowed=SInv->IsValidIndex(SSlot)?SInv->GetAllowedItemOnIndex(SSlot).Get():nullptr;
   if(!SAllowed&&SBill.IsValidIndex(SSlot))SAllowed=SBill[SSlot].ItemClass.Get();
   UE_LOG(LogHighwater,Display,TEXT("QA solvent port job=%s name=%s slot=%d filter=%s"),
    *SUnit->GetCurrentRecipe()->GetName(),*SPin->GetName(),SSlot,*GetNameSafe(SAllowed));
   if(SAllowed==SItem)return SPin;
   if(!SFallback||SPin->GetName()<SFallback->GetName())SFallback=SPin;
  }
  return SFallback;
 };
 const FVector SStart=Start+FVector(-1200,-1200,5200);
 auto* SPolish=SolventStation(UHWMakeWaferPolish::StaticClass(),SStart,0.);
 if(!SPolish||!Power||!Wire){SolventFail(TEXT("wet machining center"));return;}
 auto* SPOut=LiquidPort(SPolish,EPipeConnectionType::PCT_PRODUCER,UHWPartSpentSolvent::StaticClass());
 auto* SPIn=LiquidPort(SPolish,EPipeConnectionType::PCT_CONSUMER,UHWPartSolvent::StaticClass());
 if(!SPOut||!SPIn){SolventFail(TEXT("wafer ports"));return;}
 const FVector SRight=FVector::CrossProduct(FVector::UpVector,SPOut->GetConnectorNormal()).GetSafeNormal();
 if(SRight.IsNearlyZero()){SolventFail(TEXT("port orientation"));return;}
 auto* SRecover=SolventStation(UHWMakeSolventReclaim::StaticClass(),SStart+SRight*2800.,180.);
 if(!SRecover||!RunWire(SPolish,-SRight)||!RunWire(SRecover,SRight)){SolventFail(TEXT("recovery reactor or power"));return;}
 auto* SROut=LiquidPort(SRecover,EPipeConnectionType::PCT_PRODUCER,UHWPartSolvent::StaticClass());
 auto* SRIn=LiquidPort(SRecover,EPipeConnectionType::PCT_CONSUMER,UHWPartSpentSolvent::StaticClass());
 auto* SPipeClass=LoadClass<AFGBuildablePipeline>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C"));
 auto* SPipeRecipe=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_Pipeline.Recipe_Pipeline_C"));
 if(!SROut||!SRIn||!SPipeClass||!SPipeRecipe){SolventFail(TEXT("pipeline classes or ports"));return;}
 auto MakeReturn=[&](UFGPipeConnectionComponent* SFrom,UFGPipeConnectionComponent* STo)->AFGBuildablePipeline*{
  const FVector SOrigin=SFrom->GetConnectorLocation(false);
  const FVector SDelta=STo->GetConnectorLocation(false)-SOrigin;
  const FVector SDir=SFrom->GetConnectorNormal();
  const double SRadius=.5*SDelta.Size2D();
  const double SArm=SRadius*1.65685424949;
  const FTransform SFrame(FRotator::ZeroRotator,SOrigin);
  auto* SSpan=Cast<AFGBuildablePipeline>(B->BeginSpawnBuildable(SPipeClass,SFrame));
  if(!SSpan)return nullptr;
  SSpan->SetBuiltWithRecipe(SPipeRecipe);
  auto* SPoints=SSpan->GetMutableSplinePointData();
  SPoints->Reset();
  SPoints->Emplace(FVector::ZeroVector,SDir*SArm);
  SPoints->Emplace(SDelta*.5+SDir*SRadius,SDelta.GetSafeNormal()*SArm);
  SPoints->Emplace(SDelta,-STo->GetConnectorNormal()*SArm);
  SSpan->GetConnection0()->SetConnection(SFrom);
  SSpan->GetConnection1()->SetConnection(STo);
  SSpan->FinishSpawning(SFrame);
  if(SFrom->GetConnection()!=SSpan->GetConnection0()||STo->GetConnection()!=SSpan->GetConnection1())return nullptr;
  return SSpan;
 };
 auto* SDirty=MakeReturn(SPOut,SRIn);
 auto* SClean=MakeReturn(SROut,SPIn);
 if(!SDirty||!SClean){SolventFail(TEXT("pipe connection"));return;}
 const auto SCoke=SRecover->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetProducts()[0].ItemClass;
 const int32 SLoadWafer=SPolish->GetInputInventory()->AddStack(FInventoryStack(18,UHWPartWafer::StaticClass()));
 const int32 SLoadFilter=SRecover->GetInputInventory()->AddStack(FInventoryStack(5,UHWPartFilterMedia::StaticClass()));
 const int32 SLoadLitres=SPolish->GetInputInventory()->AddStack(FInventoryStack(18000,UHWPartSolvent::StaticClass()));
 UE_LOG(LogHighwater,Display,TEXT("QA solvent connected mill=1 reactor=1 pipes=2 wafers=%d filters=%d solventL=%d cokeClass=%s"),SLoadWafer,SLoadFilter,SLoadLitres,*GetNameSafe(SCoke.Get()));
 if(SLoadWafer!=18||SLoadFilter!=5||SLoadLitres!=18000){SolventFail(TEXT("initial charge"));return;}
 W->GetWorldSettings()->SetTimeDilation(2.f);
 FTimerHandle SRead;
 W->GetTimerManager().SetTimer(SRead,FTimerDelegate::CreateWeakLambda(W,[SPolish,SRecover,SDirty,SClean,SPIn,SPOut,SRIn,SROut,SCoke,SolventFail,SClock=0,SStable=0]()mutable{
  SClock+=10;
  if(!IsValid(SPolish)||!IsValid(SRecover)||!IsValid(SDirty)||!IsValid(SClean)){SolventFail(TEXT("lost actor"));return;}
  const int32 SWafers=SPolish->GetInputInventory()->GetNumItems(UHWPartWafer::StaticClass());
  const int32 SFilters=SRecover->GetInputInventory()->GetNumItems(UHWPartFilterMedia::StaticClass());
  const int32 SFinished=SPolish->GetOutputInventory()->GetNumItems(UHWPartCleanWafer::StaticClass());
  const int32 SPetcoke=SRecover->GetOutputInventory()->GetNumItems(SCoke);
  const int32 SFeed=SPolish->GetInputInventory()->GetNumItems(UHWPartSolvent::StaticClass());
  const int32 SReturn=SRecover->GetOutputInventory()->GetNumItems(UHWPartSolvent::StaticClass());
  const int32 SEffluent=SPolish->GetOutputInventory()->GetNumItems(UHWPartSpentSolvent::StaticClass());
  const int32 SCharge=SRecover->GetInputInventory()->GetNumItems(UHWPartSpentSolvent::StaticClass());
  const double SDirtyL=SDirty->GetFluidBox()?SDirty->GetFluidBox()->Content*1000.:-1.;
  const double SCleanL=SClean->GetFluidBox()?SClean->GetFluidBox()->Content*1000.:-1.;
  double SPortL=0.;
  int32 SBoxCount=0,SExpectedBoxes=0;
  for(auto* SPort:{SPIn,SPOut,SRIn,SROut}){
   auto* SFactory=Cast<UFGPipeConnectionFactory>(SPort);
   if(SFactory)++SExpectedBoxes;
   if(SFactory&&SFactory->GetFluidBox()){SPortL+=SFactory->GetFluidBox()->Content*1000.;++SBoxCount;}
  }
  const double STotal=SFeed+SReturn+SEffluent+SCharge+FMath::Max(0.,SDirtyL)+FMath::Max(0.,SCleanL)+SPortL;
  UE_LOG(LogHighwater,Display,TEXT("QA solvent t=%d polished=%d coke=%d wafers=%d filters=%d feedL=%d returnL=%d spentOutL=%d spentInL=%d spentPipeL=%.6f freshPipeL=%.6f portsL=%.6f boxes=%d totalL=%.6f"),
   SClock,SFinished,SPetcoke,SWafers,SFilters,SFeed,SReturn,SEffluent,SCharge,SDirtyL,SCleanL,SPortL,SBoxCount,STotal);
  const bool SComplete=SFinished==18&&SPetcoke==5&&!SWafers&&!SFilters&&SBoxCount==SExpectedBoxes&&SDirtyL>=0.&&SCleanL>=0.&&FMath::Abs(STotal-13000.)<1.;
  SStable=SComplete?SStable+1:0;
  if(SStable>=3||SClock>=360){
   UE_LOG(LogHighwater,Display,TEXT("QA solvent %s polished=%d coke=%d residualL=%.6f expectedL=13000 deltaL=%.6f t=%d"),
    SComplete?TEXT("complete"):TEXT("timeout"),SFinished,SPetcoke,STotal,STotal-13000.,SClock);
   FPlatformMisc::RequestExit(false);
  }
 }),10.f,true);
 return;
}
