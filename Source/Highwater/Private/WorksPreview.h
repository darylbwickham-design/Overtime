#pragma once

#include "Hologram/FGFactoryHologram.h"
#include "FGConstructDisqualifier.h"
#include "Hologram/FGGenericBuildableHologram.h"
#include "WorksPreview.generated.h"

UCLASS()
class UHWNoWorkshopDrive : public UFGConstructDisqualifier
{
 GENERATED_BODY()
 UHWNoWorkshopDrive(){mDisqfualifyingText=NSLOCTEXT("Overtime","NoDrive","All drives are in use. Dismantle a Field Drill or workshop to free one.");}
};

// Highwater declares the machine connectors as native default subobjects.
// Restore any the standard Blueprint preview pass didn't pick up.
UCLASS()
class UHWNoDrillOre : public UFGConstructDisqualifier
{
 GENERATED_BODY()
 UHWNoDrillOre(){mDisqfualifyingText=NSLOCTEXT("Overtime","DrillOre","Place on an unlocked ore node. A powered miner requires a free node.");}
};

UCLASS()
class AHWWorksPreview : public AFGFactoryHologram
{
 GENERATED_BODY()
public:
 virtual void CheckValidPlacement() override;
 bool WithWorkshopReservation(TFunctionRef<void()> Build);
 bool WorkshopSeat(int32& Seat) const;
 struct FHWWorkshopReservation* PendingReservation=nullptr;
 virtual bool IsValidHitResult(const FHitResult& Hit) const override;
 virtual int32 GetRotationStep() const override;
 virtual void SetHologramLocationAndRotation(const FHitResult& Hit) override;
 virtual bool TrySnapToActor(const FHitResult& Hit) override;
 virtual void GetIgnoredClearanceActors(TSet<AActor*>& IgnoredActors) const override;
 virtual AActor* Construct(TArray<AActor*>& OutActors,FNetConstructionID ID) override;
 virtual void BeginPlay() override;
};

UCLASS()
class UHWOneOutpost : public UFGConstructDisqualifier
{
 GENERATED_BODY()
 UHWOneOutpost(){mDisqfualifyingText=NSLOCTEXT("Overtime","OneOutpost","An Outpost has already been deployed.");}
};

UCLASS()
class AHWOutpostPreview : public AFGGenericBuildableHologram
{
 GENERATED_BODY()
public:
 bool CanDeploy() const;
 bool FitTerrain(bool AllowMove);
 virtual void CheckValidPlacement() override;
 virtual bool TrySnapToActor(const FHitResult&) override {return false;}
 virtual void GetIgnoredClearanceActors(TSet<AActor*>& IgnoredActors) const override;
 virtual AActor* Construct(TArray<AActor*>& OutActors,FNetConstructionID ID) override;
};
