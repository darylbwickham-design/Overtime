#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/HUD.h"
#include "Lance.generated.h"

UCLASS()
class ALanceMode: public AGameModeBase {
 GENERATED_BODY()
public:
 ALanceMode();
 virtual void BeginPlay() override;
};

UCLASS()
class ALanceHUD: public AHUD {
 GENERATED_BODY()
public:
 virtual void DrawHUD() override;
};

UCLASS()
class ALanceRig: public AActor {
 GENERATED_BODY()
public:
 ALanceRig();
 virtual void BeginPlay() override;
 virtual void Tick(float DeltaSeconds) override;
 FVector Point(FString Name) const;
 float TimeSec=252.f;
 void ApplyPose(float Seconds);
 void PaintHUD(UCanvas* Screen);
 struct FLanceRuntime* Rig=nullptr;
 virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;
};
