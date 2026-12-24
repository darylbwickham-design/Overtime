#pragma once
#include "CoreMinimal.h"
#include "FGRemoteCallObject.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "WorkshopRemote.generated.h"

UCLASS()
class UHWWorkshopRegistry : public UGameInstanceSubsystem
{
 GENERATED_BODY()
public:
 virtual void Initialize(FSubsystemCollectionBase& Collection) override;
};
UCLASS()
class UHWWorkshopRemote : public UFGRemoteCallObject
{
 GENERATED_BODY()
public:
 UFUNCTION(Server,Reliable) void ServerWorkshop(uint8 Action);
 UFUNCTION(Client,Reliable) void ClientWorkshop(const FString& Report);
 UPROPERTY(Replicated) bool Ready=true;
 virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& OutLifetimeProps) const override;
 FString ReportText;
private:
 FString Selection,Confirm,Feedback;
 double FeedbackUntil=0;
 FString FitBelt();
 double Until=0;
 double LastRequest=-1;
};
