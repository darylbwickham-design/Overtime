#include "FGCharacterPlayer.h"
#include "ShoppingList/FGShoppingListComponent.h"

// Run only recipes that this player can already select. Jobs are a snapshot
// of pinned costs, never a live link to containers or to another player's list.
FString AHWFieldStand::PlanList(AFGPlayerController* PC,AFGCharacterPlayer* Player)
{
 if(!HasAuthority()||!PC||!Player)return TEXT("No player inventory.");
 if(!PendingJobs.IsEmpty())return TEXT("Order already queued. Shift+F6 to leave list mode.");
 if(IsProducing()||GetProductionProgress()>.0001f||!GetInputInventory()||!GetOutputInventory()||
    !GetInputInventory()->IsEmpty()||!GetOutputInventory()->IsEmpty())return TEXT("Finish the cycle and empty both trays first.");
 auto* List=UFGShoppingListComponent::GetShoppingListComponent(PC);
 if(!List)return TEXT("Shopping list unavailable.");
 TMap<UClass*,int32> Need;
 for(auto Row:List->GetShoppingListCost())if(Row.ItemClass&&Row.Amount>0)
  Need.FindOrAdd(Row.ItemClass.Get())+=FMath::Min(100000,Row.Amount);
 auto* Bag=Player->GetInventory();
 TArray<TSubclassOf<UFGRecipe>> Available;
 GetAvailableRecipes(Available);
 // Expand consumers before suppliers and record each carried stack only once.
 // Insert jobs at the front so that the next operation always has its feed.
 TSet<UClass*> Accounted;
 auto Deficit=[&](UClass* Item){
  int32& N=Need.FindOrAdd(Item);
  if(Bag&&!Accounted.Contains(Item)){
   Accounted.Add(Item);
   N-=Bag->GetNumItems(Item);
  }
  return FMath::Max(0,N);
 };
 auto Schedule=[&](UClass* Job,bool Kit=false){
  const auto* Recipe=Job->GetDefaultObject<UFGRecipe>();
  int32 Runs=MAX_int32;
  for(const auto& Out:Recipe->GetProducts()){
   const int32 Count=Deficit(Out.ItemClass.Get());
   int32 Units=FMath::DivideAndRoundUp(Count,Out.Amount);
   if(Kit){
    const int32 Spare=Job==UHWMakeFieldOrder::StaticClass()&&Out.ItemClass==UHWProductIronPlate::StaticClass()?1:0;
    Units=Count/(Out.Amount-Spare);
   }
   Runs=FMath::Min(Runs,Units);
  }
  if(Runs<=0||Runs==MAX_int32)return;
  for(auto Out:Recipe->GetProducts())Need.FindOrAdd(Out.ItemClass.Get())-=Runs*Out.Amount;
  for(auto In:Recipe->GetIngredients())Need.FindOrAdd(In.ItemClass.Get())+=Runs*In.Amount;
  if(Available.Contains(TSubclassOf<UFGRecipe>(Job))){
   PendingJobs.Insert(TSubclassOf<UFGRecipe>(Job),0);
   PendingAmounts.Insert(Runs,0);
  }
 };
 Schedule(UHWMakeFieldOrder::StaticClass(),true);
 Schedule(UHWMakeFieldTools::StaticClass(),true);
 const auto* Manager=AFGSchematicManager::Get(GetWorld());
 if(Manager&&Manager->IsSchematicPurchased(UHWWorkshopDrives::StaticClass())){
  Schedule(UHWMakeFieldDPARepairKit::StaticClass());
  Schedule(UHWMakeFieldDPUSurveytools::StaticClass());
  Schedule(UHWMakeFieldGritBond::StaticClass());
 }
 Schedule(UHWMakeFieldGauze::StaticClass());
 for(UClass* Job:{UHWMakeFieldBlankPlate::StaticClass(),UHWMakeFieldSheet::StaticClass(),
   UHWMakeFieldBar::StaticClass(),UHWMakeFieldChannel::StaticClass(),UHWMakeFieldSpindle::StaticClass(),
   UHWMakeFieldGear::StaticClass(),UHWMakeFieldFlywheel::StaticClass(),UHWMakeFieldRivets::StaticClass(),
   UHWMakeFieldCable::StaticClass(),UHWMakeFieldWire::StaticClass(),UHWMakeFieldWireRod::StaticClass(),
   UHWMakeFieldMix::StaticClass(),UHWMakeFieldCutCore::StaticClass(),UHWMakeFieldMeal::StaticClass(),
   UHWMakeFieldCopper::StaticClass(),UHWMakeFieldCopperBreak::StaticClass(),
   UHWMakeFieldIron::StaticClass(),UHWMakeFieldCrush::StaticClass()})Schedule(Job);
 if(PendingJobs.IsEmpty())return TEXT("No outstanding supported items for this stand.");
 Batches.Store(0);
 StartNextOrder();
 return TEXT("Shopping list loaded. Feed only the displayed amount.");
}
void AHWFieldStand::StartNextOrder()
{
 if(PendingJobs.IsEmpty()||PendingJobs.Num()!=PendingAmounts.Num()||IsProducing()||
   !GetInputInventory()||!GetOutputInventory()||!GetInputInventory()->IsEmpty()||!GetOutputInventory()->IsEmpty())return;
 auto Job=PendingJobs[0];
 if(!Job){PendingJobs.Reset();PendingAmounts.Reset();return;}
 TGuardValue<bool> Changing(ChangingOrder,true);
 if(GetCurrentRecipe()!=Job)SetRecipe(Job);
 if(GetCurrentRecipe()!=Job)return;
 Batches.Store(PendingAmounts[0]);
 PendingJobs.RemoveAt(0);PendingAmounts.RemoveAt(0);
 if(Slot<0)Slot=-1;
 if(IsProductionPaused())SetIsProductionPaused(false);
}
FString UHWWorkshopRemote::FitBelt()
{
 auto* PC=GetOwnerPlayerController();
 if(!PC)return TEXT("No controller.");
 FVector Eye;FRotator Facing;PC->GetPlayerViewPoint(Eye,Facing);
 FHitResult Hit;
 GetWorld()->LineTraceSingleByChannel(Hit,Eye,Eye+Facing.Vector()*1800.,ECC_Visibility,
  FCollisionQueryParams(SCENE_QUERY_STAT(WorkshopBelt),false,GetOwnerPlayerCharacter()));
 auto* Machine=Cast<AHWMachine>(Hit.GetActor());
 if(!Machine||Machine->IsA<AHWFieldStand>()||!Machine->GetCurrentRecipe())return TEXT("Aim at an Overtime factory machine with a recipe.");
 if(!Machine->GetCanChangePotential())return TEXT("This machine has a fixed speed.");
 const auto* Recipe=Machine->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
 float Largest=0;
 for(auto In:Recipe->GetIngredients())if(UFGItemDescriptor::GetForm(In.ItemClass)==EResourceForm::RF_SOLID)
  Largest=FMath::Max(Largest,float(In.Amount));
 for(auto Out:Recipe->GetProducts())if(UFGItemDescriptor::GetForm(Out.ItemClass)==EResourceForm::RF_SOLID)
  Largest=FMath::Max(Largest,Out.Amount*(1.f+Machine->GetPendingProductionBoost()));
 if(Largest<=0)return TEXT("No solid ingredients or products.");
 const float Seconds=Machine->GetDefaultProductionCycleTime();
 if(Seconds<=0)return TEXT("Select a recipe first.");
 const float Rate=Largest*60.f/Seconds;
 const int32 Limits[]={60,120,270,480,780,1200};
 float Desired=1.f;
 int32 Selected=0;
 for(int32 Cap:Limits){
  const float Ratio=Cap/Rate;
  if(Ratio>=1.f||Ratio<Machine->GetCurrentMinPotential())continue;
  if(Machine->GetPendingPotential()>=.99999f||Ratio>Machine->GetPendingPotential()+.00001f){
   Desired=Ratio;Selected=Cap;break;
  }
 }
 Machine->SetPendingPotential(FMath::Clamp(Desired,Machine->GetCurrentMinPotential(),Machine->GetCurrentMaxPotential()));
 return FString::Printf(TEXT("%s   /   %.2f%%   /   %.1f items per minute"),
  Selected?*FString::Printf(TEXT("Belt %d"),Selected):TEXT("Full speed"),Machine->GetPendingPotential()*100.f,Rate*Machine->GetPendingPotential());
}
