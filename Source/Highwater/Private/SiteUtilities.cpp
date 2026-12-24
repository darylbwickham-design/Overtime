#include "SiteUtilities.h"
#include "WorksCatalog.h"
#include "Engine/World.h"
#include "FGRecipeManager.h"
#include "FGSchematicManager.h"
#include "UObject/UnrealType.h"

namespace HWUtilities
{
 struct FEntry
 {
  const TCHAR* Name;
  const TCHAR* Title;
  UClass* Plan;
  int First;
  bool Optional;
  TWeakObjectPtr<UClass> Original;
 };

 // The automatic pole and wire child holograms check the exact recipe class.
 // Redirect only factory defaults that still point to our replaced plans.
 static void LinkChildren(const FEntry& Entry,const TMap<UClass*,UClass*>& Changes)
 {
  auto* Plan=Entry.Plan->GetDefaultObject<UHWPlan>();
  if(Plan->GetProducts().IsEmpty())return;
  UClass* Product=Plan->GetProducts()[0].ItemClass.Get();
  if(!Product||!Product->IsChildOf(UFGBuildDescriptor::StaticClass()))return;
  UClass* Hologram=UFGBuildDescriptor::GetHologramClass(Product);
  if(!Hologram||!Hologram->GetPathName().StartsWith(TEXT("/Game/FactoryGame/")))return;
  auto* Defaults=Hologram->GetDefaultObject();
  for(const TCHAR* Field:{TEXT("mDefaultPowerPoleRecipe"),TEXT("mDefaultPowerPoleWallRecipe"),TEXT("mDefaultPowerLineRecipe")}){
   auto* Property=FindFProperty<FClassProperty>(Hologram,Field);
   if(!Property)continue;
   UClass* Child=Cast<UClass>(Property->GetObjectPropertyValue_InContainer(Defaults));
   if(auto* Replacement=Changes.Find(Child))Property->SetObjectPropertyValue_InContainer(Defaults,*Replacement);
  }
 }

 static bool Configure(TArrayView<FEntry> Entries)
 {
  auto* Gun=LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Equipment/BuildGun/BP_BuildGun.BP_BuildGun_C"));
  if(!Gun)return false;
  TMap<UClass*,UClass*> Changes;
  for(auto& Entry:Entries){
   const FString Path=FString::Printf(TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_%s.Recipe_%s_C"),Entry.Name,Entry.Name);
   auto* Original=LoadClass<UFGRecipe>(nullptr,*Path);
   Entry.Original=Original;
   if(!Original)continue;
   auto* Template=Original->GetDefaultObject<UFGRecipe>();
   if(Template->GetProducts().IsEmpty()||Template->GetIngredients().IsEmpty())continue;
   auto* Plan=Entry.Plan->GetDefaultObject<UHWPlan>();
   // Copy grouping, gameplay tags, sorting priority and customizer metadata
   // along with the bill already remapped by the Overtime stock catalogue.
   for(TFieldIterator<FProperty> It(UFGRecipe::StaticClass(),EFieldIteratorFlags::ExcludeSuper);It;++It)
    It->CopyCompleteValue_InContainer(Plan,Template);
   FBill Needs=Template->GetIngredients();
   if(Entry.Plan==UHWUtilityPowerLine::StaticClass()&&Needs.Num()==1)
    Needs[0].ItemClass=UHWProductCable::StaticClass();
   Plan->Setup(Entry.Title,Needs,Template->GetProducts(),Template->GetManufacturingDuration(),Gun);
   Changes.Add(Original,Entry.Plan);
  }
  for(const auto& Entry:Entries)if(Changes.Contains(Entry.Original.Get()))LinkChildren(Entry,Changes);
  UE_LOG(LogHighwater,Display,TEXT("Outpost utility plans configured %d/%d"),Changes.Num(),Entries.Num());
  return true;
 }
}

static TArrayView<HWUtilities::FEntry> UtilityEntries()
{
 // Mandatory orders are one-based after delivery. Research, shop and
 // elective milestone rewards still require the corresponding purchase.
 static HWUtilities::FEntry Entries[]={
  {TEXT("PowerLine"),TEXT("Grid Feeder Cable"),UHWUtilityPowerLine::StaticClass(),2,false,{}},
  {TEXT("PowerPoleMk1"),TEXT("Field Distribution Pole"),UHWUtilityPowerPoleMk1::StaticClass(),3,false,{}},
  {TEXT("PowerPoleMk2"),TEXT("Distribution Pole Mk.2"),UHWUtilityPowerPoleMk2::StaticClass(),3,true,{}},
  {TEXT("PowerPoleMk3"),TEXT("Distribution Pole Mk.3"),UHWUtilityPowerPoleMk3::StaticClass(),3,true,{}},
  {TEXT("PowerPoleWall"),TEXT("Wall Tap"),UHWUtilityPowerPoleWall::StaticClass(),3,true,{}},
  {TEXT("PowerPoleWallMk2"),TEXT("Wall Tap Mk.2"),UHWUtilityPowerPoleWallMk2::StaticClass(),3,true,{}},
  {TEXT("PowerPoleWallMk3"),TEXT("Wall Tap Mk.3"),UHWUtilityPowerPoleWallMk3::StaticClass(),3,true,{}},
  {TEXT("PowerPoleWallDouble"),TEXT("Through-Wall Tap"),UHWUtilityPowerPoleWallDouble::StaticClass(),3,true,{}},
  {TEXT("PowerPoleWallDoubleMk2"),TEXT("Through-Wall Tap Mk.2"),UHWUtilityPowerPoleWallDoubleMk2::StaticClass(),3,true,{}},
  {TEXT("PowerPoleWallDoubleMk3"),TEXT("Through-Wall Tap Mk.3"),UHWUtilityPowerPoleWallDoubleMk3::StaticClass(),3,true,{}},
  {TEXT("PowerTower"),TEXT("Transmission Pylon"),UHWUtilityPowerTower::StaticClass(),9,true,{}},
  {TEXT("PowerTowerPlatform"),TEXT("Service Pylon"),UHWUtilityPowerTowerPlatform::StaticClass(),9,true,{}},
  {TEXT("PowerStorageMk1"),TEXT("Accumulator Bank"),UHWUtilityPowerStorageMk1::StaticClass(),9,true,{}},
  {TEXT("PowerSwitch"),TEXT("Feeder Isolator"),UHWUtilityPowerSwitch::StaticClass(),3,true,{}},
  {TEXT("PriorityPowerSwitch"),TEXT("Load Shedding Relay"),UHWUtilityPriorityPowerSwitch::StaticClass(),3,true,{}},
  {TEXT("RadarTower"),TEXT("Survey Array"),UHWUtilityRadarTower::StaticClass(),3,true,{}},
  {TEXT("GeneratorBiomass_Automated"),TEXT("Field Biomass Dynamo"),UHWUtilityGeneratorBiomass_Automated::StaticClass(),3,false,{}},
  {TEXT("GeneratorCoal"),TEXT("Steam Turbine Station"),UHWUtilityGeneratorCoal::StaticClass(),10,false,{}},
  {TEXT("GeneratorFuel"),TEXT("Liquid Fuel Turbine"),UHWUtilityGeneratorFuel::StaticClass(),14,true,{}},
  {TEXT("GeneratorNuclear"),TEXT("Fission Turbine Station"),UHWUtilityGeneratorNuclear::StaticClass(),22,false,{}},
  {TEXT("GeneratorGeoThermal"),TEXT("Geothermal Turbine"),UHWUtilityGeneratorGeoThermal::StaticClass(),3,true,{}},
  {TEXT("WaterPump"),TEXT("Surface Water Intake"),UHWUtilityWaterPump::StaticClass(),10,false,{}},
  {TEXT("PipelinePump"),TEXT("Inline Booster Pump"),UHWUtilityPipelinePump::StaticClass(),10,false,{}},
  {TEXT("PipelinePumpMK2"),TEXT("High Head Booster Pump"),UHWUtilityPipelinePumpMK2::StaticClass(),14,true,{}},
  {TEXT("OilPump"),TEXT("Crude Pumpjack"),UHWUtilityOilPump::StaticClass(),15,false,{}},
  {TEXT("FrackingSmasher"),TEXT("Well Pressure Station"),UHWUtilityFrackingSmasher::StaticClass(),20,false,{}},
  {TEXT("FrackingExtractor"),TEXT("Wellhead Collector"),UHWUtilityFrackingExtractor::StaticClass(),20,false,{}},
  {TEXT("ResourceSink"),TEXT("Surplus Reclaimer"),UHWUtilityResourceSink::StaticClass(),3,true,{}},
  {TEXT("ResourceSinkShop"),TEXT("Salvage Exchange"),UHWUtilityResourceSinkShop::StaticClass(),3,true,{}},
 };
 return MakeArrayView(Entries);
}

TMap<UClass*,UClass*> HWUtilityReplacements()
{
 TMap<UClass*,UClass*> Result;
 auto Entries=UtilityEntries();
 if(HWUtilities::Configure(Entries))
  for(const auto& E:Entries)if(E.Original.IsValid()&&!E.Plan->GetDefaultObject<UHWPlan>()->GetProducts().IsEmpty())Result.Add(E.Original.Get(),E.Plan);
 return Result;
}
extern int HWTraining(UWorld* World);
void HWOutpostUtilities(UWorld* World,int Order)
{
 if(!World||World->GetNetMode()==NM_Client)return;
 auto* RM=AFGRecipeManager::Get(World);
 auto* SM=AFGSchematicManager::Get(World);
 if(!RM||!SM)return;
 auto Entries=UtilityEntries();
 const int Course=HWTraining(World);
 static TWeakObjectPtr<AFGRecipeManager> Configured;
 static TArray<TWeakObjectPtr<UClass>> Previous;
 static TSet<FName> Entitled;
 if(Configured.Get()!=RM){
  Previous.Reset();Entitled.Reset();
  if(!HWUtilities::Configure(Entries))return;
  Configured=RM;
 }
 FSteps Bought;
 SM->GetAllPurchasedSchematics(Bought);
 bool Changed=Previous.Num()!=Bought.Num();
 for(int I=0;!Changed&&I<Bought.Num();++I)Changed=Previous[I].Get()!=Bought[I].Get();
 if(Changed){
  Previous.Reset();Entitled.Reset();
  for(auto Step:Bought){
   Previous.Emplace(Step.Get());
   if(!Step)continue;
   for(auto* Unlock:UFGSchematic::GetUnlocks(Step))if(auto* Grant=Cast<UFGUnlockRecipe>(Unlock))
    for(auto Recipe:Grant->GetRecipesToUnlock())if(Recipe)Entitled.Add(Recipe->GetFName());
  }
 }
 const auto& Current=RM->GetAllAvailableRecipes();
 FPlans Hide,Show;
 for(auto Plan:Current)if(Plan&&Plan->GetFName()==TEXT("Recipe_AlienPowerBuilding_C"))Hide.Add(Plan);
 for(const auto& Entry:Entries){
  auto* Original=Entry.Original.Get();
  if(!Original||Entry.Plan->GetDefaultObject<UHWPlan>()->GetProducts().IsEmpty())continue;
  if(Current.Contains(Original))Hide.Add(Original);
  const bool Ready=Entry.Plan==UHWUtilityPowerLine::StaticClass()?Course>=4:
   Entry.Plan==UHWUtilityPowerPoleMk1::StaticClass()?Course>=5:
   Entry.Plan==UHWUtilityGeneratorBiomass_Automated::StaticClass()?Course>=6:Order>=Entry.First;
  const bool Available=Ready&&(!Entry.Optional||Entitled.Contains(Original->GetFName())||Entitled.Contains(Entry.Plan->GetFName()));
  if(Available&&!Current.Contains(Entry.Plan))Show.Add(Entry.Plan);
  if(!Available&&Current.Contains(Entry.Plan))Hide.Add(Entry.Plan);
 }
 if(Hide.Num())RM->RemoveAvailableRecipes(Hide);
 for(auto Plan:Show)RM->AddAvailableRecipe(Plan);
}
