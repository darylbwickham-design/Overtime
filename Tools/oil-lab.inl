// One unbranched heater runs twice per column charge. The two cuts go
// directly to a pellet reactor and coke kiln. Start cold on 48 m³ and
// resume with another 24 m³ after the pipes settle. The harness never
// touches any intermediate inventory. Account for every port and pipe.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterOil")))
{
 auto OilFail=[](const TCHAR* Why){
  UE_LOG(LogHighwater,Error,TEXT("QA oil FAILED stage=%s"),Why);
  FPlatformMisc::RequestExit(false);
 };
 auto OilSpawn=[B](UClass* Kind,UClass* Plan,const FVector& At){
  const FTransform Pose(FRotator::ZeroRotator,At);
  auto* Plant=B->BeginSpawnBuildable(Kind,Pose);
  if(Plant){Plant->SetBuiltWithRecipe(Plan);Plant->FinishSpawning(Pose);}
  return Plant;
 };
 auto* CokeJob=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/OilRefinery/Recipe_PetroleumCoke.Recipe_PetroleumCoke_C"));
 if(!CokeJob||!Wire||!Power){OilFail(TEXT("classes"));return;}
 if(!R->IsRecipeAvailable(CokeJob))R->AddAvailableRecipe(CokeJob);
 UClass* OilJobs[]={UHWMakeFeedWater::StaticClass(),UHWMakeFeedHeat::StaticClass(),UHWMakeCutCrude::StaticClass(),UHWMakeBeads::StaticClass(),CokeJob};
 const FVector OilAt[]={{-7000,0,5000},{-3500,0,5000},{0,0,5000},{4200,-1500,5000},{4200,1500,5000}};
 TArray<AFGBuildableManufacturer*> OilUnits;
 for(int32 K=0;K<5;++K){
  auto* Job=OilJobs[K];
  const FCase* Match=nullptr;
  for(const auto& Row:Cases)if(Row.Job==Job){Match=&Row;break;}
  if(!Match||!R->IsRecipeAvailable(Job)){OilFail(TEXT("missing job"));return;}
  const FVector At=Start+OilAt[K],Side(0,K==3?-3000.:3000.,0);
  auto* Plant=Cast<AFGBuildableManufacturer>(OilSpawn(Match->Maker,Match->Build,At));
  auto* Mast=OilSpawn(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),At+Side);
  auto* Lead=Cast<AFGBuildableWire>(OilSpawn(Wire,Power,At+Side*.5));
  if(!Plant||!Mast||!Lead||!Lead->Connect(Plant->FindComponentByClass<UFGPowerConnectionComponent>(),Mast->FindComponentByClass<UFGPowerConnectionComponent>())){OilFail(TEXT("power"));return;}
  Plant->SetRecipe(Job);
  if(Plant->GetCurrentRecipe().Get()!=Job||!Plant->GetInputInventory()||!Plant->GetOutputInventory()){OilFail(TEXT("recipe"));return;}
  OilUnits.Add(Plant);
 }
 auto OilPin=[](AFGBuildableManufacturer* Plant,bool Output,int32 Slot)->UFGPipeConnectionComponent*{
  TInlineComponentArray<UFGPipeConnectionComponent*> Ports(Plant);
  TArray<UFGPipeConnectionComponent*> Choices;
  for(auto* P:Ports){
   if(P->GetPipeConnectionType()!=(Output?EPipeConnectionType::PCT_PRODUCER:EPipeConnectionType::PCT_CONSUMER))continue;
   Choices.Add(P);
   if(P->GetInventoryAccessIndex()==Slot)return P;
  }
  Choices.Sort([](const UFGPipeConnectionComponent& A,const UFGPipeConnectionComponent& BPin){return A.GetName()<BPin.GetName();});
  return Choices.IsValidIndex(Slot)?Choices[Slot]:nullptr;
 };
 auto* OilPipe=LoadClass<AFGBuildablePipeline>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C"));
 auto* OilPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_Pipeline.Recipe_Pipeline_C"));
 if(!OilPipe||!OilPlan){OilFail(TEXT("pipe classes"));return;}
 TArray<AFGBuildablePipeline*> OilLines;
 const int32 OilLinks[][4]={{0,0,1,0},{0,1,1,1},{1,0,2,0},{2,0,3,0},{2,1,4,0}};
 for(const auto& Link:OilLinks){
  auto* From=OilPin(OilUnits[Link[0]],true,Link[1]);
  auto* To=OilPin(OilUnits[Link[2]],false,Link[3]);
  if(!From||!To||From->GetConnection()||To->GetConnection()){OilFail(TEXT("distinct ports"));return;}
  const FVector Here=From->GetConnectorLocation(false),Delta=To->GetConnectorLocation(false)-Here;
  const FTransform Pose(FRotator::ZeroRotator,Here);
  auto* Span=Cast<AFGBuildablePipeline>(B->BeginSpawnBuildable(OilPipe,Pose));
  if(!Span){OilFail(TEXT("pipe"));return;}
  Span->SetBuiltWithRecipe(OilPlan);
  auto* Spline=Span->GetMutableSplinePointData();
  Spline->Reset();
  Spline->Emplace(FVector::ZeroVector,From->GetConnectorNormal()*Delta.Size());
  Spline->Emplace(Delta,-To->GetConnectorNormal()*Delta.Size());
  Span->GetConnection0()->SetConnection(From);
  Span->GetConnection1()->SetConnection(To);
  Span->FinishSpawning(Pose);
  if(From->GetConnection()!=Span->GetConnection0()||To->GetConnection()!=Span->GetConnection1()){OilFail(TEXT("connection"));return;}
  UE_LOG(LogHighwater,Display,TEXT("QA oil line=%d from=%s slot=%d to=%s slot=%d"),OilLines.Num(),*From->GetName(),From->GetInventoryAccessIndex(),*To->GetName(),To->GetInventoryAccessIndex());
  OilLines.Add(Span);
 }
 const auto OilItem=OilJobs[0]->GetDefaultObject<UFGRecipe>()->GetIngredients()[0].ItemClass;
 const int32 OilLitres=OilUnits[0]->GetInputInventory()->AddStack(FInventoryStack(48000,OilItem));
 if(OilLitres!=48000){OilFail(TEXT("initial charge"));return;}
 UE_LOG(LogHighwater,Display,TEXT("QA oil connected units=5 pipes=5 crudeL=%d"),OilLitres);
 W->GetWorldSettings()->SetTimeDilation(2.f);
 FTimerHandle OilWatch;
 W->GetTimerManager().SetTimer(OilWatch,FTimerDelegate::CreateWeakLambda(W,[OilUnits,OilLines,OilFail,OilItem,T=0,FirstP=-1,FirstC=-1]()mutable{
  T+=5;
  for(auto* Unit:OilUnits)if(!IsValid(Unit)||!Unit->GetCurrentRecipe()){OilFail(TEXT("lost machine"));return;}
  for(auto* Span:OilLines)if(!IsValid(Span)||!Span->GetFluidBox()){OilFail(TEXT("lost pipe"));return;}
  auto Stored=[&](int32 K,bool Out,int32 Slot){
   auto* Plant=OilUnits[K];
   const auto* Plan=Plant->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
   auto* Inv=Out?Plant->GetOutputInventory():Plant->GetInputInventory();
   return Inv->GetNumItems((Out?Plan->GetProducts():Plan->GetIngredients())[Slot].ItemClass);
  };
  auto Litres=[&](int32 K){return double(OilLines[K]->GetFluidBox()->Content)*1000.;};
  const int32 Pellets=Stored(3,true,0),Coke=Stored(4,true,0),Crude=Stored(0,false,0);
  UE_LOG(LogHighwater,Display,TEXT("QA oil t=%d crudeL=%d dryFeedL=%d waterFeedL=%d hotFeedL=%d dryPipeL=%.3f waterPipeL=%.3f hotPipeL=%.3f naphthaPipeL=%.3f residuePipeL=%.3f naphthaFeedL=%d residueFeedL=%d pellets=%d coke=%d"),
   T,Crude,Stored(1,false,0),Stored(1,false,1),Stored(2,false,0),Litres(0),Litres(1),Litres(2),Litres(3),Litres(4),Stored(3,false,0),Stored(4,false,0),Pellets,Coke);
  // Preserve and measure the residual liquid. Neither flush the pipes
  // nor round the last few litres up to manufacture an extra batch.
  double Hold[5]={};
  for(int32 K=0;K<5;++K){
   auto* Span=OilLines[K]; Hold[K]=Litres(K);
   for(auto* Jack:{Span->GetConnection0(),Span->GetConnection1()}){
    auto* Pin=Cast<UFGPipeConnectionFactory>(Jack->GetConnection());
    if(!Pin||!Pin->GetFluidBox()){OilFail(TEXT("port box"));return;}
    Hold[K]+=Pin->GetFluidBox()->Content*1000.;
   }
  }
  const double Dry=Stored(0,true,0)+Stored(1,false,0)+Hold[0];
  const double WaterLeft=Stored(0,true,1)+Stored(1,false,1)+Hold[1];
  const double Hot=Stored(1,true,0)+Stored(2,false,0)+Hold[2];
  const double Light=Stored(2,true,0)+Stored(3,false,0)+Hold[3];
  const double Heavy=Stored(2,true,1)+Stored(4,false,0)+Hold[4];
  const double Feed=T<=125?48000.:72000.;
  const double OilExpected=(Feed-Crude)*5./6.;
  const double OilActual=Dry+Hot+Light+Heavy+1000.*(Pellets+Coke/3.);
  const double Diff=OilActual-OilExpected;
  const double WaterError=WaterLeft-Dry/5.;
  const bool Balanced=FMath::Abs(Diff)<1.&&FMath::Abs(WaterError)<1.;
  if(T==125||T>=235){
   UE_LOG(LogHighwater,Display,TEXT("QA oil balance t=%d suppliedL=%.0f dryL=%.4f waterL=%.4f hotL=%.4f lightL=%.4f heavyL=%.4f oilErrorL=%.6f waterErrorL=%.6f balanced=%d"),T,Feed,Dry,WaterLeft,Hot,Light,Heavy,Diff,WaterError,int32(Balanced));
  }
  if(T==125){
   FirstP=Pellets; FirstC=Coke;
   if(Crude||!Balanced||FirstP<15||FirstC<24){OilFail(TEXT("cold balance"));return;}
   const int32 More=OilUnits[0]->GetInputInventory()->AddStack(FInventoryStack(24000,OilItem));
   if(More!=24000){OilFail(TEXT("second charge"));return;}
   UE_LOG(LogHighwater,Display,TEXT("QA oil resumed extraL=%d pellets=%d coke=%d"),More,FirstP,FirstC);
  }
  const bool Done=T>=235&&Crude==0&&Balanced&&Pellets>=27&&Coke>=48&&Pellets>=FirstP+12&&Coke>=FirstC+24;
  if(Done||T>=300){
   UE_LOG(LogHighwater,Display,TEXT("QA oil %s pellets=%d coke=%d crudeL=%d t=%d"),Done?TEXT("complete"):TEXT("timeout"),Pellets,Coke,Crude,T);
   FPlatformMisc::RequestExit(false);
  }
 }),5.f,true);
 return;
}
