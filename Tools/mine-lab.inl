// Opt-in isolated fixture. The same ordinary manufacturers and resource
// nodes as in play are used, with no artificial ore in either inventory.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterMine")))
{
 auto MineFail=[](const TCHAR* Reason){
  UE_LOG(LogHighwater,Error,TEXT("QA mine FAILED stage=%s"),Reason);
  FPlatformMisc::RequestExit(false);
 };
 auto* DrillPlan=UHWMakeMineIron::StaticClass();
 if(!R->IsRecipeAvailable(DrillPlan)||!Wire||!Power){MineFail(TEXT("unlock"));return;}
 const auto* JobData=DrillPlan->GetDefaultObject<UFGRecipe>();
 const auto OreType=JobData->GetProducts()[0].ItemClass;
 TArray<AFGResourceNode*> Seams;
 for(TActorIterator<AFGResourceNode> It(W);It;++It)
  if(It->GetResourceClass().Get()==OreType.Get()&&It->CanBecomeOccupied()&&It->HasAnyResources()&&It->CanPlaceResourceExtractor()&&!It->IsOccupied())
   Seams.Add(*It);
 // Select an isolated pair of placement sites. A second free seam in
 // range would be a legitimate alternative for the waiting head.
 AFGResourceNode* MineNode=nullptr;
 FVector MineSide(0,1200,0);
 double BestRange=TNumericLimits<double>::Max();
 const FVector Rise(0,0,1850);
 for(auto* Seam:Seams){
  const FVector Here=Seam->GetActorLocation();
  const double Range=FVector::DistSquared(Here,Start);
  if(Range>=BestRange)continue;
  for(const FVector Side:{FVector(0,1200,0),FVector(1310,0,0)}){
   bool Single=true;
   for(auto* Other:Seams)if(Other!=Seam){
    const FVector Loc=Other->GetActorLocation();
    if(FVector::DistSquared(Loc,Here+Rise+Side)<=2400.*2400.||FVector::DistSquared(Loc,Here+Rise-Side)<=2400.*2400.){Single=false;break;}
   }
   if(Single){MineNode=Seam;MineSide=Side;BestRange=Range;break;}
  }
 }
 if(!MineNode){MineFail(TEXT("no isolated iron seam"));return;}
 auto MineSpawn=[B](UClass* Kind,UClass* Plan,const FVector& At){
  const FTransform Pose(FRotator::ZeroRotator,At);
  auto* Obj=B->BeginSpawnBuildable(Kind,Pose);
  if(Obj){Obj->SetBuiltWithRecipe(Plan);Obj->FinishSpawning(Pose);}
  return Obj;
 };
 TArray<AHWMineHeadBase*> Heads;
 for(int32 K=0;K<2;++K){
  const FVector Outward=MineSide*(K?1.:-1.);
  const FVector At=MineNode->GetActorLocation()+Rise+Outward;
  auto* Head=Cast<AHWMineHeadBase>(MineSpawn(AHWPlantMineHead::StaticClass(),UHWPlaceMineHead::StaticClass(),At));
  auto* Mast=MineSpawn(AHWPlantHighMast::StaticClass(),UHWPlaceHighMast::StaticClass(),At+Outward*2.5);
  auto* Lead=Cast<AFGBuildableWire>(MineSpawn(Wire,Power,At+Outward));
  if(!Head||!Mast||!Lead||!Lead->Connect(Head->FindComponentByClass<UFGPowerConnectionComponent>(),Mast->FindComponentByClass<UFGPowerConnectionComponent>())){MineFail(TEXT("power"));return;}
  Head->SetRecipe(DrillPlan);
  const auto Tool=JobData->GetIngredients()[0];
  if(Head->GetCurrentRecipe().Get()!=DrillPlan||!Head->GetInputInventory()||!Head->GetOutputInventory()||
     Head->GetInputInventory()->AddStack(FInventoryStack(Tool.Amount,Tool.ItemClass))!=Tool.Amount){MineFail(TEXT("tools"));return;}
  Heads.Add(Head);
 }
 UE_LOG(LogHighwater,Display,TEXT("QA mine started heads=2 nodes=1 purity=%d"),int32(MineNode->GetResourcePurity()));
 W->GetWorldSettings()->SetTimeDilation(2.f);
 FTimerHandle MineWatch;
 W->GetTimerManager().SetTimer(MineWatch,FTimerDelegate::CreateWeakLambda(W,[MineFail,Heads,MineNode,JobData,Tick=0,Phase=0,OwnerIndex=int32(INDEX_NONE),Observed=0]()mutable{
  ++Tick;
  if(!IsValid(MineNode)||Tick>115){MineFail(TEXT("seam or timeout"));return;}
  const auto Primary=JobData->GetProducts()[0],Secondary=JobData->GetProducts()[1];
  const auto Tool=JobData->GetIngredients()[0],Fluid=JobData->GetIngredients()[1];
  const int32 Batch=Primary.Amount+Secondary.Amount;
  int32 Owners=0,Selected=INDEX_NONE;
  for(int32 K=0;K<2;++K){
   if(Phase==2&&K==OwnerIndex)continue;
   auto* Head=Heads[K];
   if(!IsValid(Head)){MineFail(TEXT("lost rig"));return;}
   auto* Seam=Head->BoundOreNode();
   if(Seam&&Seam!=MineNode){MineFail(TEXT("unexpected seam"));return;}
   if(Seam){++Owners;Selected=K;}
   const int32 Produced=Head->GetOutputInventory()->GetNumItems(Primary.ItemClass);
   if(!Seam&&(Produced||Head->ReservedOre()||Head->GetProductionProgress()>.001f)){MineFail(TEXT("unbound production"));return;}
   if(!Phase&&(Produced||Head->ReservedOre())){MineFail(TEXT("dry production"));return;}
  }
  if(Owners>1){MineFail(TEXT("duplicate occupancy"));return;}
  if(Tick<5)return;
  if(!Phase){
   if(Owners!=1||!MineNode->IsOccupied()){MineFail(TEXT("initial claim"));return;}
   OwnerIndex=Selected;
   for(auto* Head:Heads)
    if(Head->GetInputInventory()->AddStack(FInventoryStack(Fluid.Amount,Fluid.ItemClass))!=Fluid.Amount){MineFail(TEXT("water"));return;}
   Phase=1;
   UE_LOG(LogHighwater,Display,TEXT("QA mine exclusive=1 dry=1 owner=%d waterL=%d"),OwnerIndex,Fluid.Amount);
   return;
  }
  if(!Owners)return;
  if(!MineNode->IsOccupied()||Selected!=(Phase==1?OwnerIndex:1-OwnerIndex)){MineFail(TEXT("ownership"));return;}
  auto* Head=Heads[Selected];
  if(Head->ReservedOre()==Batch)Observed|=1<<Selected;
  const int32 MainQty=Head->GetOutputInventory()->GetNumItems(Primary.ItemClass);
  const int32 Fines=Head->GetOutputInventory()->GetNumItems(Secondary.ItemClass);
  if(Tick%3==0||MainQty)UE_LOG(LogHighwater,Display,TEXT("QA mine t=%d phase=%d index=%d power=%d rate=%.2f cycle=%.2f paid=%d progress=%.3f ore=%d fines=%d"),
   Tick,Phase,Selected,int32(Head->HasPower()),Head->NodeFactor(),Head->GetProductionCycleTime(),Head->ReservedOre(),Head->GetProductionProgress(),MainQty,Fines);
  if(!MainQty)return;
  if(MainQty!=Primary.Amount||Fines!=Secondary.Amount||Head->ReservedOre()||Head->GetInputInventory()->GetNumItems(Tool.ItemClass)||
     Head->GetInputInventory()->GetNumItems(Fluid.ItemClass)||!(Observed&(1<<Selected))){MineFail(TEXT("material balance"));return;}
  Head->Dismantle_Implementation();
  if(MineNode->IsOccupied()){MineFail(TEXT("dismantle lease"));return;}
  if(Phase==1){
   Phase=2;
   UE_LOG(LogHighwater,Display,TEXT("QA mine first released=1"));
  }else{
   UE_LOG(LogHighwater,Display,TEXT("QA mine complete heads=2 transfers=1 released=2 ore=%d fines=%d debited=%d"),2*MainQty,2*Fines,2*Batch);
   FPlatformMisc::RequestExit(false);
  }
 }),1.f,true);
 return;
}
