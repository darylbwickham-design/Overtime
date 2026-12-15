if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterTransport")))
  {
   // Only the two sources are primed. Products have to travel through a real base-game belt and pipe.
   const FVector Base=Start+FVector(-1600,-3700,4000);
   TArray<AFGBuildableManufacturer*> Units;
   for(auto C:Cases)
   {
    int32 J=-1;
    if(C.Job==UHWMakeCrush::StaticClass())J=0;
    // Reuse the actual redirected recipe in the fixture's stock cases.
    if(C.Job&&C.Job->GetName()==TEXT("Recipe_IngotIron_C")){
     J=1;
     if(C.Maker!=AHWPlantHearth::StaticClass()||C.Build!=UHWPlaceHearth::StaticClass()){
      UE_LOG(LogHighwater,Error,TEXT("QA missing smelting furnace redirect"));return;
     }
    }
    if(C.Job==UHWMakeLiquidiron::StaticClass())J=2;
    if(C.Job==UHWMakeContinuousiron::StaticClass())J=3;
    if(J<0)continue;
    FVector Pos=Base+FVector((J%2)*3200,(J/2)*5500,0);
    auto Spawn=[B](UClass* Building,UClass* Build,FVector At){
     FTransform Pose(FRotator::ZeroRotator,At);
     auto* A=B->BeginSpawnBuildable(Building,Pose);
     if(A){A->SetBuiltWithRecipe(Build);A->FinishSpawning(Pose);}
     return A;
    };
    auto* A=Cast<AFGBuildableManufacturer>(Spawn(C.Maker,C.Build,Pos));
    auto* Supply=Spawn(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),Pos+FVector(0,2450,0));
    auto* Cable=Cast<AFGBuildableWire>(Spawn(Wire,Power,Pos+FVector(0,1200,0)));
    if(!A||!Supply||!Cable||!Cable->Connect(A->FindComponentByClass<UFGPowerConnectionComponent>(),Supply->FindComponentByClass<UFGPowerConnectionComponent>()))return;
    A->SetRecipe(C.Job);
    if(J==0||J==2){
     const auto Item=C.Job->GetDefaultObject<UFGRecipe>()->GetIngredients()[0].ItemClass;
     if(A->GetInputInventory()->AddStack(FInventoryStack(J==0?36:90,Item))!=(J==0?36:90))return;
    }
    if(Units.Num()<4)Units.SetNumZeroed(4);
    Units[J]=A;
   }
   if(Units.Num()!=4||Units.Contains(nullptr))return;
   auto Port=[](AFGBuildableManufacturer* A,EFactoryConnectionDirection Dir)->UFGFactoryConnectionComponent* {
    TInlineComponentArray<UFGFactoryConnectionComponent*> Ports(A);
    for(auto* P:Ports)if(P->GetDirection()==Dir)return P;
    return nullptr;
   };
   auto* Send=Port(Units[0],EFactoryConnectionDirection::FCD_OUTPUT);
   auto* Receive=Port(Units[1],EFactoryConnectionDirection::FCD_INPUT);
   auto* From=Units[2]->FindComponentByClass<UFGPipeConnectionComponent>();
   auto* To=Units[3]->FindComponentByClass<UFGPipeConnectionComponent>();
   if(!Send||!Receive||!From||!To)return;
   AFGBuildablePipeline* PipeSpan=nullptr;
   auto Link=[B,&PipeSpan](auto* Shape,UClass* Job,auto* Source,auto* Dest) {
    if(!Job||!Shape)return false;
    const FVector Origin=Source->GetConnectorLocation(false);
    const FVector Delta=Dest->GetConnectorLocation(false)-Origin;
    FTransform Pose(FRotator::ZeroRotator,Origin);
    auto* Piece=Cast<std::remove_pointer_t<decltype(Shape)>>(B->BeginSpawnBuildable(Shape->GetClass(),Pose));
    if(!Piece)return false;
    Piece->SetBuiltWithRecipe(Job);
    auto* Data=Piece->GetMutableSplinePointData();
    Data->Reset();Data->Emplace(FVector::ZeroVector,Delta);Data->Emplace(Delta,Delta);
    // A normal build gun assigns these directions in its conveyor hologram.
    if constexpr(std::is_same_v<decltype(Shape),AFGBuildableConveyorBelt*>)
    {
     Piece->GetConnection0()->SetDirection(EFactoryConnectionDirection::FCD_INPUT);
     Piece->GetConnection1()->SetDirection(EFactoryConnectionDirection::FCD_OUTPUT);
    }
    Piece->GetConnection0()->SetConnection(Source);
    Piece->GetConnection1()->SetConnection(Dest);
    Piece->FinishSpawning(Pose);
    if constexpr(std::is_same_v<decltype(Shape),AFGBuildableConveyorBelt*>)
     return Source->GetConnection()==Piece->GetConnection0()&&Dest->GetConnection()==Piece->GetConnection1();
    else {PipeSpan=Piece;return true;}
   };
   auto* BeltKind=LoadClass<AFGBuildableConveyorBelt>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk1/Build_ConveyorBeltMk1.Build_ConveyorBeltMk1_C"));
   auto* PipeKind=LoadClass<AFGBuildablePipeline>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C"));
   auto* BeltPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorBeltMk1.Recipe_ConveyorBeltMk1_C"));
   auto* PipePlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_Pipeline.Recipe_Pipeline_C"));
   if(!BeltKind||!PipeKind||!BeltPlan||!PipePlan)return;
   const bool Solid=Link(BeltKind->GetDefaultObject<AFGBuildableConveyorBelt>(),BeltPlan,Send,Receive);
   const bool Fluid=Link(PipeKind->GetDefaultObject<AFGBuildablePipeline>(),PipePlan,From,To);
   UE_LOG(LogHighwater,Display,TEXT("QA transport connected belt=%d pipe=%d"),int32(Solid),int32(Fluid));
   // The caster makes six per batch. At 96 an undrained 100 slot
   // cannot accept the next batch, even while the pipe is still feeding.
   auto* Drain=Port(Units[3],EFactoryConnectionDirection::FCD_OUTPUT);
   auto* BoxKind=LoadClass<AFGBuildableStorage>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/StorageContainerMk1/Build_StorageContainerMk1.Build_StorageContainerMk1_C"));
   auto* BoxPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_StorageContainerMk1.Recipe_StorageContainerMk1_C"));
   auto* Fast=LoadClass<AFGBuildableConveyorBelt>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk3/Build_ConveyorBeltMk3.Build_ConveyorBeltMk3_C"));
   auto* FastPlan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorBeltMk3.Recipe_ConveyorBeltMk3_C"));
   if(!Drain||!BoxKind||!BoxPlan||!Fast||!FastPlan)return;
   const FTransform At(FRotator(0,-90,0),Drain->GetConnectorLocation()+FVector(2100,0,-100));
   auto* Bin=Cast<AFGBuildableStorage>(B->BeginSpawnBuildable(BoxKind,At));
   if(!Bin)return;
   Bin->SetBuiltWithRecipe(BoxPlan);
   Bin->FinishSpawning(At);
   UFGFactoryConnectionComponent* Intake=nullptr;
   TInlineComponentArray<UFGFactoryConnectionComponent*> BinPorts(Bin);
   for(auto* P:BinPorts)if(P->GetDirection()==EFactoryConnectionDirection::FCD_INPUT)Intake=P;
   if(!Intake||!Bin->GetStorageInventory()||!Link(Fast->GetDefaultObject<AFGBuildableConveyorBelt>(),FastPlan,Drain,Intake))return;
   UE_LOG(LogHighwater,Display,TEXT("QA transport caster belt to storage=1"));
   W->GetWorldSettings()->SetTimeDilation(2.f);
   FTimerHandle Read;
   W->GetTimerManager().SetTimer(Read,FTimerDelegate::CreateWeakLambda(W,[Units,Bin,PipeSpan,T=0]()mutable{
    T+=10;
    auto Out=[&Units](int32 J){return Units[J]->GetOutputInventory()->GetNumItems(Units[J]->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetProducts()[0].ItemClass);};
    auto In=[&Units](int32 J){return Units[J]->GetInputInventory()->GetNumItems(Units[J]->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetIngredients()[0].ItemClass);};
    const int32 Stored=Bin->GetStorageInventory()->GetNumItems(Units[3]->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetProducts()[0].ItemClass);
    UE_LOG(LogHighwater,Display,TEXT("QA transport t=%d beltIron=%d pipeIron=%d ore=%d crush=%d hopper=%d rich=%d molten=%d ladle=%d buffered=%d"),T,Out(1),Stored,In(0),Out(0),In(1),In(2),Out(2),In(3),Out(3));
    if(T==100||T==140){
     const auto* Box=PipeSpan?PipeSpan->GetFluidBox():nullptr;
     auto Litres=[](AFGBuildableManufacturer* Plant){
       auto* PortBox=Plant->FindComponentByClass<UFGPipeConnectionFactory>();
       return PortBox&&PortBox->GetFluidBox()?PortBox->GetFluidBox()->Content*1000.f:-1.f;
     };
     UE_LOG(LogHighwater,Display,TEXT("QA molten residual t=%d pipeL=%.6f fromL=%.6f toL=%.6f"),T,Box?Box->Content*1000.f:-1.f,Litres(Units[2]),Litres(Units[3]));
     if(T==100){
      const auto Charge=Units[2]->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetIngredients()[0];
      const int32 Added=Units[2]->GetInputInventory()->AddStack(FInventoryStack(Charge.Amount,Charge.ItemClass));
      UE_LOG(LogHighwater,Display,TEXT("QA molten restart ore=%d"),Added);
     }else FPlatformMisc::RequestExit(false);
    }
   }),10.f,true);
   return;
  }
