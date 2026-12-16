#pragma once
#include "CoreMinimal.h"
#include "FGRecipe.h"
#include "FGItemCategory.h"
#include "FGBuildSubCategory.h"
#include "FGResearchTree.h"
#include "FGSchematic.h"
#include "AvailabilityDependencies/FGSchematicPurchasedDependency.h"
#include "Resources/FGResourceNode.h"
#include "Resources/FGResourceDescriptor.h"
#include "Resources/FGBuildingDescriptor.h"
#include "Buildables/FGBuildableManufacturer.h"
#include "Buildables/FGBuildableGenerator.h"
#include "Unlocks/FGUnlockRecipe.h"
#include "Unlocks/FGUnlockScannableResource.h"
#include "Subsystems/WorldSubsystem.h"
#include "Components/StaticMeshComponent.h"
#include "FGSaveInterface.h"
#include "Works.generated.h"

class UModContentRegistry;
class UFGPowerConnectionComponent;
class UFGGamePhase;
class UFGPowerInfoComponent;
class UTexture2D;
class UStaticMesh;
DECLARE_LOG_CATEGORY_EXTERN(LogHighwater, Log, All);
using FPlans = TArray<TSubclassOf<UFGRecipe>>;
using FSteps = TArray<TSubclassOf<UFGSchematic>>;
using FBill = TArray<FItemAmount>;

UCLASS()
class UHWDrive : public UStaticMeshComponent
{
 GENERATED_BODY()
public:
 UHWDrive();
 static void Fit(AActor* Plant,USceneComponent* Frame,const TCHAR* Key);
 virtual void TickComponent(float dt,ELevelTick TickType,FActorComponentTickFunction* TickFunction) override;
 UPROPERTY() FVector Origin=FVector::ZeroVector;
 UPROPERTY() int32 Track=0;
 UPROPERTY() int32 Kind=0;
 UPROPERTY(Transient) TArray<TObjectPtr<UHWDrive>> Followers;
 void Pose(double Clock,double Load,double Lamp,double Pressure);
 double Phase=0,Speed=0,Acceleration=0,Signal=0,Needle=0,Gap=0,Lead=0,Rest=-1,Brake=0;
 // Transient presentation state only. Manufacturing and save data belong to the factory.
 FName DisplayRecipe=NAME_None;
 double Batch=0.;
 int32 IndexStep=0;
 bool Selected=true;
 int32 Band=-1;
};

UCLASS()
class UHWStockGroup : public UFGItemCategory
{
 GENERATED_BODY()
public:
 UHWStockGroup();
};
UCLASS()
class UHWBuildGroup : public UFGBuildCategory
{
 GENERATED_BODY()
public:
 UHWBuildGroup();
 void Icon(UTexture2D* Texture);
};
UCLASS()
class UHWPlantGroup : public UFGBuildSubCategory
{
 GENERATED_BODY()
public:
 UHWPlantGroup();
};
UCLASS(Abstract)
class UHWStock : public UFGItemDescriptor
{
 GENERATED_BODY()
public:
 void Setup(UClass* Peer,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Fluid);
 void Fabricate(UClass* Original,const TCHAR* Name,const TCHAR* Details,const TCHAR* Art);
};
UCLASS()
class UHWCassiterite : public UFGResourceDescriptor
{
 GENERATED_BODY()
public:
 void Setup(UClass* Peer,const TCHAR* Details);
};
UCLASS(Abstract)
class UHWSeam : public UFGResourceDescriptor
{
 GENERATED_BODY()
public:
 void Setup(UClass* ParentOre,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details);
};
UCLASS(Abstract)
class UHWBuilding : public UFGBuildingDescriptor
{
 GENERATED_BODY()
public:
 void Setup(UClass* Building,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 SortIndex);
 virtual FText GetItemNameInternal() const override {return mDisplayName;}
 virtual FText GetItemDescriptionInternal() const override {return mDescription;}
};
UCLASS(Abstract)
class UHWPlan : public UFGRecipe
{
 GENERATED_BODY()
public:
 void Setup(const TCHAR* Title,const FBill& Needs,const FBill& Goods,float Seconds,UClass* Producer,UClass* Manual=nullptr,UClass* Secondary=nullptr);
};
UCLASS(Abstract)
class AHWMachine : public AFGBuildableManufacturer
{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
 UFUNCTION() void Received(TSubclassOf<UFGItemDescriptor> Product,int32 Count,UFGInventoryComponent* Source);
 int32 ReadCount(int32 Slot){return FPlatformAtomics::InterlockedExchange(&Counts[Slot],0);}
protected:
 volatile int32 Counts[6]={};
 void InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW,int32 In,int32 Out,int32 PipeIn,int32 PipeOut);
 virtual void PostInitializeComponents() override;

 UPROPERTY() TObjectPtr<UFGPowerConnectionComponent> WorksPlug;
};
UCLASS(Abstract)
class AHWGenerator : public AFGBuildableGenerator
{
 GENERATED_BODY()
protected:
 void InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW);
 virtual void PostInitializeComponents() override;
 virtual bool CanStartPowerProduction_Implementation() const override {return true;}
 virtual void Factory_StartPowerProduction_Implementation() override;
 virtual void Factory_StopPowerProduction_Implementation() override;
 virtual void Factory_TickPowerProduction_Implementation(float dt) override;
 UPROPERTY() TObjectPtr<UFGPowerConnectionComponent> WorksPlug;
};
UCLASS()
class UHWGate : public UFGSchematicPurchasedDependency
{
 GENERATED_BODY()
public:
 void Link(const FSteps& Parents){mSchematics=Parents;mRequireAllSchematicsToBePurchased=true;}
};
UCLASS()
class UHWGrant : public UFGUnlockRecipe
{
 GENERATED_BODY()
public:
 void Set(const FPlans& Grants){mRecipes=Grants;}
};
UCLASS(Abstract)
class UHWStep : public UFGSchematic
{
 GENERATED_BODY()
public:
 virtual FPrimaryAssetId GetPrimaryAssetId() const override {return FPrimaryAssetId(UFGSchematic::StaticClass()->GetFName(),GetClass()->GetFName());}
 void Setup(const TCHAR* Title,const TCHAR* Details,int32 Tier,const TCHAR* Icon,const FBill& Cost,const FSteps& Parents,const FPlans& Grants,int32 Index);
 FText Brief()const{return mDescription;}
};
struct FHWNode{UClass* Step;int32 X;int32 Y;TArray<FIntPoint> Parents;};
UCLASS(Abstract)
class UHWTree : public UFGResearchTree
{
 GENERATED_BODY()
public:
 virtual FPrimaryAssetId GetPrimaryAssetId() const override {return FPrimaryAssetId(UFGResearchTree::StaticClass()->GetFName(),GetClass()->GetFName());}
 bool Layout(const TCHAR* Name,const TCHAR* Details,const TCHAR* Icon,const TArray<FHWNode>& List);
};
UCLASS()
class AHWLogbook : public AActor, public IFGSaveInterface
{
 GENERATED_BODY()
public:
 virtual bool ShouldSave_Implementation() const override {return true;}
 virtual bool NeedTransform_Implementation() override {return false;}
 UPROPERTY(SaveGame) int32 Trials=0;
 UPROPERTY(SaveGame) FString LastMessage;
};

struct FHWSample{int32 Output[6]={};};
UCLASS()
class UHighwaterWorld : public UWorldSubsystem
{
 GENERATED_BODY()
public:
 void Initialize(FSubsystemCollectionBase& Collection) override;
 void OnWorldBeginPlay(UWorld& World) override;
 void Deinitialize() override;
 UFUNCTION() void Purchased(TSubclassOf<UFGSchematic> Step);
 UFUNCTION() void Advanced(UFGGamePhase* Phase,bool Suppressed);
 UFUNCTION() void Completed(bool Suppressed);
 int32 Certificates() const {return Book.IsValid()?Book->Trials:0;}
 int32 RollingCount(int32 Slot) const {return Slot>=0&&Slot<6?Rolling.Output[Slot]:0;}
 void Queue(const FString& Key);
private:
 void Sample();
 FString Orders() const;
 void PollKeys();
 void Dispatch();
 void Silence();
 int32 CheckRadio();
 FTimerHandle MeterTimer,KeyTimer;
 TWeakObjectPtr<AHWLogbook> Book;
 FHWSample History[120],Rolling;
 int32 Cursor=0,Elapsed=0;
 bool bBoard=false,bBoardHeld=false,bInterrupted=false;
 TArray<FString> Inbox;
 UPROPERTY(Transient) TObjectPtr<class UAudioComponent> Radio;
 double InterruptedAt=0;
 void Survey();
 int32 MapScanner(UObject* Owner,FName Field);
 void UpdateInstrument();
 void SelfCheck();
 void AdaptPhase(int32 Number,const TCHAR* Title,const FBill& Bill);
 bool bReady=false;
 bool bMeter=false;
 TSharedPtr<class SWidget> Overlay;
 TSharedPtr<class SHWConsole> Panel,Board,Receiver;
 FString Notice;
 double NoticeEnds=0;
 double NoticeDuration=1;
 TMap<UClass*,UClass*> SeamTypes;
 UPROPERTY(Transient) TMap<TObjectPtr<UClass>,TObjectPtr<UClass>> Products;
 void PatchProducts();
 void CheckFieldProducts();
 void DressNode(AFGResourceNode* Node);
 UPROPERTY(Transient) TMap<TObjectPtr<UClass>,TObjectPtr<class UMaterialInstanceDynamic>> VeinMaterials;
 void MapSites(ULevel* Level,UWorld* World);
 bool bHeld=false;
 void RefreshStudies();
 int32 Known=0;
 float Observed=0,Busy=0,Idle=0,Longest=0;
 TWeakObjectPtr<AFGBuildableManufacturer> Subject;
 FTimerHandle SurveyTimer, InstrumentTimer;
 TMap<TWeakObjectPtr<UFGGamePhase>,TPair<FText,FBill>> Original;
 UPROPERTY(Transient) TArray<TObjectPtr<UObject>> PhaseAssets;
};
