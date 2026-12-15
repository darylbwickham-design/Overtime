// Only included by the isolated fixture generator after the lab guards.
// Invoke with -HighwaterLab -HighwaterCivil in a throwaway new session.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterCivil")))
{
 auto CivilFail=[](const TCHAR* Reason){
  UE_LOG(LogHighwater,Error,TEXT("QA civil FAILED %s"),Reason);
  FPlatformMisc::RequestExit(false);
 };
 auto* Yard=AHWStockyard::Get(W);
 auto* Builder=Cast<AFGCharacterPlayer>(W->GetFirstPlayerController()->GetPawn());
 if(!Yard||!Builder||!Builder->GetInventory()||Yard->GetLots()!=1){CivilFail(TEXT("local player"));return;}
 auto CivilSpawn=[B](const TCHAR* Path,const FVector& At)->AFGBuildable*{
  auto* Build=LoadClass<UFGRecipe>(nullptr,Path);
  if(!Build)return nullptr;
  const auto& Goods=Build->GetDefaultObject<UFGRecipe>()->GetProducts();
  if(Goods.Num()!=1||!Goods[0].ItemClass||!Goods[0].ItemClass->IsChildOf(UFGBuildingDescriptor::StaticClass()))return nullptr;
  const auto Type=UFGBuildingDescriptor::GetBuildableClass(Goods[0].ItemClass.Get());
  if(!Type)return nullptr;
  const FTransform Pose(FRotator::ZeroRotator,At);
  auto* Unit=B->BeginSpawnBuildable(Type,Pose);
  if(Unit){Unit->SetBuiltWithRecipe(Build);Unit->FinishSpawning(Pose);}
  return Unit;
 };
 const TCHAR* StorePlan=TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_StorageContainerMk1.Recipe_StorageContainerMk1_C");
 const TCHAR* BasePlan=TEXT("/Game/FactoryGame/Recipes/Buildings/Foundations/Recipe_Foundation_8x1_01.Recipe_Foundation_8x1_01_C");
 const TCHAR* WalkPlan=TEXT("/Game/FactoryGame/Recipes/Buildings/Walkways/Recipe_Walkway_Straight.Recipe_Walkway_Straight_C");
 auto* Merger=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_ConveyorAttachmentMerger.Recipe_ConveyorAttachmentMerger_C"));
 if(!Merger){CivilFail(TEXT("merger"));return;}
 const auto CivilCost=Merger->GetDefaultObject<UFGRecipe>()->GetIngredients();
 auto* Idler=UHWPartIdler::StaticClass();
 if(CivilCost.Num()!=1||CivilCost[0].ItemClass.Get()!=Idler||CivilCost[0].Amount!=1){CivilFail(TEXT("merger bill"));return;}
 auto* Bag=Builder->GetInventory();
 if(Bag->GetNumItems(Idler)!=0){CivilFail(TEXT("requires fresh save"));return;}
 const FVector A=Start+FVector(1800,1800,600),D=Start+FVector(-1800,1800,600),E=Start+FVector(1800,-1800,600);
 auto* Plain=Cast<AFGBuildableStorage>(CivilSpawn(StorePlan,A));
 auto* Ignore=Cast<AFGBuildableStorage>(CivilSpawn(StorePlan,Start+FVector(-1800,-1800,600)));
 auto* Away=Cast<AFGBuildableStorage>(CivilSpawn(StorePlan,Start+FVector(6600,0,600)));
 CivilSpawn(BasePlan,D-FVector(0,0,100));
 CivilSpawn(BasePlan,E-FVector(0,0,100));
 CivilSpawn(WalkPlan,E+FVector(600,0,0));
 auto* Slab=Cast<AFGBuildableStorage>(CivilSpawn(StorePlan,D));
 auto* Deck=Cast<AFGBuildableStorage>(CivilSpawn(StorePlan,E));
 for(auto* Box:{Plain,Ignore,Away,Slab,Deck}){
  if(!Box||!Box->GetStorageInventory()||Box->GetStorageInventory()->AddStack(FInventoryStack(12,Idler),true)!=12){
   CivilFail(TEXT("load stock"));return;
  }
 }
 FTimerHandle CivilSettle;
 W->GetTimerManager().SetTimer(CivilSettle,FTimerDelegate::CreateWeakLambda(W,[=](){
  if(!IsValid(Builder)||!IsValid(Yard)||!IsValid(Bag)){CivilFail(TEXT("player"));return;}
  for(auto* Box:{Plain,Ignore,Away,Slab,Deck})if(!IsValid(Box)||!IsValid(Box->GetStorageInventory())){CivilFail(TEXT("storage"));return;}
  FString Receipt;
  auto Issue=[&](){return Yard->Request(Builder,CivilCost,false,Receipt);};
  auto Qty=[Idler](AFGBuildableStorage* Box){return Box->GetStorageInventory()->GetNumItems(Idler);};
  if(Issue()||!Yard->Toggle(Away)||Issue()||!Yard->Toggle(Plain)){CivilFail(TEXT("remote or unmarked"));return;}
  Yard->CycleLots();Yard->CycleLots();Yard->CycleLots();
  if(Yard->GetLots()!=8||Yard->GetLimit(Plain)!=1){CivilFail(TEXT("plain site"));return;}
  if(Yard->Request(Builder,CivilCost,true,Receipt)||Bag->GetNumItems(Idler)!=0){CivilFail(TEXT("survey"));return;}
  auto* Source=Plain->GetStorageInventory();
  Source->SetLocked(true);
  const int32 Locked=Issue();
  Source->SetLocked(false);
  if(Locked||Qty(Plain)!=12){CivilFail(TEXT("inventory lock"));return;}
  const int32 Once=Issue();
  if(Once!=1||Issue()!=0||Qty(Plain)!=11||Bag->GetNumItems(Idler)!=1){
   UE_LOG(LogHighwater,Display,TEXT("QA civil receipt %s"),*Receipt);
   CivilFail(TEXT("single charge or repeat"));return;
  }
  if(!Yard->Toggle(Plain)||Yard->IsMarked(Plain)||!Yard->Toggle(Slab)||Yard->GetLimit(Slab)!=2||Issue()!=1){
   CivilFail(TEXT("foundation"));return;
  }
  if(!Yard->Toggle(Deck)||Yard->GetLimit(Deck)!=4||Issue()!=2||Issue()!=0){CivilFail(TEXT("walkway"));return;}
  const int32 Received=Bag->GetNumItems(Idler);
  const int32 Stores=Qty(Plain)+Qty(Slab)+Qty(Deck)+Qty(Away)+Qty(Ignore);
  if(Received!=4||Qty(Ignore)!=12||Qty(Away)!=12||Stores+Received!=60){CivilFail(TEXT("conservation"));return;}
  auto Depot=[B,E](double X){
   FTransform F(FRotator::ZeroRotator,E+FVector(X,0,1520));
   auto* Station=Cast<AHWRopeBase>(B->BeginSpawnBuildable(AHWPlantRopeway::StaticClass(),F));
   if(Station){Station->SetBuiltWithRecipe(UHWPlaceRopeway::StaticClass());Station->FinishSpawning(F);}
   return Station;
  };
  auto* NearEnd=Depot(2100.);
  auto* FarEnd=Depot(8500.);
  FString Result;
  if(!NearEnd||!FarEnd||!NearEnd->Link(FarEnd,Result)||Yard->GetLimit(Deck)!=8||Issue()!=4||Issue()!=0||Bag->GetNumItems(Idler)!=8){CivilFail(TEXT("freight site"));return;}
  FarEnd->DisconnectSpan();
  if(Yard->GetLimit(Deck)!=4||Qty(Plain)+Qty(Slab)+Qty(Deck)+Qty(Away)+Qty(Ignore)!=52){CivilFail(TEXT("unlink"));return;}
  UE_LOG(LogHighwater,Display,TEXT("QA civil complete stages=1/2/4/8 repeat=0 locked=0 remote=0 unmarked=0 received=8 remaining=52"));
  FPlatformMisc::RequestExit(false);
 }),2.f,false);
 return;
}
