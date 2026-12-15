#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "FGSaveInterface.h"
#include "ItemAmount.h"
#include "Civil.generated.h"

class AFGBuildableStorage;
class AFGCharacterPlayer;

namespace HWCivil
{
 void Start(UWorld* World);
}

// One ledger per save. The items themselves are always in native inventories.
// A reference follows the specific container, never coordinates or class alone.
UCLASS()
class AHWStockyard final : public AActor, public IFGSaveInterface
{
 GENERATED_BODY()
public:
 AHWStockyard();
 virtual bool ShouldSave_Implementation() const override { return Stores.Num()>0 || Lots!=1; }
 virtual bool NeedTransform_Implementation() override { return false; }
 virtual void PreSaveGame_Implementation(int32 SaveVersion,int32 GameVersion) override;
 virtual void GatherDependencies_Implementation(TArray<UObject*>& Out) override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 static AHWStockyard* Get(UWorld* World);
 void BeginPolling();
 void Show(const FString& Body,bool Rope=false);
 bool Toggle(AFGBuildableStorage* Bin);
 int32 CycleLots();
 int32 Request(AFGCharacterPlayer* Worker,const TArray<FItemAmount>& Cost,bool SurveyOnly,FString& Out);
 int32 GetLimit(AFGBuildableStorage* Bin) const;
 int32 GetLots() const {return Lots;}
 bool IsMarked(AFGBuildableStorage* Bin) const;
private:
 UPROPERTY(SaveGame) TArray<TObjectPtr<AFGBuildableStorage>> Stores;
 UPROPERTY(SaveGame) int32 Lots=1;
 FTimerHandle PollTimer,MessageTimer;
 bool bDown=false,bMoving=false;
 void Prune();
 void Poll();

 void Hide();
 TSharedPtr<class SWidget> Display;
};
