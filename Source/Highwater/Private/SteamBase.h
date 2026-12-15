#pragma once
#include "Works.h"
#include "SteamBase.generated.h"

// Keep the manufacturer's saved inventories, pipe simulation, recipe UI and
// replication. The turbine is a source on its existing power terminal.
UCLASS(Abstract)
class AHWSteamBase : public AHWMachine
{
 GENERATED_BODY()
public:
 AHWSteamBase();
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;
 virtual void Factory_Tick(float DeltaSeconds) override;
 virtual float GetIdlePowerConsumption() const override { return 0.f; }
 virtual void SetIsProductionPaused(bool bPaused) override;
protected:
 virtual bool Factory_HasPower() const override;
 virtual bool CanProduce_Implementation() const override;
 virtual void Factory_ConsumeIngredients() override;
private:
 // Work remaining from metered steam is saved, just like rotor progress.
 // Supply to the circuit is always recalculated after a load.
 UPROPERTY(SaveGame)
 double RemainingWorkMJ = 0.;
 void Supply(float MW);
};
