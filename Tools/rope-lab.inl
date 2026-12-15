// No conveyors in this test. Read and write the actual filtered belt slots.
// The second dispatch must stay at origin while the far belt is full.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterRope")))
{
 auto FailRope=[](const TCHAR* Reason){UE_LOG(LogHighwater,Error,TEXT("QA rope FAILED stage=%s"),Reason);FPlatformMisc::RequestExit(false);};
 auto SpawnRope=[B](UClass* Class,UClass* Recipe,const FVector& Pos){
  const FTransform Pose(FRotator::ZeroRotator,Pos);
  auto* Body=B->BeginSpawnBuildable(Class,Pose);
  if(Body){Body->SetBuiltWithRecipe(Recipe);Body->FinishSpawning(Pose);}
  return Body;
 };
 auto End=[&](double Dx){
  auto Pos=Start+FVector(Dx,0.,5000.);
  auto* Unit=Cast<AHWRopeBase>(SpawnRope(AHWPlantRopeway::StaticClass(),UHWPlaceRopeway::StaticClass(),Pos));
  auto* Gen=SpawnRope(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),Pos+FVector(0,3400,0));
  auto* Cable=Cast<AFGBuildableWire>(SpawnRope(Wire,Power,Pos+FVector(0,1700,0)));
  return Unit&&Gen&&Cable&&Cable->Connect(Unit->FindComponentByClass<UFGPowerConnectionComponent>(),Gen->FindComponentByClass<UFGPowerConnectionComponent>())?Unit:nullptr;
 };
 auto* A=End(-3400.);auto* Z=End(3400.);
 FString Status;
 if(!A||!Z||A->Link(A,Status)||!A->Link(Z,Status)||!A->Connected()||!HWRope::LinkedNear(W,Z->GetActorLocation(),100.)){FailRope(TEXT("pair"));return;}
 A->SetRecipe(UHWMakeLiftIronLoad::StaticClass());
 Z->SetRecipe(UHWMakeLiftCopperReturn::StaticClass());
 auto Ore=GetDefault<UHWMakeLiftIronLoad>()->GetIngredients()[0].ItemClass;
 auto Tool=GetDefault<UHWMakeLiftIronReturn>()->GetIngredients()[0].ItemClass;
 if(!A->GetInputInventory()||!Z->GetInputInventory()||A->GetInputInventory()->AddStack(FInventoryStack(72,Ore))!=72){FailRope(TEXT("load"));return;}
 W->GetWorldSettings()->SetTimeDilation(2.f);
 FTimerHandle CheckTrip;
 W->GetTimerManager().SetTimer(CheckTrip,FTimerDelegate::CreateWeakLambda(W,[A,Z,Ore,Tool,FailRope,Phase=0,Ticks=0,At=0,P=0.f]()mutable{
  if(++Ticks>240){FailRope(TEXT("timeout"));return;}
  auto* In=A->GetInputInventory();auto* Back=A->GetOutputInventory();
  auto* Reply=Z->GetInputInventory();auto* Delivery=Z->GetOutputInventory();
  const int32 Count=In->GetNumItems(Ore),Goods=Delivery->GetNumItems(Ore),Spares=Back->GetNumItems(Tool);
  if(Ticks%6==0)UE_LOG(LogHighwater,Display,TEXT("QA rope t=%d step=%d powered=%d/%d ore=%d/%d tools=%d %s"),Ticks,Phase,int32(A->HasPower()),int32(Z->HasPower()),Count,Goods,Spares,*A->RopeStatus());
  if(Phase==0&&Ticks>=10){
   if(Count!=72||Goods||Spares||A->Held()){FailRope(TEXT("unmatched"));return;}
   Z->SetRecipe(UHWMakeLiftIronReturn::StaticClass());
   if(Reply->AddStack(FInventoryStack(2,Tool))!=2){FailRope(TEXT("reply"));return;}
   Phase=1;
  }else if(Phase==1&&A->GetProductionProgress()>.36f){
   if(A->Held()!=72||Count!=72||Spares||Goods){FailRope(TEXT("departure"));return;}
   Z->SetIsProductionPaused(true);At=Ticks;P=A->GetProductionProgress();Phase=2;
  }else if(Phase==2&&Ticks>At+6){
   if(A->GetProductionProgress()!=P||Count!=72||Goods){FailRope(TEXT("standby"));return;}
   Z->SetIsProductionPaused(false);Phase=3;
  }else if(Phase==3&&Spares){
   if(Goods!=72||Count||Spares!=2||Reply->GetNumItems(Tool)){FailRope(TEXT("delivery"));return;}
   if(In->AddStack(FInventoryStack(72,Ore))!=72){FailRope(TEXT("second"));return;}
   Delivery->AddStack(FInventoryStack(1000,Ore),true);
   At=Ticks;Phase=4;
  }else if(Phase==4&&Ticks>At+18){
   if(Count!=72||A->Held()||Goods<72){FailRope(TEXT("backpressure"));return;}
   Delivery->Remove(Ore,Goods);Phase=5;
  }else if(Phase==5&&A->GetProductionProgress()>.25f){
   A->DisconnectSpan();
   if(Count!=72||A->Connected()||Z->Connected()||Goods){FailRope(TEXT("cancel"));return;}
   At=Ticks;Phase=6;
  }else if(Phase==6&&Ticks>At+62){
   if(Count!=72||Goods||Spares!=2){FailRope(TEXT("unpaired production"));return;}
   UE_LOG(LogHighwater,Display,TEXT("QA rope complete metres=68 out=72 return=2 mismatched=0 standby=1 blocked=1 cancel=72 phantom=0"));
   FPlatformMisc::RequestExit(false);
  }
 }),.5f,true);
 return;
}
