// Isolated QA world only. One real conveyor per row carries the single-output
// leg. The test controller handles the return and the remaining intermediate
// transfer, where an ordinary factory would use a sorter or a second belt.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterCarrier")))
{
 struct FCarrierRow
 {
  const TCHAR* Name;
  TArray<UClass*> Jobs;
  TArray<UClass*> Tools; // Incoming carrier at each machine, in circuit order.
  int32 BeltFrom, ProductAt, PerLap;
  TArray<AFGBuildableManufacturer*> Units;
  int32 Returned=0;
  bool Done=false;
 };
 TArray<FCarrierRow> Rows={
  {TEXT("Die"),{UHWMakeChargeDie::StaticClass(),UHWMakeStampGears::StaticClass(),UHWMakeDressDie::StaticClass()},
    {UHWPartDie::StaticClass(),UHWPartPressKit::StaticClass(),UHWPartWornDie::StaticClass()},0,1,6,{}},
  {TEXT("Tray"),{UHWMakeLoadTray::StaticClass(),UHWMakeImmerse::StaticClass()},
    {UHWPartEmptyTray::StaticClass(),UHWPartBearingTray::StaticClass()},0,1,6,{}},
  {TEXT("Filter"),{UHWMakePackFilter::StaticClass(),UHWMakeStripFilter::StaticClass()},
    {UHWPartFilterFrame::StaticClass(),UHWPartLoadedFilter::StaticClass()},0,1,4,{}},
  {TEXT("Cell"),{UHWMakeChargeCell::StaticClass(),UHWMakeFitCore::StaticClass(),UHWMakeElectroMotor::StaticClass()},
    {UHWPartSpentCell::StaticClass(),UHWPartChargedCell::StaticClass(),UHWPartRotorCore::StaticClass()},1,2,4,{}}
 };
 const int32 Laps=3;
 auto Fail=[](const TCHAR* RowName,const TCHAR* Stage){
  UE_LOG(LogHighwater,Error,TEXT("QA carrier FAILED row=%s stage=%s"),RowName,Stage);
  FPlatformMisc::RequestExit(false);
 };
 auto Spawn=[B](UClass* Type,UClass* Build,const FVector& At,double Yaw=0.){
  const FTransform Pose(FRotator(0.,Yaw,0.),At);
  auto* Unit=B->BeginSpawnBuildable(Type,Pose);
  if(Unit){Unit->SetBuiltWithRecipe(Build);Unit->FinishSpawning(Pose);}
  return Unit;
 };
 auto Port=[](AFGBuildableManufacturer* Unit,EFactoryConnectionDirection Dir)->UFGFactoryConnectionComponent*{
  TInlineComponentArray<UFGFactoryConnectionComponent*> Ports(Unit);
  for(auto* P:Ports)if(P->GetDirection()==Dir)return P;
  return nullptr;
 };
 auto* Kind=LoadClass<AFGBuildableConveyorBelt>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk3/Build_ConveyorBeltMk3.Build_ConveyorBeltMk3_C"));
 auto* BeltPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorBeltMk3.Recipe_ConveyorBeltMk3_C"));
 if(!Kind||!BeltPlan||!Wire||!Power){Fail(TEXT("all"),TEXT("classes"));return;}
 for(int32 Lane=0;Lane<Rows.Num();++Lane)
 {
  auto& Row=Rows[Lane];
  for(int32 Slot=0;Slot<Row.Jobs.Num();++Slot)
  {
   const FCase* Def=nullptr;
   for(const auto& Candidate:Cases)if(Candidate.Job==Row.Jobs[Slot]){Def=&Candidate;break;}
   if(!Def||!Def->Maker||!Def->Build||!R->IsRecipeAvailable(Def->Job)){Fail(Row.Name,TEXT("job"));return;}
   const FVector At=Start+FVector((Slot-1)*3700.,(Lane-1.5)*6000.,5400.);
   auto* Unit=Cast<AFGBuildableManufacturer>(Spawn(Def->Maker,Def->Build,At,Def->MW<0?-90.:0.));
   auto* Supply=Spawn(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),At+FVector(0,2600,0));
   auto* Cable=Cast<AFGBuildableWire>(Spawn(Wire,Power,At+FVector(0,1300,0)));
   auto* SinkPin=Unit?Unit->FindComponentByClass<UFGPowerConnectionComponent>():nullptr;
   auto* SourcePin=Supply?Supply->FindComponentByClass<UFGPowerConnectionComponent>():nullptr;
   if(!Cable||!SinkPin||!SourcePin||!Cable->Connect(SinkPin,SourcePin)){Fail(Row.Name,TEXT("power"));return;}
   Unit->SetRecipe(Def->Job);
   if(Unit->GetCurrentRecipe().Get()!=Def->Job||!Unit->GetInputInventory()||!Unit->GetOutputInventory()){
    Fail(Row.Name,TEXT("assignment"));return;
   }
   Row.Units.Add(Unit);
   // Only one tool per row is ever inserted. All consumables are finite
   // and are paid for up front, including the 36 m3 of water in the tray row.
   const auto* Job=Def->Job->GetDefaultObject<UFGRecipe>();
   if(FItemAmount::GetAmountFromItemAmounts(Job->GetIngredients(),Row.Tools[Slot])!=1||
      FItemAmount::GetAmountFromItemAmounts(Job->GetProducts(),Row.Tools[(Slot+1)%Row.Tools.Num()])!=1){
    Fail(Row.Name,TEXT("carrier bill"));return;
   }
   for(const auto& Part:Job->GetIngredients()){
    const bool IsTool=Row.Tools.Contains(Part.ItemClass.Get());
    const int32 N=IsTool?(Slot==0?1:0):Part.Amount*Laps;
    if(N && Unit->GetInputInventory()->AddStack(FInventoryStack(N,Part.ItemClass))!=N){
     Fail(Row.Name,TEXT("prime"));return;
    }
   }
  }
  auto* Send=Port(Row.Units[Row.BeltFrom],EFactoryConnectionDirection::FCD_OUTPUT);
  auto* Receive=Port(Row.Units[Row.BeltFrom+1],EFactoryConnectionDirection::FCD_INPUT);
  if(!Send||!Receive){Fail(Row.Name,TEXT("connectors"));return;}
  const FVector Origin=Send->GetConnectorLocation(false),Delta=Receive->GetConnectorLocation(false)-Origin;
  const FTransform Pose(FRotator::ZeroRotator,Origin);
  auto* Belt=Cast<AFGBuildableConveyorBelt>(B->BeginSpawnBuildable(Kind,Pose));
  if(!Belt){Fail(Row.Name,TEXT("conveyor"));return;}
  Belt->SetBuiltWithRecipe(BeltPlan);
  auto* Spline=Belt->GetMutableSplinePointData();
  Spline->Reset();Spline->Emplace(FVector::ZeroVector,Delta);Spline->Emplace(Delta,Delta);
  Belt->GetConnection0()->SetDirection(EFactoryConnectionDirection::FCD_INPUT);
  Belt->GetConnection1()->SetDirection(EFactoryConnectionDirection::FCD_OUTPUT);
  Belt->GetConnection0()->SetConnection(Send);Belt->GetConnection1()->SetConnection(Receive);
  Belt->FinishSpawning(Pose);
  if(Send->GetConnection()!=Belt->GetConnection0()||Receive->GetConnection()!=Belt->GetConnection1()){
   Fail(Row.Name,TEXT("belt link"));return;
  }
  UE_LOG(LogHighwater,Display,TEXT("QA carrier row=%s seed=1 batches=%d belt=%s->%s length=%.1f return=inventory"),
   Row.Name,Laps,*Row.Jobs[Row.BeltFrom]->GetName(),*Row.Jobs[Row.BeltFrom+1]->GetName(),Belt->GetLength());
 }
 W->GetWorldSettings()->SetTimeDilation(1.f);
 FTimerHandle Monitor;
 W->GetTimerManager().SetTimer(Monitor,FTimerDelegate::CreateWeakLambda(W,[Rows,Fail,Laps,Ticks=0]()mutable{
  ++Ticks;
  int32 Complete=0;
  for(auto& Row:Rows){
   if(Row.Done){++Complete;continue;}
   for(auto* Unit:Row.Units)if(!IsValid(Unit)){Fail(Row.Name,TEXT("lost unit"));return;}
   for(int32 Slot=0;Slot<Row.Units.Num();++Slot){
    if(Slot==Row.BeltFrom)continue;
    const int32 Next=(Slot+1)%Row.Units.Num();
    auto* Out=Row.Units[Slot]->GetOutputInventory();
    auto* In=Row.Units[Next]->GetInputInventory();
    auto* Tool=Row.Tools[Next];
    const int32 Available=Out->GetNumItems(Tool);
    if(!Available)continue;
    if(Available!=1||In->GetNumItems(Tool)!=0){Fail(Row.Name,TEXT("duplicate"));return;}
    Out->Remove(Tool,1);
    if(Out->GetNumItems(Tool)!=0||In->AddStack(FInventoryStack(1,Tool))!=1){
     Fail(Row.Name,TEXT("transfer"));return;
    }
    if(!Next){
     ++Row.Returned;
     UE_LOG(LogHighwater,Display,TEXT("QA carrier row=%s lap=%d t=%.1f"),Row.Name,Row.Returned,Ticks*.1);
    }
   }
   if(Row.Returned==Laps){
    int32 Remaining=0,Carriers=0,Accepted=0;
    bool Correct=true;
    for(int32 Slot=0;Slot<Row.Units.Num();++Slot){
     auto* Unit=Row.Units[Slot];
     const auto* Plan=Row.Jobs[Slot]->GetDefaultObject<UFGRecipe>();
     for(const auto& Part:Plan->GetIngredients()){
      const int32 N=Unit->GetInputInventory()->GetNumItems(Part.ItemClass);
      if(Row.Tools.Contains(Part.ItemClass.Get()))Carriers+=N;else Remaining+=N;
     }
     for(const auto& Part:Plan->GetProducts()){
      const int32 N=Unit->GetOutputInventory()->GetNumItems(Part.ItemClass);
      if(Row.Tools.Contains(Part.ItemClass.Get()))Carriers+=N;
      else{
       Correct&=N==Part.Amount*Laps;
       if(Slot==Row.ProductAt)Accepted+=N;
       UE_LOG(LogHighwater,Display,TEXT("QA carrier row=%s product=%s qty=%d"),Row.Name,*Part.ItemClass->GetName(),N);
      }
     }
    }
    Correct&=Remaining==0&&Carriers==1&&Accepted==Laps*Row.PerLap&&Row.Units[0]->GetInputInventory()->GetNumItems(Row.Tools[0])==1;
    UE_LOG(LogHighwater,Display,TEXT("QA carrier row=%s laps=%d product=%d tools=%d remaining=%d pass=%d"),
     Row.Name,Row.Returned,Accepted,Carriers,Remaining,int32(Correct));
    if(!Correct){Fail(Row.Name,TEXT("balance"));return;}
    Row.Done=true;++Complete;
   }
   else if(Ticks%300==0){
    for(int32 Slot=0;Slot<Row.Units.Num();++Slot){
     auto* Unit=Row.Units[Slot];
     UE_LOG(LogHighwater,Display,TEXT("QA carrier status row=%s job=%s in=%d out=%d producing=%d progress=%.3f"),
      Row.Name,*Row.Jobs[Slot]->GetName(),Unit->GetInputInventory()->GetNumItems(Row.Tools[Slot]),
      Unit->GetOutputInventory()->GetNumItems(Row.Tools[(Slot+1)%Row.Tools.Num()]),int32(Unit->IsProducing()),Unit->GetProductionProgress());
    }
    if(Ticks>=2100){Fail(Row.Name,TEXT("timeout"));return;}
   }
  }
  if(Complete==Rows.Num()){
   UE_LOG(LogHighwater,Display,TEXT("QA carrier complete rows=%d laps=%d belts=%d"),Complete,Laps,Complete);
   FPlatformMisc::RequestExit(false);
  }
 }),.1f,true);
 return;
}
