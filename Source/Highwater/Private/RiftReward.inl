#include "Unlocks/FGUnlockInfoOnly.h"
#include "Unlocks/FGUnlockRecipe.h"
#include "Engine/Texture2D.h"
#include "UObject/StrongObjectPtr.h"
#include "SiteUtilities.h"
#include "MineHead.h"
#include "FGUnlockSubsystem.h"
#include "Equipment/FGObjectScanner.h"
#include "Unlocks/FGUnlockScannableObject.h"
extern TMap<UClass*,UClass*> HWUtilityReplacements();
extern bool HWRetiredPlan(FName Key);

namespace Expedition {
 struct FCard {
  UClass* Schema;
  TArray<TStrongObjectPtr<UFGUnlock>> Original;
 };
 static TArray<FCard> Cards;
 static TWeakObjectPtr<UFGRecipe> SurveyPlan;
 static FBill SurveyCost;
 static TMap<TWeakObjectPtr<UClass>,int32> PreviousTiers;
 static TMap<TWeakObjectPtr<UFGGamePhase>,int32> PreviousLimits;
 static void LimitTier(UFGGamePhase* Phase,int32 Tier){
  if(!Phase)return;
  PreviousLimits.FindOrAdd(Phase,Phase->mLastTierOfPhase);
  Phase->mLastTierOfPhase=Tier;
 }
 using FRewards=TArray<TObjectPtr<UFGUnlock>>;
 static FRewards& Rewards(UClass* Schema){
  return *FindFProperty<FArrayProperty>(Schema,TEXT("mUnlocks"))->ContainerPtrToValuePtr<FRewards>(Schema->GetDefaultObject());
 }
}
bool HWContract(const TCHAR* Path,const TCHAR* Title,const TCHAR* Description,const TCHAR* Art)
{
 auto* Schema=LoadClass<UFGSchematic>(nullptr,Path);
 auto* Image=LoadObject<UTexture2D>(nullptr,Art);
 if(!Schema)return false;
 if(!Image)Image=LoadObject<UTexture2D>(nullptr,TEXT("/Highwater/Works/I_P_V3_Sheet.I_P_V3_Sheet"));
 auto* CDO=Schema->GetDefaultObject();
 auto& Card=Expedition::Cards.AddDefaulted_GetRef();
 Card.Schema=Schema;
 for(auto& Reward:Expedition::Rewards(Schema))Card.Original.Emplace(Reward.Get());
 FindFProperty<FTextProperty>(Schema,TEXT("mDisplayName"))->SetPropertyValue_InContainer(CDO,FText::FromString(Title));
 FindFProperty<FTextProperty>(Schema,TEXT("mDescription"))->SetPropertyValue_InContainer(CDO,FText::FromString(Description));
 FindFProperty<FObjectPropertyBase>(Schema,TEXT("mSmallSchematicIcon"))->SetObjectPropertyValue_InContainer(CDO,Image);
 auto* Brush=FindFProperty<FStructProperty>(Schema,TEXT("mSchematicIcon"))->ContainerPtrToValuePtr<FSlateBrush>(CDO);
 Brush->SetResourceObject(Image);Brush->ImageSize=FVector2D(128,128);
 return true;
}
void HWRestoreCards()
{
 for(auto& Entry:Expedition::PreviousLimits)if(auto* Phase=Entry.Key.Get())Phase->mLastTierOfPhase=Entry.Value;
 Expedition::PreviousLimits.Reset();
 for(auto& Entry:Expedition::PreviousTiers)if(auto* Schema=Entry.Key.Get())
  FindFProperty<FIntProperty>(Schema,TEXT("mTechTier"))->SetPropertyValue_InContainer(Schema->GetDefaultObject(),Entry.Value);
 Expedition::PreviousTiers.Reset();
 if(auto* Plan=Expedition::SurveyPlan.Get()){
  if(auto* Field=FindFProperty<FArrayProperty>(Plan->GetClass(),TEXT("mIngredients")))
   *Field->ContainerPtrToValuePtr<FBill>(Plan)=Expedition::SurveyCost;
 }
 Expedition::SurveyPlan.Reset();
 Expedition::SurveyCost.Reset();
 for(auto& Card:Expedition::Cards){
  auto& List=Expedition::Rewards(Card.Schema);
  List.Reset();
  for(auto& Original:Card.Original)List.Add(Original.Get());
 }
 Expedition::Cards.Reset();
}

UClass* HWLesson(int Index)
{
 static const TCHAR* Names[]={TEXT("1"),TEXT("1_5"),TEXT("2"),TEXT("3"),TEXT("4"),TEXT("5")};
 static TWeakObjectPtr<UClass> Cache[7];
 if(!Cache[Index].IsValid()){
  if(!Index)Cache[0]=Expedition::OrderClass(0);
  else Cache[Index]=LoadClass<UFGSchematic>(nullptr,*FString::Printf(TEXT("/Game/FactoryGame/Schematics/Tutorial/Schematic_Tutorial%s.Schematic_Tutorial%s_C"),Names[Index-1],Names[Index-1]));
 }
 return Cache[Index].Get();
}
int HWTraining(UWorld* W)
{
 auto* M=AFGSchematicManager::Get(W);
 if(!M)return 0;
 for(int I=1;I<=6;++I)if(!M->IsSchematicPurchased(HWLesson(I)))return I-1;
 return 6;
}

static FScannableObjectData HWSphereSignal()
{
 FScannableObjectData Signal;
 Signal.ItemDescriptor=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Prototype/WAT/Desc_WAT2.Desc_WAT2_C"));
 Signal.ActorsAllowedToScan.Add(AFGObjectScanner::StaticClass());
 return Signal;
}
void HWScannerAccess(UWorld* World,int Course)
{
 if(Course<4)return;
 auto* Unlocks=AFGUnlockSubsystem::Get(World);
 if(!Unlocks||!Unlocks->HasAuthority())return;
 static TWeakObjectPtr<AFGUnlockSubsystem> Ready;
 if(Ready.Get()==Unlocks)return;
 const auto Signal=HWSphereSignal();
 if(!Signal.ItemDescriptor)return;
 auto HasSignal=[&](){return Unlocks->GetScannableObjects(GetDefault<AFGObjectScanner>()).Contains(Signal.ItemDescriptor);};
 if(!HasSignal())Unlocks->UnlockScannableObject(Signal);
 if(HasSignal()){
  Ready=Unlocks;
  UE_LOG(LogHighwater,Display,TEXT("Outpost Object Scanner Mercer Sphere signal available"));
 }
}

static void HWRebuildRewards()
{
 using namespace Expedition;
 const auto Utilities=HWUtilityReplacements();
 auto* Class=LoadClass<UFGUnlockRecipe>(nullptr,TEXT("/Game/FactoryGame/Unlocks/BP_UnlockRecipe.BP_UnlockRecipe_C"));
 auto* Field=FindFProperty<FArrayProperty>(UFGUnlockRecipe::StaticClass(),TEXT("mRecipes"));
 TMap<FName,int> Training;
 auto Group=[&](int Slot,std::initializer_list<const TCHAR*> Names){
  for(auto Name:Names)Training.Add(FName(*FString::Printf(TEXT("Recipe_%s_C"),Name)),Slot);
 };

 Group(4,{TEXT("Workshop"),TEXT("PowerLine"),TEXT("XenoZapper")});
 Group(5,{TEXT("PowerPoleMk1"),TEXT("Screw"),TEXT("IronPlateReinforced"),TEXT("ConveyorPole"),TEXT("ConveyorBeltMk1"),TEXT("StorageContainerMk1")});
 FPlans Lessons[7];
 Lessons[4].Add(UHWPlaceGridDrill::StaticClass());
 // The former exploration and base-building cards are downstream of
 // commissioning. Move these plans into the same save repair path as training.
 TSet<UClass*> Early;
 auto Teach=[&](int Gate,const FString& Path){
  auto* Plan=LoadClass<UFGRecipe>(nullptr,*Path);
  if(!Plan){UE_LOG(LogHighwater,Error,TEXT("Missing training recipe %s"),*Path);return Plan;}
  Early.Add(Plan);
  Lessons[Gate].AddUnique(Plan);
  return Plan;
 };
 if(auto* Scanner=Teach(4,TEXT("/Game/FactoryGame/Recipes/Equipment/Recipe_ObjectScanner.Recipe_ObjectScanner_C"))){
  auto* CDO=Scanner->GetDefaultObject<UFGRecipe>();
  if(auto* Ingredients=FindFProperty<FArrayProperty>(Scanner,TEXT("mIngredients"))){
   if(!SurveyPlan.IsValid()){SurveyPlan=CDO;SurveyCost=CDO->GetIngredients();}
   *Ingredients->ContainerPtrToValuePtr<FBill>(CDO)={{UHWPartSheet::StaticClass(),2},{UHWPartRivets::StaticClass(),6},{UHWProductWire::StaticClass(),12}};
  }
 }
 if(auto* Unlock=LoadClass<UFGUnlockScannableObject>(nullptr,TEXT("/Game/FactoryGame/Unlocks/BP_UnlockScannableObject.BP_UnlockScannableObject_C"))){
  if(auto* FieldData=FindFProperty<FArrayProperty>(Unlock,TEXT("mScannableObjects"))){
   auto* Grant=NewObject<UFGUnlockScannableObject>(HWLesson(4)->GetDefaultObject(),Unlock);
   FieldData->ContainerPtrToValuePtr<TArray<FScannableObjectData>>(Grant)->Add(HWSphereSignal());
   Rewards(HWLesson(4)).Add(Grant);
  }
 }
 for(int Height:{1,2,4}){
  Teach(5,FString::Printf(TEXT("/Game/FactoryGame/Recipes/Buildings/Foundations/Recipe_Foundation_8x%d_01.Recipe_Foundation_8x%d_01_C"),Height,Height));
  Teach(5,FString::Printf(TEXT("/Game/FactoryGame/Recipes/Buildings/Ramps/Recipe_Ramp_8x%d_01.Recipe_Ramp_8x%d_01_C"),Height,Height));
 }
 Teach(6,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_Mam.Recipe_Mam_C"));
 auto Append=[&](UClass* Schema,const FPlans& Plans){
  if(Plans.IsEmpty())return;
  auto* Grant=NewObject<UFGUnlockRecipe>(Schema->GetDefaultObject(),Class);
  *Field->ContainerPtrToValuePtr<FPlans>(Grant)=Plans;
  Rewards(Schema).Add(Grant);
 };
 int Retired=0,Swapped=0;
 for(auto& Card:Cards){
  UClass* Schema=Card.Schema;
  const bool Starter=Schema==HWLesson(0)||Schema->GetName().StartsWith(TEXT("Schematic_Tutorial"));
  FPlans Plans;
  auto& List=Rewards(Schema);
  for(auto& Old:Card.Original){
   auto* Grant=Cast<UFGUnlockRecipe>(Old.Get());
   if(!Grant||Grant->GetOuter()->IsA<UHWStep>())continue;
   List.RemoveSingle(Grant);
   for(auto Plan:Grant->GetRecipesToUnlock()){
    if(!Plan||Early.Contains(Plan.Get()))continue;
    const FName Key=Plan->GetFName();
    if(HWRetiredPlan(Key)){++Retired;continue;}
    if(auto* Match=Utilities.Find(Plan.Get())){Plan=*Match;++Swapped;}
    if(Starter){
     int* Gate=Training.Find(Key);
     Lessons[Gate?*Gate:6].AddUnique(Plan);
    }else Plans.AddUnique(Plan);
   }
  }
  Append(Schema,Plans);
 }
 for(int I=1;I<=6;++I)Append(HWLesson(I),Lessons[I]);
 const TCHAR* Guide[]={
  TEXT("Roll sheet and stamp rivets on the Press. Unlock the Equipment Workshop and craft an Object Scanner there to find Mercer Spheres."),
  TEXT("Press spindles from iron billets and draw wire from copper rod. Unlock chalk concrete, foundations and ramps."),
  TEXT("Crush chalk and press it into concrete. Make gears and cable on the Press. Unlock the MAM and begin field research before commissioning the Rift.")
 };
 for(int I=4;I<=6;++I)if(auto* Lesson=HWLesson(I))
  if(auto* Desc=FindFProperty<FTextProperty>(Lesson,TEXT("mDescription")))
   Desc->SetPropertyValue_InContainer(Lesson->GetDefaultObject(),FText::FromString(Guide[I-4]));
 UE_LOG(LogHighwater,Display,TEXT("Outpost curriculum %d cards, %d retired, %d utility replacements"),Cards.Num(),Retired,Swapped);
}
