#pragma once
#include "Works.h"
#include "RopeBase.generated.h"

namespace HWRope
{
 void Poll(APlayerController* PC);
 bool LinkedNear(UWorld* World,const FVector& At,double RadiusCm);
}

UCLASS(Abstract)
class AHWRopeBase : public AHWMachine
{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual void Dismantle_Implementation() override;
 virtual float GetProductionProgress() const override {return Travel.Load();}
 bool Link(AHWRopeBase* Remote,FString& Message);
 void DisconnectSpan();
 bool Connected() const;
 FString RopeStatus() const;
 int32 Held() const {return Manifest;}
 bool Homebound() const {return Returning;}
protected:
 virtual bool CanProduce_Implementation() const override {return Running.Load();}
 // The selected recipes define inventory filters only. Never let a factory
 // tick consume or generate cargo. Only the owning terminal can deliver.
 virtual void Factory_ConsumeIngredients() override {}
 virtual void Factory_TickProducing(float) override {}
private:
 UPROPERTY(SaveGame) TObjectPtr<AHWRopeBase> Peer;
 UPROPERTY(SaveGame) bool Master=false;
 UPROPERTY(SaveGame) bool Returning=false;
 UPROPERTY(SaveGame) bool InTransit=false;
 UPROPERTY(SaveGame) float LegSeconds=0;
 UPROPERTY(SaveGame) int32 Manifest=0;
 UPROPERTY(SaveGame) TSubclassOf<UFGRecipe> Booked;
 TAtomic<bool> Running{false};
 TAtomic<float> Travel{0.f};
 FTimerHandle DispatchTimer;
 double NextCheck=0.;
 bool Blocked=false;
 FString State;
 UPROPERTY(Transient) TArray<TObjectPtr<UStaticMeshComponent>> LineParts;
 UPROPERTY(Transient) TObjectPtr<UStaticMeshComponent> Skip;
 void DispatchSkip();
 void ClearLine();
 void ShowLine();
 FVector Point(double Fraction) const;
 bool ClearPath() const;
 double Duration(bool Back) const;
 void StopBoth(const TCHAR* Why);
 void ResetLeg();
};
