#include "Works.h"
#include "WorksCatalog.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "Components/StaticMeshComponent.h"
#include "UObject/UnrealType.h"
#include "Engine/World.h"
#include "Buildables/FGBuildableGeneratorFuel.h"

void UHighwaterWorld::PatchProducts()
{
 // Reconcile inherited alternates, build-gun bills, MAM costs and unedited outputs.
 // Never rewrite player inventories, live conveyors, or a third-party mod.
 // Existing stacks retain their original class and quantity. Mirror only the
 // visual fields of mapped factory goods so old stacks use the same art.
 for(const auto& Pair:Products){
  if(!Pair.Key||!Pair.Value)continue;
  UObject* OriginalItem=Pair.Key->GetDefaultObject();
  UObject* NewItem=Pair.Value->GetDefaultObject();
  for(const TCHAR* FieldName:{TEXT("mSmallIcon"),TEXT("mPersistentBigIcon"),TEXT("mConveyorMesh")}){
   auto* Property=FindFProperty<FObjectProperty>(UFGItemDescriptor::StaticClass(),FieldName);
   if(Property && Property->GetObjectPropertyValue_InContainer(NewItem))
    Property->CopyCompleteValue_InContainer(OriginalItem,NewItem);
  }
 }
 int32 Updated=0;
 auto Remap=[&](UObject* Object,const TCHAR* Field){
  auto* Array=FindFProperty<FArrayProperty>(Object->GetClass(),Field);
  auto* Element=Array?CastField<FStructProperty>(Array->Inner):nullptr;
  if(!Element||Element->Struct!=FItemAmount::StaticStruct())return false;
  auto& Rows=*Array->ContainerPtrToValuePtr<FBill>(Object);
  bool Changed=false;
  for(auto& Part:Rows)if(auto* Match=Products.Find(Part.ItemClass.Get())){
   Part.ItemClass=Match->Get();Changed=true;++Updated;
  }
  return Changed;
 };
 for(TObjectIterator<UClass> It;It;++It){
  UClass* Type=*It;
  if(Type->HasAnyClassFlags(CLASS_Abstract|CLASS_Deprecated))continue;
  if(Type->IsChildOf(AFGBuildableGeneratorFuel::StaticClass())&&Type->GetPathName().StartsWith(TEXT("/Game/FactoryGame/"))){
   const auto* Defaults=FindFProperty<FArrayProperty>(Type,TEXT("mDefaultFuelClasses"));
   if(Defaults&&CastField<FSoftClassProperty>(Defaults->Inner)){
    auto& Fuels=*Defaults->ContainerPtrToValuePtr<TArray<TSoftClassPtr<UFGItemDescriptor>>>(Type->GetDefaultObject());
    const auto Before=Fuels;
    for(const auto& Fuel:Before)for(const auto& Pair:Products)
     if(Fuel.ToSoftObjectPath()==FSoftObjectPath(Pair.Key.Get()))
      Fuels.AddUnique(TSoftClassPtr<UFGItemDescriptor>(Pair.Value.Get()));
   }
   continue;
  }
  if(!Type->IsChildOf(UFGRecipe::StaticClass())&&!Type->IsChildOf(UFGSchematic::StaticClass()))continue;
  if(!Type->GetPathName().StartsWith(TEXT("/Game/FactoryGame/")))continue;
  auto* Object=Type->GetDefaultObject();
  if(Type->IsChildOf(UFGSchematic::StaticClass())){Remap(Object,TEXT("mCost"));continue;}
  Remap(Object,TEXT("mIngredients"));
  if(Remap(Object,TEXT("mProduct"))&& !Type->GetName().StartsWith(TEXT("Recipe_Alternate_"))){
   if(auto* Flag=FindFProperty<FBoolProperty>(Type,TEXT("mDisplayNameOverride")))Flag->SetPropertyValue_InContainer(Object,false);
  }
 }
 UE_LOG(LogHighwater,Display,TEXT("Highwater product references changed=%d classes=%d"),Updated,Products.Num());
}

void UHighwaterWorld::DressNode(AFGResourceNode* Node)
{
 if(!Node||GetWorld()->GetNetMode()==NM_DedicatedServer)return;
 UClass* Resource=Node->GetResourceClass().Get();
 if(!Resource||!Resource->IsChildOf(UHWSeam::StaticClass()))return;
 UMaterialInstanceDynamic* Strata=VeinMaterials.FindRef(Resource);
 if(!Strata){
  struct FColorPair { UClass* Kind; uint32 Rock; uint32 Vein; };
  const FColorPair Palette[]={
   {UHWPartSiderite::StaticClass(),0x563728,0xe5ab78},
   {UHWPartChalcopyrite::StaticClass(),0x175053,0xe7b342},
   {UHWPartMarl::StaticClass(),0x968c78,0xfff6dc},
   {UHWPartShale::StaticClass(),0x111317,0x545868},
   {UHWPartQuartzite::StaticClass(),0x866270,0xffebeb},
   {UHWPartLaterite::StaticClass(),0x762e20,0xe8a16a},
   {UHWPartBrimstone::StaticClass(),0x776326,0xffe04a},
   {UHWPartAuriferite::StaticClass(),0x433a30,0xd7ad51},
   {UHWPartBreccia::StaticClass(),0x3b3054,0xad8fdf},
   {UHWPartVeinstone::StaticClass(),0x263127,0x9ac45d}};
  auto* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_HWStrata.M_HWStrata"));
  if(!Base)return;
  auto Color=[](uint32 V){return FLinearColor::FromSRGBColor(FColor(uint8(V>>16),uint8(V>>8),uint8(V),255));};
  for(const auto& Row:Palette)if(Resource==Row.Kind){
   Strata=UMaterialInstanceDynamic::Create(Base,this);
   Strata->SetVectorParameterValue(TEXT("Rock"),Color(Row.Rock));
   Strata->SetVectorParameterValue(TEXT("Vein"),Color(Row.Vein));
   VeinMaterials.Add(Resource,Strata);break;
  }
 }
 if(!Strata)return;
 auto Paint=[Strata](AActor* Owner){
  if(!IsValid(Owner))return;
  TInlineComponentArray<UStaticMeshComponent*> Components(Owner);
  for(auto* Mesh:Components)if(Mesh->GetStaticMesh()&&Mesh->IsVisible())
   for(int32 Slot=0;Slot<Mesh->GetNumMaterials();++Slot)
    if(Mesh->GetMaterial(Slot)!=Strata)Mesh->SetMaterial(Slot,Strata);
 };
 Paint(Node);
 static const FSoftObjectProperty* Link=FindFProperty<FSoftObjectProperty>(AFGResourceNodeBase::StaticClass(),TEXT("mMeshActor"));
 if(Link)Paint(Cast<AActor>(Link->GetObjectPropertyValue_InContainer(Node)));
}

#include "EngineUtils.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
void UHighwaterWorld::CheckFieldProducts()
{
 int32 Bad=0,Seen=0,Visible=0,Painted=0;
 for(TObjectIterator<UClass> It;It;++It){
  UClass* Kind=*It;
  if(Kind->HasAnyClassFlags(CLASS_Abstract|CLASS_Deprecated))continue;
  if(!Kind->IsChildOf(UFGRecipe::StaticClass())&&!Kind->IsChildOf(UFGSchematic::StaticClass()))continue;
  if(!Kind->GetPathName().StartsWith(TEXT("/Game/FactoryGame/"))&&!Kind->GetPathName().StartsWith(TEXT("/Script/Highwater.")))continue;
  auto Check=[&](const FBill& Rows){
   for(const auto& Part:Rows)if(Products.Contains(Part.ItemClass.Get())){
    if(Bad<8)UE_LOG(LogHighwater,Warning,TEXT("HighwaterCheck stale %s in %s"),*GetNameSafe(Part.ItemClass.Get()),*Kind->GetName());
    ++Bad;
   }
  };
  if(Kind->IsChildOf(UFGRecipe::StaticClass())){
   auto* R=Kind->GetDefaultObject<UFGRecipe>();
   Check(R->GetIngredients());Check(R->GetProducts());
  }else Check(UFGSchematic::GetCost(Kind));
  ++Seen;
 }
 for(TActorIterator<AFGResourceNode> It(GetWorld());It;++It){
  auto* Expected=VeinMaterials.FindRef(It->GetResourceClass().Get()).Get();
  if(!Expected)continue;
  auto CheckMesh=[&](AActor* Owner){
   if(!IsValid(Owner))return;
   TInlineComponentArray<UStaticMeshComponent*> Meshes(Owner);
   for(auto* M:Meshes)if(M->GetStaticMesh()&&M->IsVisible()&&M->GetNumMaterials()){
    ++Visible;if(M->GetMaterial(0)==Expected)++Painted;
   }
  };
  CheckMesh(*It);
  if(auto* Link=FindFProperty<FSoftObjectProperty>(AFGResourceNodeBase::StaticClass(),TEXT("mMeshActor")))CheckMesh(Cast<AActor>(Link->GetObjectPropertyValue_InContainer(*It)));
 }
 const auto* Rod=GetDefault<UHWPartCuRod>();
 auto* MeshField=FindFProperty<FObjectPropertyBase>(UFGItemDescriptor::StaticClass(),TEXT("mConveyorMesh"));
 auto* Mesh=MeshField?MeshField->GetObjectPropertyValue_InContainer(Rod):nullptr;
 UE_LOG(LogHighwater,Display,TEXT("HighwaterCheck records=%d stale=%d strata=%d painted=%d/%d rod=%s"),Seen,Bad,VeinMaterials.Num(),Painted,Visible,*GetNameSafe(Mesh));
}

