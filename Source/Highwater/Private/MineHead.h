#pragma once
#include "Works.h"
#include "MineHead.generated.h"

// An adjacent extraction rig. Placement uses normal factory clearances,
// while the ore lease belongs to the node and excludes stock extractors.
UCLASS(Abstract)
class AHWMineHeadBase : public AHWMachine
{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual void Dismantle_Implementation() override;
 virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
 FString MineStatus() const;
 AFGResourceNode* BoundOreNode() const {return OreNode.Get();}
 int32 ReservedOre() const;
 float NodeFactor() const {return HeadGrade==0?1.f:float(HeadGrade)*.5f;}
protected:
 virtual bool CanProduce_Implementation() const override;
 virtual void Factory_TickProducing(float DeltaSeconds) override;
private:
 UFUNCTION() void JobChanged(TSubclassOf<UFGRecipe> Job);
 UFUNCTION() void ApplyGrade();
 void ServiceDrill();
 void ReleaseDrill(bool Forget);
 void StopDrill();
 AFGResourceNode* SelectSeam(UClass* Kind,int32 Charge) const;
 bool HasCharge() const;
 FTimerHandle ServiceHandle;
 TWeakObjectPtr<AFGResourceNode> OreNode;
 double ScanAfter=0.;
 // The game does not save mIsOccupied on nodes. Remember the chosen seam
 // independently of the streamed actor and reacquire it after BeginPlay.
 UPROPERTY(SaveGame) FVector SeamLocation=FVector::ZeroVector;
 UPROPERTY(SaveGame) bool HasSeam=false;
 UPROPERTY(SaveGame) TSubclassOf<UFGRecipe> BoreJob;
 UPROPERTY(SaveGame) int32 ChargeInDrill=0;
 UPROPERTY(ReplicatedUsing=ApplyGrade) uint8 HeadGrade=0;
};
