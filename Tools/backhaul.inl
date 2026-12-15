// Two opposing machines leave enough space for a half-circle at each end.
// Once primed, the controller is read-only. No output is moved by the test.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterBackhaul")))
{
 auto Fail=[](const TCHAR* Stage){
  UE_LOG(LogHighwater,Error,TEXT("QA backhaul FAILED stage=%s"),Stage);
  FPlatformMisc::RequestExit(false);
 };
 const FVector Origin=Start+FVector(0,-1400,5200);
 auto Spawn=[B](UClass* Type,UClass* Build,const FVector& At,double Yaw=0.){
  const FTransform Pose(FRotator(0,Yaw,0),At);
  auto* Actor=B->BeginSpawnBuildable(Type,Pose);
  if(Actor){Actor->SetBuiltWithRecipe(Build);Actor->FinishSpawning(Pose);}
  return Actor;
 };
 auto Producer=[&](UClass* Job,const FVector& At,double Yaw)->AFGBuildableManufacturer*{
  for(const auto& Candidate:Cases)if(Candidate.Job==Job){
   if(!Candidate.Maker||!Candidate.Build||!R->IsRecipeAvailable(Job))return nullptr;
   auto* Unit=Cast<AFGBuildableManufacturer>(Spawn(Candidate.Maker,Candidate.Build,At,Yaw));
   if(!Unit)return nullptr;
   Unit->SetRecipe(Job);
   if(Unit->GetCurrentRecipe().Get()!=Job||!Unit->GetInputInventory()||!Unit->GetOutputInventory())return nullptr;
   return Unit;
  }
  return nullptr;
 };
 auto Energize=[&](AFGBuildableManufacturer* Unit,double Offset){
  const FVector At=Unit->GetActorLocation();
  auto* Supply=Spawn(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),At+FVector(0,Offset,0));
  auto* Cable=Cast<AFGBuildableWire>(Spawn(Wire,Power,At+FVector(0,Offset*.5,0)));
  auto* SourcePin=Supply?Supply->FindComponentByClass<UFGPowerConnectionComponent>():nullptr;
  auto* SinkPin=Unit->FindComponentByClass<UFGPowerConnectionComponent>();
  return Cable&&SourcePin&&SinkPin&&Cable->Connect(SourcePin,SinkPin);
 };
 // The order of components on the actor need not match its recipe products.
 // Use the index assigned by AFGBuildableManufacturer when SetRecipe ran.
 auto Port=[](AFGBuildableManufacturer* Unit,bool Sending,UClass* Item)->UFGFactoryConnectionComponent*{
  const auto* Plan=Unit->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
  const auto& Bill=Sending?Plan->GetProducts():Plan->GetIngredients();
  TInlineComponentArray<UFGFactoryConnectionComponent*> Ports(Unit);
  UFGFactoryConnectionComponent* Shared=nullptr;
  for(auto* P:Ports){
   if(P->GetDirection()!=(Sending?EFactoryConnectionDirection::FCD_OUTPUT:EFactoryConnectionDirection::FCD_INPUT))continue;
   const int32 Slot=P->GetInventoryAccessIndex();
   auto* Inventory=Sending?Unit->GetOutputInventory():Unit->GetInputInventory();
   UClass* Allowed=Inventory->IsValidIndex(Slot)?Inventory->GetAllowedItemOnIndex(Slot).Get():nullptr;
   if(!Allowed&&Bill.IsValidIndex(Slot))Allowed=Bill[Slot].ItemClass.Get();
   UE_LOG(LogHighwater,Display,TEXT("QA backhaul port job=%s name=%s slot=%d filter=%s"),
    *Unit->GetCurrentRecipe()->GetName(),*P->GetName(),Slot,*GetNameSafe(Allowed));
   if(Allowed==Item)return P;
   if(Slot==INDEX_NONE&&(!Sending||Bill.Num()==1))Shared=P;
  }
  return Shared;
 };
 auto* Frame=UHWPartPolishingPad::StaticClass();
 auto* Loaded=UHWPartSpentPad::StaticClass();
 auto* Cake=UHWPartOpticalFlat::StaticClass();
 auto* Sludge=UHWPartLensBlank::StaticClass();
 auto* Strip=Producer(UHWMakeSplitPad::StaticClass(),Origin,0.);
 if(!Strip||!Power||!Wire){Fail(TEXT("separator"));return;}
 auto* EmptyOut=Port(Strip,true,Frame);
 auto* CakeOut=Port(Strip,true,Cake);
 auto* LoadedIn=Port(Strip,false,Loaded);
 if(!EmptyOut||!CakeOut||EmptyOut==CakeOut||!LoadedIn){Fail(TEXT("separator ports"));return;}
 const double Side=EmptyOut->GetConnectorLocation().Y>CakeOut->GetConnectorLocation().Y?1.:-1.;
 // Highwater's hydraulic press discharges on local +X. Point it back
 // towards the separator, keeping the unloaded-pad loop on the other side.
 auto* Pack=Producer(UHWMakeUsedPad::StaticClass(),Origin+FVector(0,Side*3000.,0),180.);
 if(!Pack||!Energize(Strip,-Side*2600.)||!Energize(Pack,Side*2600.)){Fail(TEXT("assembler or power"));return;}
 auto* LoadedOut=Port(Pack,true,Loaded);
 auto* EmptyIn=Port(Pack,false,Frame);
 if(!LoadedOut||!EmptyIn){Fail(TEXT("assembler ports"));return;}
 auto* BoxKind=LoadClass<AFGBuildableStorage>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/StorageContainerMk1/Build_StorageContainerMk1.Build_StorageContainerMk1_C"));
 auto* BoxPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_StorageContainerMk1.Recipe_StorageContainerMk1_C"));
 auto* BeltKind=LoadClass<AFGBuildableConveyorBelt>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk3/Build_ConveyorBeltMk3.Build_ConveyorBeltMk3_C"));
 auto* BeltPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorBeltMk3.Recipe_ConveyorBeltMk3_C"));
 if(!BoxKind||!BoxPlan||!BeltKind||!BeltPlan){Fail(TEXT("transport classes"));return;}
 auto* Store=Cast<AFGBuildableStorage>(Spawn(BoxKind,BoxPlan,CakeOut->GetConnectorLocation()+FVector(2700,0,-100),-90.));
 if(!Store||!Store->GetStorageInventory()){Fail(TEXT("storage"));return;}
 UFGFactoryConnectionComponent* CakeIn=nullptr;
 TInlineComponentArray<UFGFactoryConnectionComponent*> BinPorts(Store);
 for(auto* P:BinPorts)if(P->GetDirection()==EFactoryConnectionDirection::FCD_INPUT)CakeIn=P;
 if(!CakeIn){Fail(TEXT("storage port"));return;}
 TArray<AFGBuildableConveyorBelt*> Roads;
 auto Link=[&](UFGFactoryConnectionComponent* From,UFGFactoryConnectionComponent* To,double Bow){
  const FVector Here=From->GetConnectorLocation(),Delta=To->GetConnectorLocation()-Here;
  const FTransform Pose(FRotator::ZeroRotator,Here);
  auto* Belt=Cast<AFGBuildableConveyorBelt>(B->BeginSpawnBuildable(BeltKind,Pose));
  if(!Belt)return false;
  Belt->SetBuiltWithRecipe(BeltPlan);
  auto* Spline=Belt->GetMutableSplinePointData();
  Spline->Reset();
  if(Bow!=0.){
   // Two quarter circles. Hermite tangents are three times the length of
   // cubic Bezier control handles. The midpoint interpolates the port heights.
   const double Radius=FMath::Abs(Delta.Y)*.5,Arm=1.65685424949*Radius;
   const FVector Tangent(Bow*Arm,0,0);
   Spline->Emplace(FVector::ZeroVector,Tangent);
   Spline->Emplace(Delta*.5+FVector(Bow*Radius,0,0),FVector(0,Delta.Y>0?Arm:-Arm,Delta.Z*.5));
   Spline->Emplace(Delta,-Tangent);
  }else{
   Spline->Emplace(FVector::ZeroVector,Delta);
   Spline->Emplace(Delta,Delta);
  }
  Belt->GetConnection0()->SetDirection(EFactoryConnectionDirection::FCD_INPUT);
  Belt->GetConnection1()->SetDirection(EFactoryConnectionDirection::FCD_OUTPUT);
  Belt->GetConnection0()->SetConnection(From);
  Belt->GetConnection1()->SetConnection(To);
  Belt->FinishSpawning(Pose);
  Roads.Add(Belt);
  UE_LOG(LogHighwater,Display,TEXT("QA backhaul belt=%d from=%s to=%s length=%.1f"),
   Roads.Num(),*From->GetName(),*To->GetName(),Belt->GetLength());
  return Belt->GetLength()>0&&From->GetConnection()==Belt->GetConnection0()&&To->GetConnection()==Belt->GetConnection1();
 };
 if(!Link(LoadedOut,LoadedIn,-1.)||!Link(EmptyOut,EmptyIn,1.)||!Link(CakeOut,CakeIn,0.)){
  Fail(TEXT("belt connection"));return;
 }
 auto* Feed=Pack->GetInputInventory();
 if(Feed->AddStack(FInventoryStack(12,Sludge))!=12||Feed->AddStack(FInventoryStack(1,Frame))!=1){
  Fail(TEXT("initial charge"));return;
 }
 UE_LOG(LogHighwater,Display,TEXT("QA backhaul started frame=1 blanks=12 belts=3 cakeSlot=%d frameSlot=%d"),
  CakeOut->GetInventoryAccessIndex(),EmptyOut->GetInventoryAccessIndex());
 W->GetWorldSettings()->SetTimeDilation(2.f);
 FTimerHandle Observe;
 W->GetTimerManager().SetTimer(Observe,FTimerDelegate::CreateWeakLambda(W,[Pack,Strip,Store,Roads,Frame,Loaded,Cake,Sludge,Fail,T=0,Last=-1]()mutable{
  ++T;
  if(!IsValid(Pack)||!IsValid(Strip)||!IsValid(Store)){Fail(TEXT("lost actor"));return;}
  const int32 Stock=Pack->GetInputInventory()->GetNumItems(Sludge);
  const int32 Returned=Pack->GetInputInventory()->GetNumItems(Frame);
  const int32 Delivered=Store->GetStorageInventory()->GetNumItems(Cake);
  int32 Pending=0;
  for(auto* Road:Roads){
   if(!IsValid(Road)){Fail(TEXT("lost belt"));return;}
   TArray<FConveyorBeltItem*> Cargo;
   Road->GetConveyorBeltItems(Cargo);
   Pending+=Cargo.Num();
  }
  if(T%10==0||Delivered!=Last||Returned){
   UE_LOG(LogHighwater,Display,TEXT("QA backhaul t=%d blanks=%d delivered=%d returned=%d moving=%d pack=%d strip=%d"),
    T,Stock,Delivered,Returned,Pending,int32(Pack->IsProducing()),int32(Strip->IsProducing()));
   Last=Delivered;
  }
  if(Delivered==12&&Returned==1&&Stock==0&&!Pending){
   int32 Tools=0,Residue=0;
   for(auto* Bag:{Pack->GetInputInventory(),Pack->GetOutputInventory(),Strip->GetInputInventory(),Strip->GetOutputInventory(),Store->GetStorageInventory()}){
    Tools+=Bag->GetNumItems(Frame)+Bag->GetNumItems(Loaded);
    Residue+=Bag->GetNumItems(Sludge)+Bag->GetNumItems(Cake);
   }
   if(Tools!=1||Residue!=12){Fail(TEXT("conservation"));return;}
   UE_LOG(LogHighwater,Display,TEXT("QA backhaul complete laps=4 belts=3 delivered=%d tools=%d remaining=%d t=%d"),Delivered,Tools,Stock,T);
   FPlatformMisc::RequestExit(false);
  }else if(T>=240){Fail(TEXT("timeout"));}
 }),1.f,true);
 return;
}
