#pragma once
#include "CoreMinimal.h"
#include "Configuration/ModConfiguration.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "OutpostOptions.generated.h"

UCLASS()
class UHWOutpostOptions : public UModConfiguration
{
 GENERATED_BODY()
public:
 UHWOutpostOptions();
 static bool PhaseControls(UWorld* World);
};

UCLASS()
class UHWOptionsRegistration : public UGameInstanceSubsystem
{
 GENERATED_BODY()
public:
 void Initialize(FSubsystemCollectionBase& Collection) override;
};
