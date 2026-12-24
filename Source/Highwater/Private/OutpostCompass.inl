#include "FGActorRepresentation.h"
#include "FGActorRepresentationManager.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInterface.h"
#include "UObject/UnrealType.h"

static void HWOutpostCompass(UWorld* World,const FVector& Location,bool Remove=false)
{
 static TWeakObjectPtr<AFGActorRepresentationManager> LastManager;
 static TWeakObjectPtr<UFGActorRepresentation> Home;
 auto* Manager=AFGActorRepresentationManager::Get(World);
 if(!Manager)return;
 if(LastManager.Get()!=Manager){Home.Reset();LastManager=Manager;}
 if(Remove){
  if(Home.IsValid()&&!Home->GetRealActor()&&Home->GetRepresentationText().ToString()==TEXT("Outpost"))
   Manager->RemoveRepresentation(Home.Get());
  Home.Reset();
  return;
 }
 if(Home.IsValid())return;

 // Build_TradingPost assigns both the map texture and a separate masked UI
 // material. The no-actor factory only takes the texture. Install the material
 // before registration, when the compass creates its dynamic material.
 auto* Icon=LoadObject<UTexture2D>(nullptr,TEXT("/Game/FactoryGame/Interface/UI/Assets/Map/MapCompass_Icon_hub.MapCompass_Icon_hub"));
 auto* Face=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/FactoryGame/Interface/UI/Minimap/IconMaterials/MI_CompassIcon_Hub.MI_CompassIcon_Hub"));
 auto* MaterialField=FindFProperty<FObjectPropertyBase>(UFGActorRepresentation::StaticClass(),TEXT("mRepresentationCompassMaterial"));
 if(!Icon||!Face||!MaterialField){
  UE_LOG(LogHighwater,Warning,TEXT("Outpost compass missing native resources: texture=%s material=%s field=%d"),
   *GetNameSafe(Icon),*GetNameSafe(Face),int(MaterialField!=nullptr));
  return;
 }
 TArray<UFGActorRepresentation*> Known;
 Manager->GetAllActorRepresentations(Known);
 for(auto* Rep:Known){
  if(!IsValid(Rep)||Rep->GetRepresentationType()!=ERepresentationType::RT_Hub||
     FVector::DistSquared(Rep->GetActorLocation(),Location)>=10000.)continue;
  if(Rep->GetRealActor()||Rep->GetRepresentationCompassMaterial()==Face){
   Home=Rep;return;
  }
  // Replace only a previous actorless Outpost pin that lacks its material.
  if(Rep->GetRepresentationText().ToString()==TEXT("Outpost"))Manager->RemoveRepresentation(Rep);
 }
 auto* Mark=Manager->CreateNewRepresentationNoActor(Location,Icon,FLinearColor::White,0.f,true,true,ERepresentationType::RT_Hub);
 if(!Mark)return;
 MaterialField->SetObjectPropertyValue_InContainer(Mark,Face);
 if(auto* Label=FindFProperty<FTextProperty>(Mark->GetClass(),TEXT("mRepresentationText")))
  *Label->ContainerPtrToValuePtr<FText>(Mark)=NSLOCTEXT("Overtime","OutpostPin","Outpost");
 Manager->AddRepresentation(Mark);
 Mark->SetLocalCompassViewDistance(ECompassViewDistance::CVD_Always);
 Home=Mark;
 UE_LOG(LogHighwater,Display,TEXT("Outpost compass texture=%s material=%s visible=%d"),
  *GetNameSafe(Mark->GetRepresentationTexture()),*GetNameSafe(Mark->GetRepresentationCompassMaterial()),int(Mark->GetShouldShowInCompass()));
}
