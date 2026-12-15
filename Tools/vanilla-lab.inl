// Included only by the isolated render fixture. All references resolve against the running game.
#include "Buildables/FGBuildableGeneratorFuel.h"
#include "Buildables/FGBuildableManufacturer.h"
#include "FGBuildableSubsystem.h"
#include "FGInventoryComponent.h"
#include "FGRecipe.h"
#include "FGRecipeManager.h"
#include "FGVertexAnimatedMeshComponent.h"
#include "UObject/UnrealType.h"

namespace HWStockLab
{
 struct FModel
 {
  const TCHAR* Label;
  const TCHAR* Build;
  const TCHAR* Placement;
  double Yaw,Length,Width,Height;
 };
 // Local X runs inlet to outlet after rotation. Extents are full hard clearances in cm.
 static constexpr FModel Constructor={TEXT("Constructor"),TEXT("ConstructorMk1"),TEXT("ConstructorMk1"),-90,1000,800,600};
 static constexpr FModel Smelter={TEXT("Smelter"),TEXT("SmelterMk1"),TEXT("SmelterBasicMk1"),-90,1000,500,850};
 static constexpr FModel Assembler={TEXT("Assembler"),TEXT("AssemblerMk1"),TEXT("AssemblerMk1"),-90,1600,900,800};
 static constexpr FModel Foundry={TEXT("Foundry"),TEXT("FoundryMk1"),TEXT("SmelterMk1"),-90,1000,1000,900};
 static constexpr FModel Manufacturer={TEXT("Manufacturer"),TEXT("ManufacturerMk1"),TEXT("ManufacturerMk1"),-90,2000,1800,1100};
 static constexpr FModel Packager={TEXT("Packager"),TEXT("Packager"),TEXT("Packager"),-90,800,800,1200};
 static constexpr FModel Refinery={TEXT("Refinery"),TEXT("OilRefinery"),TEXT("OilRefinery"),90,2200,1000,3000};
 static constexpr FModel Blender={TEXT("Blender"),TEXT("Blender"),TEXT("Blender"),-90,1600,1800,1380};
 static constexpr FModel Coal={TEXT("Coal-Powered Generator"),TEXT("GeneratorCoal"),TEXT("GeneratorCoal"),90,2600,1000,3200};
 static constexpr FModel Fuel={TEXT("Fuel-Powered Generator"),TEXT("GeneratorFuel"),TEXT("GeneratorFuel"),-90,2000,2000,2657};
 struct FCase
 {
  FModel Model;
  const TCHAR* Folder;
  const TCHAR* Job;
  const TCHAR* FuelPath=nullptr;
 };
 static constexpr FCase Cases[]={
  {Constructor,TEXT("Constructor"),TEXT("IronPlate")},
  {Smelter,TEXT("Smelter"),TEXT("IngotIron")},
  {Constructor,TEXT("Constructor"),TEXT("CopperSheet")},
  {Constructor,TEXT("Constructor"),TEXT("IronRod")},
  {Assembler,TEXT("Assembler"),TEXT("Motor")},
  {Assembler,TEXT("Assembler"),TEXT("Rotor")},
  {Foundry,TEXT("Smelter"),TEXT("IngotSteel")},
  {Refinery,TEXT("OilRefinery"),TEXT("Plastic")},
  {Manufacturer,TEXT("Manufacturer"),TEXT("ModularFrameHeavy")},
  {Foundry,TEXT("Smelter"),TEXT("IngotAluminum")},
  {Packager,TEXT("OilRefinery"),TEXT("PackagedWater")},
  {Refinery,TEXT("OilRefinery"),TEXT("LiquidFuel")},
  {Blender,TEXT("Blender"),TEXT("CoolingSystem")},
  {Manufacturer,TEXT("Manufacturer"),TEXT("Computer")},
  {Assembler,TEXT("Assembler"),TEXT("IronPlateReinforced")},
  {Refinery,TEXT("OilRefinery"),TEXT("AluminaSolution")},
  {Constructor,TEXT("Constructor"),TEXT("SteelBeam")},
  {Coal,nullptr,nullptr,TEXT("/Game/FactoryGame/Resource/RawResources/Coal/Desc_Coal.Desc_Coal_C")},
  {Fuel,nullptr,nullptr,TEXT("/Game/FactoryGame/Resource/Parts/Fuel/Desc_LiquidFuel.Desc_LiquidFuel_C")}
 };
 static_assert(UE_ARRAY_COUNT(Cases)==19);

 // This loop only ever sees an actor we just created in the disposable test world.
 static void Supply(AFGBuildableFactory* Actor,UClass* FuelType)
 {
  if(auto* M=Cast<AFGBuildableManufacturer>(Actor))
  {
   auto* In=M->GetInputInventory();
   auto* Out=M->GetOutputInventory();
   auto* Job=M->GetCurrentRecipe().Get();
   if(!In||!Out||!Job)return;
   const auto* Recipe=Job->GetDefaultObject<UFGRecipe>();
   for(const auto& Part:Recipe->GetProducts())
   {
    const int32 N=Out->GetNumItems(Part.ItemClass);
    if(N>=20)Out->Remove(Part.ItemClass,N);
   }
   for(const auto& Part:Recipe->GetIngredients())
   {
    const int32 N=In->GetNumItems(Part.ItemClass);
    const int32 Target=FMath::Min(40000,Part.Amount*10);
    if(N<Target)In->AddStack(FInventoryStack(Target-N,Part.ItemClass),true);
   }
  }
  else if(auto* G=Cast<AFGBuildableGeneratorFuel>(Actor))
  {
   auto* In=G->GetFuelInventory();
   if(!In||!FuelType)return;
   const auto Fill=[In](int32 Slot,TSubclassOf<UFGItemDescriptor> Kind,int32 Target)
   {
    if(!Kind||Slot<0)return;
    const int32 N=In->GetNumItems(Kind);
    if(N<Target)In->AddStackToIndex(Slot,FInventoryStack(Target-N,Kind),true);
   };
   Fill(G->GetFuelInventoryIndex(),FuelType,G->GetRequiresSupplementalResource()?50:40000);
   if(G->GetRequiresSupplementalResource())Fill(G->GetSupplementalResourceInventoryIndex(),G->GetSupplementalResourceClass(),40000);
  }
 }
}

static FString HWStockLabel(int32 Index){return HWStockLab::Cases[Index].Model.Label;}
static double HWStockHeight(int32 Index){return HWStockLab::Cases[Index].Model.Height;}
[[maybe_unused]] static double HWStockWidth(int32 Index){return HWStockLab::Cases[Index].Model.Width;}
[[maybe_unused]] static double HWStockLength(int32 Index){return HWStockLab::Cases[Index].Model.Length;}

static AFGBuildableFactory* HWStockMachine(UWorld* W,int32 Index,const FVector& Origin)
{
 if(!W||W->GetNetMode()==NM_Client||Index<0||Index>=int32(UE_ARRAY_COUNT(HWStockLab::Cases)))return nullptr;
 if(!FParse::Param(FCommandLine::Get(),TEXT("HighwaterLab"))||!FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay")))return nullptr;
 const auto& Q=HWStockLab::Cases[Index];
 const auto& M=Q.Model;
 auto* B=AFGBuildableSubsystem::Get(W);
 auto* R=AFGRecipeManager::Get(W);
 if(!B||!R)return nullptr;
 auto* Type=LoadClass<AFGBuildableFactory>(nullptr,*FString::Printf(TEXT("/Game/FactoryGame/Buildable/Factory/%s/Build_%s.Build_%s_C"),M.Build,M.Build,M.Build));
 auto* Plan=LoadClass<UFGRecipe>(nullptr,*FString::Printf(TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_%s.Recipe_%s_C"),M.Placement,M.Placement));
 auto* Job=Q.Job?LoadClass<UFGRecipe>(nullptr,*FString::Printf(TEXT("/Game/FactoryGame/Recipes/%s/Recipe_%s.Recipe_%s_C"),Q.Folder,Q.Job,Q.Job)):nullptr;
 auto* FuelType=Q.FuelPath?LoadClass<UFGItemDescriptor>(nullptr,Q.FuelPath):nullptr;
 if(!Type||!Plan||(!Job&&!FuelType))
 {
  UE_LOG(LogHighwater,Error,TEXT("Stock class lookup failed for %d %s"),Index,M.Label);
  return nullptr;
 }
 if(Job&&!R->IsRecipeAvailable(Job))R->AddAvailableRecipe(Job);
 if(FuelType)R->AddAvailableItemDescriptor(FuelType);
 const FTransform Pose(FRotator(0.,M.Yaw+180.,0.),Origin);
 auto* A=Cast<AFGBuildableFactory>(B->BeginSpawnBuildable(Type,Pose));
 if(!A)return nullptr;
 A->SetBuiltWithRecipe(Plan);
 A->FinishSpawning(Pose);
 // When the renderer runs without an audio device the stock Blender's SFX
 // callbacks can fault. Remove only that actor's audio events in the test world.
 if(Index==12&&FParse::Param(FCommandLine::Get(),TEXT("nosound"))){
  int32 Suppressed=0;
  TInlineComponentArray<UFGVertexAnimatedMeshComponent*> Meshes(A);
  for(auto* V:Meshes)if(auto* Field=FindFProperty<FMapProperty>(V->GetClass(),TEXT("mAnimationStateData"))){
   using FStates=TMap<EVTXAnimProductionStatus,FVTXAnimationStates>;
   auto* States=Field->ContainerPtrToValuePtr<FStates>(V);
   for(auto& Pair:*States)for(auto& Entry:Pair.Value.mStateEntries)
    Suppressed+=Entry.mNotifiesCDO.RemoveAll([](const TObjectPtr<UFGNotifyBase>& Notify){
     return Notify&&Notify->IsA<UFGAnimatedSFXNotify>();
    });
  }
  UE_LOG(LogHighwater,Display,TEXT("QA muted stock Blender components=%d audioEvents=%d"),Meshes.Num(),Suppressed);
 }
 if(Job)
 {
  auto* Producer=Cast<AFGBuildableManufacturer>(A);
  if(!Producer)return nullptr;
  Producer->SetRecipe(Job);
  if(Producer->GetCurrentRecipe().Get()!=Job)
  {
   UE_LOG(LogHighwater,Error,TEXT("Stock recipe rejected for %d %s"),Index,Q.Job);
   return nullptr;
  }
 }
 HWStockLab::Supply(A,FuelType);
 FTimerHandle Feed;
 W->GetTimerManager().SetTimer(Feed,FTimerDelegate::CreateWeakLambda(A,[A,FuelType](){HWStockLab::Supply(A,FuelType);}),2.f,true);
 UE_LOG(LogHighwater,Display,TEXT("Stock ready %d %s with %s"),Index,M.Label,Q.Job?Q.Job:Q.FuelPath);
 return A;
}
