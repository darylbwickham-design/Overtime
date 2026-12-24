#pragma once
// Included at file scope by WorksCatalog.cpp. Apply before SML walks schematic
// references, on the server and clients. Never replace an unlock or recipe class.
#include "Works.h"
#include "Engine/World.h"
#include "FGRecipeManager.h"
#include "FGSchematicManager.h"
#include "Unlocks/FGUnlock.h"
#include "UObject/StrongObjectPtr.h"
#include "UObject/UnrealType.h"

extern void HWRestoreCards();
namespace HWFoundations
{
 static bool Equal(const FBill& A, const FBill& B)
 {
  if (A.Num() != B.Num()) return false;
  for (int32 I = 0; I < A.Num(); ++I)
   if (A[I].ItemClass != B[I].ItemClass || A[I].Amount != B[I].Amount) return false;
  return true;
 }

 static bool ValidAmounts(const FBill& List)
 {
  TSet<UClass*> Types;
  for (const auto& Part : List)
  {
   UClass* Type = Part.ItemClass.Get();
   if (!Type || Part.Amount <= 0 || Types.Contains(Type)) return false;
   Types.Add(Type);
  }
  return true;
 }

 // These protected arrays are reflected in shipping, unlike editor setters.
 // Check the inner struct too before accessing storage through a typed pointer.
 static FBill* Amounts(UObject* Object, const TCHAR* Name)
 {
  const auto* Array = FindFProperty<FArrayProperty>(Object->GetClass(), Name);
  const auto* Item = Array ? CastField<FStructProperty>(Array->Inner) : nullptr;
  if (!Item || Item->Struct != FItemAmount::StaticStruct()) return nullptr;
  return Array->ContainerPtrToValuePtr<FBill>(Object);
 }

 struct FChange
 {
  const TCHAR* Path;
  bool bSchematic;
  FBill Inputs;
  float Seconds;
  FBill Outputs;
  UClass* Target = nullptr;
  FBill* InputField = nullptr;
  FBill* OutputField = nullptr;
  float* TimeField = nullptr;
  FBill OldInputs, OldOutputs;
  float OldSeconds = 0.f;
  UClass* Grant = nullptr;
  bool bSetInputs = true;
  using FUnlockList = TArray<TObjectPtr<UFGUnlock>>;
  FUnlockList* UnlockField = nullptr;
  FUnlockList Added;

  FChange(const TCHAR* InPath, bool IsSchematic, FBill In, float Time, FBill Out)
   : Path(InPath), bSchematic(IsSchematic), Inputs(MoveTemp(In)), Seconds(Time), Outputs(MoveTemp(Out)) {}

  bool Matches(const FChange& Other) const
  {
   return bSchematic == Other.bSchematic && Grant == Other.Grant && bSetInputs == Other.bSetInputs &&
    FCString::Strcmp(Path, Other.Path) == 0 &&
    Equal(Inputs, Other.Inputs) && Seconds == Other.Seconds && Equal(Outputs, Other.Outputs);
  }

  // Return a field name for the QA log, or null when this row is ready.
  const TCHAR* Prepare()
  {
   if (!ValidAmounts(Inputs) || (!bSchematic && Inputs.IsEmpty())) return TEXT("inputs");
   if (!ValidAmounts(Outputs)) return TEXT("outputs");
   if (!FMath::IsFinite(Seconds) || Seconds < 0.f) return TEXT("duration");
   Target = bSchematic ? LoadClass<UFGSchematic>(nullptr, Path) : LoadClass<UFGRecipe>(nullptr, Path);
   if (!Target || Target->HasAnyClassFlags(CLASS_Abstract)) return TEXT("class");
   UObject* Default = Target->GetDefaultObject();
   if (!Default) return TEXT("class defaults");
   if (bSetInputs)
   {
    const TCHAR* Field = bSchematic ? TEXT("mCost") : TEXT("mIngredients");
    InputField = Amounts(Default, Field);
    if (!InputField) return Field;
    OldInputs = *InputField;
   }
   if (Grant)
   {
    if (!bSchematic || !Grant->IsChildOf(UHWStep::StaticClass())) return TEXT("grant class");
    const auto* List = FindFProperty<FArrayProperty>(Target, TEXT("mUnlocks"));
    const auto* Entry = List ? CastField<FObjectPropertyBase>(List->Inner) : nullptr;
    if (!Entry || Entry->PropertyClass != UFGUnlock::StaticClass()) return TEXT("mUnlocks");
    UnlockField = List->ContainerPtrToValuePtr<FUnlockList>(Default);
    const auto Rewards = UFGSchematic::GetUnlocks(Grant);
    if (Rewards.IsEmpty()) return TEXT("empty grant");
    for (UFGUnlock* Reward : Rewards)
    {
     if (!IsValid(Reward)) return TEXT("invalid unlock");
     if (!UnlockField->Contains(Reward)) Added.AddUnique(Reward);
    }
   }
   else if (!bSetInputs) return TEXT("missing grant");
   if (!Outputs.IsEmpty())
   {
    OutputField = Amounts(Default, TEXT("mProduct"));
    if (!OutputField) return TEXT("mProduct");
    OldOutputs = *OutputField;
   }
   if (Seconds > 0.f)
   {
    // FactoryGame spells this property "Manufactoring".
    const auto* Duration = FindFProperty<FFloatProperty>(Target, TEXT("mManufactoringDuration"));
    if (!Duration) return TEXT("mManufactoringDuration");
    TimeField = Duration->ContainerPtrToValuePtr<float>(Default);
    OldSeconds = *TimeField;
   }
   return nullptr;
  }

  void Write() const
  {
   if (InputField) *InputField = Inputs;
   if (UnlockField) UnlockField->Append(Added);
   if (OutputField) *OutputField = Outputs;
   if (TimeField) *TimeField = Seconds;
  }

  bool Verify() const
  {
   if (bSchematic)
   {
    if (InputField && !Equal(UFGSchematic::GetCost(Target), Inputs)) return false;
    if (Grant)
    {
     const auto Rewards = UFGSchematic::GetUnlocks(Target);
     for (UFGUnlock* Reward : UFGSchematic::GetUnlocks(Grant))
      if (!Rewards.Contains(Reward)) return false;
    }
    return true;
   }
   const auto* Plan = Target->GetDefaultObject<UFGRecipe>();
   return Equal(Plan->GetIngredients(), Inputs) &&
    (!OutputField || Equal(Plan->GetProducts(), Outputs)) &&
    (!TimeField || Plan->GetManufacturingDuration() == Seconds);
  }

  // Respect any later edits by other mods on a field-by-field basis.
  void Restore() const
  {
   if (InputField && Equal(*InputField, Inputs)) *InputField = OldInputs;
   if (UnlockField) for (const auto& Reward : Added) UnlockField->RemoveSingle(Reward);
   if (OutputField && Equal(*OutputField, Outputs)) *OutputField = OldOutputs;
   if (TimeField && *TimeField == Seconds) *TimeField = OldSeconds;
  }
 };

 // A destination replaces one manufacturing slot. A null destination is
 // reserved for a retired placement plan with exactly one Build Gun slot.
 struct FRouteDefinition
 {
  const TCHAR* Path;
  const TCHAR* Source;
  UClass* Destination;
  bool MoveBench = false;
  UClass* Workshop = nullptr;
 };

 struct FRecipeRoute
 {
  using FProducers = TArray<TSoftClassPtr<UObject>>;
  FRouteDefinition Definition;
  UClass* Target = nullptr;
  FProducers* Field = nullptr;
  FProducers Before, After;

  explicit FRecipeRoute(const FRouteDefinition& In) : Definition(In) {}

  const TCHAR* Prepare()
  {
   Target = LoadClass<UFGRecipe>(nullptr, Definition.Path);
   if (!Target || Target->HasAnyClassFlags(CLASS_Abstract)) return TEXT("recipe class");
   const auto* Array = FindFProperty<FArrayProperty>(Target, TEXT("mProducedIn"));
   const auto* Entry = Array ? CastField<FSoftClassProperty>(Array->Inner) : nullptr;
   if (!Entry || Entry->MetaClass != UObject::StaticClass()) return TEXT("mProducedIn");
   Field = Array->ContainerPtrToValuePtr<FProducers>(Target->GetDefaultObject());
   Before = *Field;
   After = Before;
   int32 Slot = INDEX_NONE;
   for (int32 I = 0; I < Before.Num(); ++I)
   {
    // Compare soft asset names without loading hundreds of unrelated CDOs.
    if (Before[I].GetAssetName() != Definition.Source) continue;
    if (Slot != INDEX_NONE) return TEXT("ambiguous producer");
    Slot = I;
   }
   if (Slot == INDEX_NONE) return TEXT("missing producer");
   if (UClass* Next = Definition.Destination)
   {
    if (!Next->IsChildOf(AHWMachine::StaticClass()) || Next->HasAnyClassFlags(CLASS_Abstract)) return TEXT("factory");
    After[Slot] = TSoftClassPtr<UObject>(Next);
    if (Definition.MoveBench)
    {
     const int32 Bench = After.IndexOfByPredicate([](const TSoftClassPtr<UObject>& P){
      return P.GetAssetName() == TEXT("BP_WorkBenchComponent_C");
     });
     if (Bench == INDEX_NONE) return TEXT("missing Craft Bench");
     if (Definition.Workshop)
     {
      if (!Definition.Workshop->IsChildOf(AHWFieldStand::StaticClass())) return TEXT("field station");
      After[Bench] = TSoftClassPtr<UObject>(Definition.Workshop);
     }
     else After.RemoveAt(Bench); // An existing, separately timed order covers this job.
    }
   }
   else
   {
    if (Before.Num() != 1 || Before[0].GetAssetName() != TEXT("BP_BuildGun_C")) return TEXT("placement");
    After.Reset();
   }
   return nullptr;
  }

  bool Verify() const
  {
   if (*Field != After) return false;
   if (!Definition.Destination) return !UFGRecipe::HasAnyProducers(Target);
   if (Definition.MoveBench && After.ContainsByPredicate([](const TSoftClassPtr<UObject>& P){
    return P.GetAssetName() == TEXT("BP_WorkBenchComponent_C");
   })) return false;
   if (Definition.Workshop && !UFGRecipe::IsProducedIn(Target, Definition.Workshop)) return false;
   return UFGRecipe::IsProducedIn(Target, Definition.Destination);
  }
 };

 struct FGrantEdit
 {
  UFGUnlockRecipe* Unlock = nullptr;
  FPlans* Field = nullptr;
  FPlans Before, After;
 };

 struct FRouteSet
 {
  TArray<FRecipeRoute> Recipes;
  TArray<FGrantEdit> Grants;
  TArray<TStrongObjectPtr<UObject>> Roots;
  TSet<UClass*> Retired;
  TArray<const TCHAR*> GrantSources;

  bool Same(const TArray<FRouteDefinition>& Plans, const TArray<const TCHAR*>& Sources) const
  {
   if (Plans.Num() != Recipes.Num() || GrantSources.Num() != Sources.Num()) return false;
   for (int32 I = 0; I < Plans.Num(); ++I)
   {
    const auto& Row = Recipes[I].Definition;
    if (Row.MoveBench != Plans[I].MoveBench || Row.Workshop != Plans[I].Workshop ||
        Row.Destination != Plans[I].Destination || FCString::Strcmp(Row.Path, Plans[I].Path) != 0 ||
        FCString::Strcmp(Row.Source, Plans[I].Source) != 0) return false;
   }
   for (int32 I = 0; I < Sources.Num(); ++I)
    if (FCString::Strcmp(GrantSources[I], Sources[I]) != 0) return false;
   return true;
  }

  bool Prepare(const TArray<FRouteDefinition>& Plans, const TArray<const TCHAR*>& Sources)
  {
   TSet<UClass*> Seen, Removed;
   TSet<UFGUnlockRecipe*> Visited;
   Recipes.Reserve(Plans.Num());
   for (const auto& Plan : Plans)
   {
    auto& Row = Recipes.Emplace_GetRef(Plan);
    const TCHAR* Problem = Row.Prepare();
    if (Problem || Seen.Contains(Row.Target))
    {
     UE_LOG(LogHighwater, Error, TEXT("Highwater routing rejected %s producer=%s field=%s"),
      Plan.Path, Plan.Source, Problem ? Problem : TEXT("duplicate recipe"));
     return false;
    }
    Seen.Add(Row.Target);
    Roots.Emplace(Row.Target);
    if (!Plan.Destination) Retired.Add(Row.Target);
   }

   // Filter only retired construction grants. Keep other products, unlock
   // objects, costs and alternate recipe identities in their original order.
   GrantSources = Sources;
   for (const TCHAR* Path : Sources)
   {
    auto* Schematic = LoadClass<UFGSchematic>(nullptr, Path);
    if (!Schematic)
    {
     UE_LOG(LogHighwater, Error, TEXT("Highwater routing missing schematic %s"), Path);
     return false;
    }
    Roots.Emplace(Schematic);
    for (UFGUnlock* Reward : UFGSchematic::GetUnlocks(Schematic))
    {
     auto* Unlock = Cast<UFGUnlockRecipe>(Reward);
     if (!Unlock || Visited.Contains(Unlock)) continue;
     Visited.Add(Unlock);
     FGrantEdit Edit;
     Edit.Unlock = Unlock;
     Edit.Before = Unlock->GetRecipesToUnlock();
     for (const auto& Plan : Edit.Before)
     {
      if (Retired.Contains(Plan.Get())) Removed.Add(Plan.Get());
      else Edit.After.Add(Plan);
     }
     if (Edit.Before.Num() == Edit.After.Num()) continue;
     const auto* Array = FindFProperty<FArrayProperty>(Unlock->GetClass(), TEXT("mRecipes"));
     const auto* Entry = Array ? CastField<FClassProperty>(Array->Inner) : nullptr;
     if (!Entry || Entry->MetaClass != UFGRecipe::StaticClass())
     {
      UE_LOG(LogHighwater, Error, TEXT("Highwater routing invalid mRecipes on %s"), Path);
      return false;
     }
     Edit.Field = Array->ContainerPtrToValuePtr<FPlans>(Unlock);
     Roots.Emplace(Unlock);
     Grants.Add(MoveTemp(Edit));
    }
   }
   for (UClass* Plan : Retired)
   {
    if (Removed.Contains(Plan)) continue;
    UE_LOG(LogHighwater, Error, TEXT("Highwater routing missing placement grant for %s"), *Plan->GetName());
    return false;
   }
   return true;
  }

  bool Check(const TCHAR* Stage, UWorld* World = nullptr) const
  {
   if (Recipes.IsEmpty()) return true;
   int32 Errors = 0, Withdrawn = 0;
   auto* Manager = World ? AFGRecipeManager::Get(World) : nullptr;
   for (const auto& Row : Recipes)
   {
    if (!Row.Verify() || (Manager && !Row.Definition.Destination && Manager->IsRecipeAvailable(Row.Target)))
    {
     ++Errors;
     UE_LOG(LogHighwater, Error, TEXT("Highwater routing mismatch %s %s"), Stage, Row.Definition.Path);
    }
   }
   for (const auto& Edit : Grants)
   {
    Withdrawn += Edit.Before.Num() - Edit.After.Num();
    if (Edit.Unlock->GetRecipesToUnlock() == Edit.After) continue;
    ++Errors;
    UE_LOG(LogHighwater, Error, TEXT("Highwater routing grant mismatch %s %s"), Stage, *Edit.Unlock->GetPathName());
   }
   UE_LOG(LogHighwater, Display, TEXT("Highwater routing %s redirects=%d retired=%d grants=%d errors=%d"),
    Stage, Recipes.Num() - Retired.Num(), Retired.Num(), Withdrawn, Errors);
   return Errors == 0;
  }

  void Write() const
  {
   for (const auto& Row : Recipes) *Row.Field = Row.After;
   for (const auto& Edit : Grants) *Edit.Field = Edit.After;
  }

  void Restore()
  {
   for (const auto& Edit : Grants) if (*Edit.Field == Edit.After) *Edit.Field = Edit.Before;
   for (const auto& Row : Recipes) if (*Row.Field == Row.After) *Row.Field = Row.Before;
   Recipes.Reset();
   Grants.Reset();
   Retired.Reset();
   GrantSources.Reset();
   Roots.Reset();
  }
 };

 // CDOs belong to the process. Two worlds may coexist during seamless travel.
 // Keep the target classes and displaced vanilla item classes alive until the
 // last participating world closes. Raw TSubclassOf fields here are not UPROPERTYs.
 struct FSession
 {
  TArray<FChange> Changes;
  FRouteSet Routes;
  TArray<TStrongObjectPtr<UClass>> Pins;
  TSet<UWorld*> Worlds;
  FDelegateHandle CleanupHandle;

  static FSession& Get()
  {
   static FSession Session;
   return Session;
  }

  bool Check(const TCHAR* Stage) const
  {
   int32 Schematics = 0, Costs = 0, Grants = 0, Added = 0, Errors = 0;
   for (const auto& Change : Changes)
   {
    if (Change.bSchematic) ++Schematics;
    if (Change.bSchematic && Change.bSetInputs) ++Costs;
    if (Change.Grant) ++Grants;
    Added += Change.Added.Num();
    if (!Change.Verify())
    {
     ++Errors;
     UE_LOG(LogHighwater, Error, TEXT("Vanilla check failed %s %s"), Stage, Change.Path);
    }
   }
   UE_LOG(LogHighwater, Display, TEXT("Highwater vanilla %s recipes=%d schematics=%d costs=%d grants=%d added=%d errors=%d"),
    Stage, Changes.Num() - Schematics, Schematics, Costs, Grants, Added, Errors);
   return Errors == 0;
  }

  void Restore()
  {
   HWRestoreCards();
   Routes.Restore();
   for (const auto& Change : Changes) Change.Restore();
   Changes.Reset();
   Pins.Reset();
  }

  static void Cleanup(UWorld* World, bool, bool)
  {
   auto& Active = Get();
   if (!Active.Worlds.Remove(World) || !Active.Worlds.IsEmpty()) return;
   FWorldDelegates::OnWorldCleanup.Remove(Active.CleanupHandle);
   Active.CleanupHandle.Reset();
   Active.Restore();
  }

  // Older worlds can retain the standalone bench plan and omit orders that
  // moved to a previously purchased tutorial reward. Never buy a milestone
  // or remove an existing building as part of this repair.
  void SyncWorkshop(UWorld* World) const
  {
   auto* Recipes = AFGRecipeManager::Get(World);
   auto* Milestones = AFGSchematicManager::Get(World);
   if (!Recipes || !Recipes->HasAuthority() || !Milestones) return;
   FPlans Withdraw, RestoreOrders;
   for (UClass* Plan : Routes.Retired)
    if (Plan->GetFName() == TEXT("Recipe_WorkBench_C") && Recipes->IsRecipeAvailable(Plan))
     Withdraw.Add(Plan);
   for (const auto& Change : Changes)
   {
    if (!Change.Grant || !Milestones->IsSchematicPurchased(Change.Target)) continue;
    for (UFGUnlock* Reward : Change.Added)
     if (auto* Grant = Cast<UFGUnlockRecipe>(Reward))
      for (const auto& Plan : Grant->GetRecipesToUnlock())
      {
       if (!Plan || Recipes->IsRecipeAvailable(Plan)) continue;
       for (auto Maker : UFGRecipe::GetProducedIn(Plan))
        if (Maker && Maker->IsChildOf(AHWFieldStand::StaticClass()))
         RestoreOrders.AddUnique(Plan);
      }
   }
   if (!Withdraw.IsEmpty()) Recipes->RemoveAvailableRecipes(Withdraw);
   if (!RestoreOrders.IsEmpty()) Recipes->AddAvailableRecipes(RestoreOrders);
  }

  void Join(UWorld* World)
  {
   if (Worlds.Contains(World)) return;
   if (Worlds.IsEmpty()) CleanupHandle = FWorldDelegates::OnWorldCleanup.AddStatic(&FSession::Cleanup);
   Worlds.Add(World);
   World->OnWorldBeginPlay.AddWeakLambda(World, [World]()
   {
    const auto& Active = FSession::Get();
    if (Active.Worlds.Contains(World))
    {
     Active.SyncWorkshop(World);
     Active.Check(TEXT("BeginPlay"));
     Active.Routes.Check(TEXT("BeginPlay"), World);
    }
   });
  }
 };

 // The stock transaction has already joined this world. If routing fails,
 // detach it and let the same last-world cleanup restore both transactions.
 static bool ApplyRoutes(UWorld* World, const TArray<FRouteDefinition>& Plans, const TArray<const TCHAR*>& Sources)
 {
  auto& Active = FSession::Get();
  if (!IsInGameThread() || !Active.Worlds.Contains(World)) return false;
  if (!Active.Routes.Recipes.IsEmpty())
  {
   if (Active.Routes.Same(Plans, Sources) && Active.Routes.Check(TEXT("Reuse"))) return true;
   UE_LOG(LogHighwater, Error, TEXT("Highwater conflicting production routes in simultaneous worlds"));
  }
  else
  {
   FRouteSet Prepared;
   if (Prepared.Prepare(Plans, Sources))
   {
    Active.Routes = MoveTemp(Prepared);
    Active.Routes.Write();
    if (Active.Routes.Check(TEXT("Initialize"))) return true;
   }
  }
  FSession::Cleanup(World, false, false);
  return false;
 }

 struct FBatch
 {
  TArray<FChange> Requested;

  void Recipe(const TCHAR* Path, FBill Inputs, float Seconds, FBill Outputs)
  {
   Requested.Emplace(Path, false, MoveTemp(Inputs), Seconds, MoveTemp(Outputs));
  }
  void Schematic(const TCHAR* Path, UClass* Grant, FBill Inputs)
  {
   Requested.Emplace_GetRef(Path, true, MoveTemp(Inputs), 0.f, FBill{}).Grant = Grant;
  }
  void Schematic(const TCHAR* Path, UClass* Grant)
  {
   Schematic(Path, Grant, FBill{});
   Requested.Last().bSetInputs = false;
  }

  bool Apply(UWorld* World) const
  {
   if (!World || !IsInGameThread()) return false;
   auto& Active = FSession::Get();
   if (!Active.Worlds.IsEmpty())
   {
    bool Same = Requested.Num() == Active.Changes.Num();
    for (int32 I = 0; Same && I < Requested.Num(); ++I) Same = Requested[I].Matches(Active.Changes[I]);
    if (!Same)
    {
     UE_LOG(LogHighwater, Error, TEXT("Conflicting vanilla recipe sets in simultaneous worlds"));
     return false;
    }
    if (!Active.Check(TEXT("Reuse"))) return false;
    Active.Join(World);
    return true;
   }

   // Resolve the entire batch first. Even a renamed asset cannot leave half
   // the technology tree using the previous costs and half using the new ones.
   TSet<UClass*> Targets, Kept;
   TArray<TStrongObjectPtr<UClass>> Pins;
   auto Keep = [&](UClass* Type)
   {
    if (Type && !Kept.Contains(Type)) { Kept.Add(Type); Pins.Emplace(Type); }
   };
   int32 Failures = 0;
   auto Prepared = Requested;
   for (auto& Change : Prepared)
   {
    const TCHAR* Problem = Change.Prepare();
    if (Problem || Targets.Contains(Change.Target))
    {
     UE_LOG(LogHighwater, Error, TEXT("Invalid vanilla %s path=%s field=%s"),
      Change.bSchematic ? TEXT("schematic") : TEXT("recipe"), Change.Path, Problem ? Problem : TEXT("duplicate target"));
     ++Failures;
     continue;
    }
    Targets.Add(Change.Target);
    Keep(Change.Target);
    Keep(Change.Grant);
    for (const auto* List : {&Change.OldInputs, &Change.OldOutputs, &Change.Inputs, &Change.Outputs})
     for (const auto& Part : *List) Keep(Part.ItemClass.Get());
   }
   if (Failures) return false;
   Active.Pins = MoveTemp(Pins);
   Active.Changes = MoveTemp(Prepared);
   for (const auto& Change : Active.Changes) Change.Write();
   if (!Active.Check(TEXT("Initialize")))
   {
    Active.Restore();
    return false;
   }
   Active.Join(World);
   return true;
  }
 };
}
