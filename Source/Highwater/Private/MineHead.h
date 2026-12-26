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
 virtual void Factory_ProductionCycleCompleted(float Rate) override;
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
// Dry rigs share the auger and local ore discovery. Only the powered
// model leases a seam and has a conveyor connector.
UCLASS(Abstract)
class AHWCompactDrill : public AHWMineHeadBase
{
 GENERATED_BODY()
public:
 AHWCompactDrill();
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual bool AssignInputAccessIndices(TSubclassOf<UFGRecipe>) override {return true;}
 void DetectOre();
private:
 UFUNCTION() void SyncOreOutput(TSubclassOf<UFGRecipe> Recipe);
 UPROPERTY() TObjectPtr<UStaticMeshComponent> Auger;
 UPROPERTY() TObjectPtr<UStaticMeshComponent> Cartridge;
 FTimerHandle DrillTimer;
 void SpinDrill();
protected:
 void ShowCartridge(bool Visible);
};
UCLASS()
class AHWGridDrill : public AHWCompactDrill
{
 GENERATED_BODY()
};
UCLASS()
class UHWBuildGridDrill : public UHWBuilding
{
 GENERATED_BODY()
};
UCLASS()
class UHWPlaceGridDrill : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class AHWFieldDrill : public AHWCompactDrill
{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual void Dismantle_Implementation() override;
 virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& Out) const override;
 virtual bool Factory_HasPower() const override {return Drive.Load();}
 virtual bool AssignOutputAccessIndices(TSubclassOf<UFGRecipe>) override {return true;}
 virtual bool CanProduce_Implementation() const override {return Drive.Load()&&Super::CanProduce_Implementation();}
 void ReserveDrive(AHWLogbook* Book,int32 Limit);
private:
 void ReturnDrive();
 void SetDrive(bool Enabled);
 UFUNCTION() void SyncDrive();
 UPROPERTY(ReplicatedUsing=SyncDrive) bool bHasDrive=false;
 TAtomic<bool> Drive{false};
 bool Retired=false;
};
UCLASS()
class UHWBuildFieldDrill : public UHWBuilding
{
 GENERATED_BODY()
};
UCLASS()
class UHWPlaceFieldDrill : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillSiderite : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillChalcopyrite : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillMarl : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillShale : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillQuartzite : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillBrimstone : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillAuriferite : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillBreccia : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillLaterite : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWDrillVeinstone : public UHWPlan
{
 GENERATED_BODY()
};

bool HWDrillSite(UWorld* World,FVector At,bool Portable);
void HWFilterDrillRecipes(const AFGBuildableManufacturer* Machine,FPlans& Recipes);
void HWFieldDrillPlans(UWorld* World,int Order);
