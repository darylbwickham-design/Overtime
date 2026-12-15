// Opt-in only, inserted into HWExercise in a disposable world. Two wind
// supplies drive the boiler and recovery kiln on separate circuits. A third
// circuit consists solely of turbine, wire and a working ore crusher.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterSteam")))
{
 auto SteamFail=[](const TCHAR* Why){
  UE_LOG(LogHighwater,Error,TEXT("QA steam FAILED stage=%s"),Why);
  FPlatformMisc::RequestExit(false);
 };
 auto SteamSpawn=[B](UClass* Kind,UClass* Placement,FVector At,float Yaw=0.f){
  const FTransform Pose(FRotator(0,Yaw,0),At);
  auto* Unit=B->BeginSpawnBuildable(Kind,Pose);
  if(Unit){Unit->SetBuiltWithRecipe(Placement);Unit->FinishSpawning(Pose);}
  return Unit;
 };
 auto* VaporPipe=LoadClass<AFGBuildablePipeline>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C"));
 auto* VaporPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_Pipeline.Recipe_Pipeline_C"));
 if(!VaporPipe||!VaporPlan||!Wire||!Power){SteamFail(TEXT("classes"));return;}
 UClass* SteamJobs[]={UHWMakeCoalSteam::StaticClass(),UHWMakeExpandSteam::StaticClass(),UHWMakeRecoverWater::StaticClass(),UHWMakeCrush::StaticClass()};
 const FVector Places[]={{-1800,-1300,5000},{1800,-1300,5000},{0,1450,5000},{1800,-4080,5000}};
 TArray<AFGBuildableManufacturer*> Units;
 for(int32 J=0;J<4;++J){
  const FCase* Row=nullptr;
  for(const auto& Option:Cases)if(Option.Job==SteamJobs[J]){Row=&Option;break;}
  if(!Row||!R->IsRecipeAvailable(SteamJobs[J])){SteamFail(TEXT("grant"));return;}
  auto* Unit=Cast<AFGBuildableManufacturer>(SteamSpawn(Row->Maker,Row->Build,Start+Places[J],J==2?180.f:0.f));
  if(!Unit||!Unit->GetPowerInfo()){SteamFail(TEXT("machine"));return;}
  // The operator never has to pick the expansion job manually.
  if(J!=1)Unit->SetRecipe(SteamJobs[J]);
  if(Unit->GetCurrentRecipe().Get()!=SteamJobs[J]||!Unit->GetInputInventory()||!Unit->GetOutputInventory()){
   SteamFail(TEXT("recipe or automatic configuration"));return;
  }
  Units.Add(Unit);
 }
 auto SteamWire=[SteamSpawn,Wire,Power](AFGBuildable* A,AFGBuildable* D){
  if(!A||!D)return false;
  auto* Plug=A->FindComponentByClass<UFGPowerConnectionComponent>();
  auto* Socket=D->FindComponentByClass<UFGPowerConnectionComponent>();
  auto* Lead=Cast<AFGBuildableWire>(SteamSpawn(Wire,Power,(A->GetActorLocation()+D->GetActorLocation())*.5));
  return Plug&&Socket&&Lead&&Lead->Connect(Plug,Socket);
 };
 for(const int32 J:{0,2}){
  auto* Mast=SteamSpawn(AHWPlantRidgeRotor::StaticClass(),UHWPlaceRidgeRotor::StaticClass(),Start+Places[J]+FVector(0,J?2800:-2800,0));
  if(!SteamWire(Mast,Units[J])){SteamFail(TEXT("auxiliary wire"));return;}
 }
 Units[3]->SetIsProductionPaused(true);
 if(!SteamWire(Units[1],Units[3])){SteamFail(TEXT("load wire"));return;}
 // Select by native inventory access index. Boiler output and feed access
 // index 0 are occupied by the belt products and inputs.
 auto SteamPin=[](AFGBuildableManufacturer* Machine,bool Out,int32 Slot)->UFGPipeConnectionComponent*{
  TInlineComponentArray<UFGPipeConnectionComponent*> Ports(Machine);
  TArray<UFGPipeConnectionComponent*> Choices;
  for(auto* Port:Ports){
   if(Port->GetPipeConnectionType()!=(Out?EPipeConnectionType::PCT_PRODUCER:EPipeConnectionType::PCT_CONSUMER))continue;
   if(Port->GetInventoryAccessIndex()==Slot)return Port;
   Choices.Add(Port);
  }
  return Choices.Num()==1?Choices[0]:nullptr;
 };
 auto SteamConnect=[B,VaporPipe,VaporPlan](UFGPipeConnectionComponent* From,UFGPipeConnectionComponent* To,int32 Bend)->AFGBuildablePipeline*{
  if(!From||!To||From->GetConnection()||To->GetConnection())return nullptr;
  const FVector Here=From->GetConnectorLocation(false),Delta=To->GetConnectorLocation(false)-Here;
  const FTransform Pose(FRotator::ZeroRotator,Here);
  auto* Tube=Cast<AFGBuildablePipeline>(B->BeginSpawnBuildable(VaporPipe,Pose));
  if(!Tube)return nullptr;
  Tube->SetBuiltWithRecipe(VaporPlan);
  auto* Spline=Tube->GetMutableSplinePointData();
  Spline->Reset();
  const double Tangent=Bend?1280.:Delta.Size();
  Spline->Emplace(FVector::ZeroVector,From->GetConnectorNormal()*Tangent);
  if(Bend){
   const double X=Bend>0?FMath::Max(0.,Delta.X)+900.:FMath::Min(0.,Delta.X)-900.;
   Spline->Emplace(FVector(X,Delta.Y*.5,0),FVector(0,Delta.Y*.68,0));
  }
  Spline->Emplace(Delta,-To->GetConnectorNormal()*Tangent);
  Tube->GetConnection0()->SetConnection(From);
  Tube->GetConnection1()->SetConnection(To);
  Tube->FinishSpawning(Pose);
  return From->GetConnection()==Tube->GetConnection0()&&To->GetConnection()==Tube->GetConnection1()?Tube:nullptr;
 };
 auto* MainSteam=SteamConnect(SteamPin(Units[0],true,1),SteamPin(Units[1],false,0),0);
 auto* FeedLine=SteamConnect(SteamPin(Units[2],true,0),SteamPin(Units[0],false,1),-1);
 if(!MainSteam||!FeedLine){SteamFail(TEXT("steam or feed pipe"));return;}
 auto SteamItem=[Units](int32 J,int32 Index){return Units[J]->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetIngredients()[Index].ItemClass;};
 const auto Coal=SteamItem(0,0),Water=SteamItem(0,1),Ore=SteamItem(3,0);
 if(Units[0]->GetInputInventory()->AddStack(FInventoryStack(60,Coal))!=60||
    Units[1]->GetInputInventory()->AddStack(FInventoryStack(48000,Water))!=48000||
    Units[3]->GetInputInventory()->AddStack(FInventoryStack(80,Ore))!=80){SteamFail(TEXT("stock"));return;}
 // Use only raw inputs. Let the return receiver fill naturally before
 // attaching the final pipe. No steam or condensate is injected or deleted.
 UE_LOG(LogHighwater,Display,TEXT("QA steam connected circuits=3 pipes=2 coal=60 coolantL=48000"));
 W->GetWorldSettings()->SetTimeDilation(2.f);
 FTimerHandle SteamWatch;
 W->GetTimerManager().SetTimer(SteamWatch,FTimerDelegate::CreateWeakLambda(W,
  [Units,Water,Coal,MainSteam,FeedLine,SteamPin,SteamConnect,SteamFail,ReturnLine=(AFGBuildablePipeline*)nullptr,
   Seconds=0,Prime=0,Phase=0,StageTime=0,StallAsh=0,Idle=0,Peak=0.f,Delivered=0.f]()mutable{
  ++Seconds;
  for(auto* Unit:Units)if(!IsValid(Unit)||!Unit->GetCurrentRecipe()||!Unit->GetPowerInfo()){SteamFail(TEXT("lost equipment"));return;}
  auto* Fire=Units[0];auto* Turbine=Units[1];auto* Recovery=Units[2];auto* Crusher=Units[3];
  auto* PowerIn=Turbine->GetPowerInfo();auto* Load=Crusher->GetPowerInfo();
  auto* Circuit=PowerIn->GetPowerCircuit();
  if(!Circuit||Circuit!=Load->GetPowerCircuit()||Circuit==Fire->GetPowerInfo()->GetPowerCircuit()||Circuit==Recovery->GetPowerInfo()->GetPowerCircuit()){
   SteamFail(TEXT("independent circuit"));return;
  }
  const float MW=PowerIn->GetBaseProduction(),Draw=Load->GetActualConsumption(),Clock=Turbine->GetCurrentPotential();
  Peak=FMath::Max(Peak,MW);Delivered=FMath::Max(Delivered,Draw);
  const int32 Ash=Fire->GetOutputInventory()->GetNumItems(UHWPartFlyAsh::StaticClass());
  const int32 Done=Crusher->GetOutputInventory()->GetNumItems(UHWPartCrush::StaticClass());
  const int32 BoilerWater=Fire->GetInputInventory()->GetNumItems(Water);
  const int32 Left=Fire->GetInputInventory()->GetNumItems(Coal);
  const int32 Steam=Turbine->GetInputInventory()->GetNumItems(UHWPartSteam::StaticClass());
  const int32 Cool=Turbine->GetInputInventory()->GetNumItems(Water);
  const int32 Cond=Turbine->GetOutputInventory()->GetNumItems(UHWPartCondensate::StaticClass());
  const bool Full=!Turbine->GetOutputInventory()->HasEnoughSpaceForStack(FInventoryStack(10000,UHWPartCondensate::StaticClass()));
  if(Seconds%5==0||Seconds==1){
   UE_LOG(LogHighwater,Display,TEXT("QA steam t=%d phase=%d primeL=%d feedL=%d coal=%d ash=%d steamL=%d coolantL=%d condensateL=%d full=%d clock=%.2f MW=%.3f draw=%.3f crusher=%d"),
    Seconds,Phase,Prime,BoilerWater,Left,Ash,Steam,Cool,Cond,int32(Full),Clock,MW,Draw,Done);
  }
  if(Seconds>360){SteamFail(TEXT("timeout"));return;}
  if(MW>150.f*Clock+.05f||MW<0.f){SteamFail(TEXT("power outside clock limit"));return;}
  // Limit fresh priming water to 14 charges. The last six boiler charges
  // cannot be made unless the condensate really returns through both pipes.
  if(Prime<140000&&BoilerWater<=18000&&!ReturnLine){
   const int32 More=FMath::Min(30000,140000-Prime);
   Prime+=Fire->GetInputInventory()->AddStack(FInventoryStack(More,Water),true);
  }
  if(Phase==0&&MW>149.f){
   if(Circuit->IsFuseTriggered())Circuit->ResetFuse();
   Crusher->SetIsProductionPaused(false);
   ++Phase;
  }
  if(Phase==1&&MW>149.f&&Circuit->IsFuseTriggered())Circuit->ResetFuse();
  if(Phase==1&&Delivered>3.9f&&Done>=4){
   UE_LOG(LogHighwater,Display,TEXT("QA steam isolated consumer supply=%.3f draw=%.3f product=%d"),Peak,Delivered,Done);
   Turbine->SetIsProductionPaused(true);
   ++Phase;StageTime=Seconds;
  }else if(Phase==2){
   if(MW>.01f){SteamFail(TEXT("paused power"));return;}
   if(Seconds-StageTime>=3){
    Turbine->SetPendingPotential(.5f);Turbine->SetIsProductionPaused(false);
    UE_LOG(LogHighwater,Display,TEXT("QA steam pause MW=%.3f"),MW);
    ++Phase;
   }
  }else if(Phase==3&&FMath::Abs(Clock-.5f)<.01f&&FMath::Abs(MW-75.f)<.05f){
   UE_LOG(LogHighwater,Display,TEXT("QA steam half speed MW=%.3f"),MW);
   Turbine->SetPendingPotential(1.f);
   ++Phase;
  }else if(Phase==4&&Full&&Steam>=8000&&Cool>=2000){
   if(MW>.01f){SteamFail(TEXT("blocked power"));return;}
   ReturnLine=SteamConnect(SteamPin(Turbine,true,0),SteamPin(Recovery,false,0),1);
   if(!ReturnLine){SteamFail(TEXT("return pipe"));return;}
   UE_LOG(LogHighwater,Display,TEXT("QA steam backpressure MW=%.3f condensateL=%d feedL=%d"),MW,Cond,Steam);
   ++Phase;StallAsh=Ash;
  }else if(Phase==5&&MW>149.f&&Ash>StallAsh&&Ash*10000>Prime){
   UE_LOG(LogHighwater,Display,TEXT("QA steam restarted MW=%.3f reusedL=%d"),MW,Ash*10000-Prime);
   ++Phase;
  }else if(Phase==6){
   if(!Left&&Ash==20&&Steam<8000&&MW==0.f)++Idle;else Idle=0;
   if(Idle<15)return;
   auto Stored=[](AFGBuildablePipeline* Tube){
    if(!IsValid(Tube)||!Tube->GetFluidBox())return -1.e9;
    double Litres=Tube->GetFluidBox()->Content*1000.;
    for(auto* End:{Tube->GetConnection0(),Tube->GetConnection1()}){
     auto* Port=Cast<UFGPipeConnectionFactory>(End->GetConnection());
     if(!Port||!Port->GetFluidBox())return -1.e9;
     Litres+=Port->GetFluidBox()->Content*1000.;
    }
    return Litres;
   };
   const int32 Cycles=(48000-Cool)/2000;
   const double SteamError=Steam+Stored(MainSteam)+Fire->GetOutputInventory()->GetNumItems(UHWPartSteam::StaticClass())-8000.*(Ash-Cycles);
   const double WaterError=Cond+BoilerWater+Stored(FeedLine)+Stored(ReturnLine)+Recovery->GetInputInventory()->GetNumItems(UHWPartCondensate::StaticClass())
    +Recovery->GetOutputInventory()->GetNumItems(Water)-Prime+10000.*(Ash-Cycles);
   UE_LOG(LogHighwater,Display,TEXT("QA steam balance steamErrorL=%.5f waterErrorL=%.5f starvedMW=%.3f"),SteamError,WaterError,MW);
   if(Cycles<15||(48000-Cool)%2000||FMath::Abs(SteamError)>2.||FMath::Abs(WaterError)>2.){
    SteamFail(TEXT("closed loop balance"));return;
   }
   UE_LOG(LogHighwater,Display,TEXT("QA steam complete circuits=3 pipes=3 peakMW=%.3f deliveredMW=%.3f product=%d ash=%d cycles=%d reusedL=%d"),
    Peak,Delivered,Done,Ash,Cycles,Ash*10000-Prime);
   FPlatformMisc::RequestExit(false);
  }
 }),1.f,true);
 return;
}
