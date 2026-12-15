#include "SteamBase.h"
#include "WorksCatalog.h"
#include "FGInventoryComponent.h"
#include "FGPowerInfoComponent.h"

namespace HWThermal
{
 // At nominal speed each 8 m³ charge delivers 900 MJ over six seconds.
 constexpr float RatedMW = 150.f;
 constexpr double BatchMJ = 900.;
 constexpr int32 SteamLitres = 8000;
 constexpr int32 ReturnLitres = 10000;
 // Allow carry across the integration step where successive charges meet.
 constexpr double MaxWorkMJ = BatchMJ + RatedMW;
}

AHWSteamBase::AHWSteamBase()
{
 // The native factory still registers a real power info node with 0 MW draw.
 OverridePowerConsumption(true);
 mCanChangeProductionBoost = false;
}

void AHWSteamBase::BeginPlay()
{
 Super::BeginPlay();
 if (!HasAuthority()) return;
 RemainingWorkMJ = FMath::IsFinite(RemainingWorkMJ) ? FMath::Clamp(RemainingWorkMJ, 0., HWThermal::MaxWorkMJ) : 0.;
 if (mPowerInfo)
 {
  mPowerInfo->SetTargetConsumption(0.f);
  mPowerInfo->SetMaximumTargetConsumption(0.f);
  mPowerInfo->SetBaseProduction(0.f);
 }
 // Set only a new, unconfigured unit. Reapplying the saved job would reset
 // the pressure charge, fluid filters and progress on a partially run batch.
 if (!GetCurrentRecipe() && GetInputInventory() && GetOutputInventory())
  SetRecipe(UHWMakeExpandSteam::StaticClass());
}

void AHWSteamBase::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
 if (HasAuthority()) Supply(0.f);
 Super::EndPlay(EndPlayReason);
}

void AHWSteamBase::SetIsProductionPaused(bool bPaused)
{
 Super::SetIsProductionPaused(bPaused);
 if (bPaused && HasAuthority()) Supply(0.f);
}

bool AHWSteamBase::Factory_HasPower() const
{
 // Steam can restart a cold circuit. Do not wait for a powered consumer
 // before admitting steam or force a tripped circuit breaker to reset.
 return mPowerInfo && mPowerInfo->IsConnected();
}

bool AHWSteamBase::CanProduce_Implementation() const
{
 return Factory_HasPower() && GetCurrentRecipe().Get() == UHWMakeExpandSteam::StaticClass() &&
  Super::CanProduce_Implementation();
}

void AHWSteamBase::Factory_ConsumeIngredients()
{
 // Charge the shaft only when the stock manufacturer actually removes a
 // batch from the input. Selecting the recipe or inserting return water
 // cannot generate anything. The factory handles both ingredients once.
 auto* Inventory = GetInputInventory();
 const bool bMeter = Inventory && HasAuthority() && GetCurrentRecipe().Get() == UHWMakeExpandSteam::StaticClass();
 const int32 Before = bMeter ? Inventory->GetNumItems(UHWPartSteam::StaticClass()) : 0;
 Super::Factory_ConsumeIngredients();
 if (bMeter && Before - Inventory->GetNumItems(UHWPartSteam::StaticClass()) == HWThermal::SteamLitres)
  RemainingWorkMJ = FMath::Min(HWThermal::MaxWorkMJ, RemainingWorkMJ + HWThermal::BatchMJ);
}

void AHWSteamBase::Supply(float MW)
{
 if (mPowerInfo && mPowerInfo->GetBaseProduction() != MW) mPowerInfo->SetBaseProduction(MW);
}

void AHWSteamBase::Factory_Tick(float DeltaSeconds)
{
 const float Before = GetProductionProgress();
 Super::Factory_Tick(DeltaSeconds);
 if (!HasAuthority()) return;
 // A manufacturer's "producing" flag can stay set for a short coast period
 // with no material moving. Export only on actual work ticks, never on coast.
 if (!(DeltaSeconds > 0.f) || !Factory_HasPower() || IsProductionPaused() || !IsProducing() ||
     GetCurrentRecipe().Get() != UHWMakeExpandSteam::StaticClass() ||
     GetProductionProgress() == Before || RemainingWorkMJ <= 0. || !GetOutputInventory() ||
     !GetOutputInventory()->HasEnoughSpaceForStack(FInventoryStack(HWThermal::ReturnLitres,UHWPartCondensate::StaticClass())))
 {
  Supply(0.f);
  return;
 }
 const float Limit = HWThermal::RatedMW * FMath::Clamp(GetCurrentPotential(), 0.f, 2.5f);
 const float Power = FMath::Min(Limit, float(RemainingWorkMJ / double(DeltaSeconds)));
 RemainingWorkMJ = FMath::Max(0., RemainingWorkMJ - double(Power) * DeltaSeconds);
 Supply(Power);
}
