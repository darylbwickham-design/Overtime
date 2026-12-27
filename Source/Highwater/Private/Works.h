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
#include "FGGamePhase.h"
#include "Buildables/FGBuildableHubTerminal.h"
#include "Buildables/FGBuildableSpaceElevator.h"
#include "Works.generated.h"

class UModContentRegistry;
void HWPaintEnamel(class UMaterialInstanceDynamic* Paint,const FFactoryCustomizationData& Swatch);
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
 double Batch=0.,LampCheck=0.;
 int32 IndexStep=0;
 bool Selected=true;
 bool WasDormant=false;
 FVector StockOffset=FVector::ZeroVector;
 double StockFit=1.;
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
class UHWOutpostKit : public UHWStock
{
 GENERATED_BODY()
public:
 void Prepare(UClass* Peer){
  Setup(Peer,TEXT("P_V3_DPStructuralKit"),TEXT("Outpost Kit"),TEXT("The recovered landing pod systems and folding frame. Use the Build Gun to deploy your Outpost."),0);
  mStackSize=EStackSize::SS_ONE;
  mCanBeDiscarded=false;
  UpdateCachedStackSize();
 }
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
 void Setup(UClass* Building,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 SortIndex,TSubclassOf<UFGBuildSubCategory> Section,bool IsGenerator);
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
UCLASS()
class UHWBuildOutpost : public UHWBuilding
{
 GENERATED_BODY()
};
UCLASS()
class UHWPlaceOutpost : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class AHWOutpostFoundation : public AFGBuildable
{
 GENERATED_BODY()
public:
 AHWOutpostFoundation(); void ReleaseRiftDisplay();
 const TArray<FFGClearanceData>& SurfaceRegions() const {return mClearanceData;}
 UPROPERTY() TObjectPtr<UStaticMeshComponent> LandingMesh;
 UPROPERTY() TObjectPtr<USceneComponent> DeckFrame;
 virtual void BeginPlay() override; virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual void ApplyCustomizationData_Native(const FFactoryCustomizationData& Data) override;
 virtual bool ShouldSave_Implementation() const override {return true;}
 virtual bool CanSample_Implementation() const override {return true;}
 virtual TSubclassOf<UFGRecipe> GetSampledRecipe_Implementation() const override {return UHWPlaceOutpost::StaticClass();}
 virtual bool CanDismantle_Implementation() const override;
 virtual void GetChildDismantleActors_Implementation(TArray<AActor*>& OutChildren) const override;
 virtual void GetDismantleRefund_Implementation(TArray<FInventoryStack>& Refund,bool NoCost) const override;
 virtual void Dismantle_Implementation() override;
};
UCLASS(Abstract)
class AHWMachine : public AFGBuildableManufacturer
{
 GENERATED_BODY()
public:
 virtual void ApplyCustomizationData_Native(const FFactoryCustomizationData& Data) override;
 virtual void BeginPlay() override;
 void InstallSignals();
 void RefreshSignals();
 struct FOutletLight {TWeakObjectPtr<USceneComponent> Port; TWeakObjectPtr<class UMaterialInstanceDynamic> Ink; bool On;};
 TArray<FOutletLight> OutputLights;
 TMap<FName,FVector> BeltTrimOffsets;
 UFUNCTION() void Received(TSubclassOf<UFGItemDescriptor> Product,int32 Count,UFGInventoryComponent* Source);
 int32 ReadCount(int32 Slot){return FPlatformAtomics::InterlockedExchange(&Counts[Slot],0);}
protected:
 volatile int32 Counts[6]={};
 void InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW,int32 In,int32 Out,int32 PipeIn,int32 PipeOut);
 virtual void PostInitializeComponents() override;

 UPROPERTY() TObjectPtr<UFGPowerConnectionComponent> WorksPlug;
};
UCLASS(Abstract)
class AHWFieldStand : public AHWMachine
{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
 virtual void EndPlay(const EEndPlayReason::Type Reason) override;
 virtual bool AssignInputAccessIndices(TSubclassOf<UFGRecipe>) override {return true;}
 virtual bool AssignOutputAccessIndices(TSubclassOf<UFGRecipe>) override {return true;}
 virtual bool Factory_HasPower() const override {return Drive.Load();}
 virtual void Factory_ProductionCycleCompleted(float Rate) override;
 virtual void PreSaveGame_Implementation(int32 Version,int32 GameVersion) override;
 void Release();
 virtual void Dismantle_Implementation() override;
 FString SlotName() const {return GetName();}
 friend class UHWWorkshopRemote;
 FString PlanList(class AFGPlayerController* PC,class AFGCharacterPlayer* Player);
 void StartNextOrder();
 bool ChangingOrder=false;
 UPROPERTY(SaveGame) TArray<TSubclassOf<UFGRecipe>> PendingJobs;
 UPROPERTY(SaveGame) TArray<int32> PendingAmounts;
 virtual bool CanProduce_Implementation() const override {return Drive.Load()&&Batches.Load()!=0&&Super::CanProduce_Implementation();}
 virtual void SetIsProductionPaused(bool Paused) override;
 UFUNCTION() void ClaimDrive(TSubclassOf<UFGRecipe> Recipe);
 static bool HasFreeDrive(UWorld* World,int32& Used,int32& Total);
 void EnsureTrays();
 static void Reconcile(UWorld* World);
 virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& Out) const override;
 void FitWorkshop(USceneComponent* Frame,const TCHAR* Key);
 void ToolMotion();
 FTimerHandle ToolTimer;
 UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Tools;
 UFUNCTION() void DisplayDrive();
 UPROPERTY() TObjectPtr<UStaticMeshComponent> Pack;
private:
 UPROPERTY(ReplicatedUsing=DisplayDrive) bool bDriveInstalled=false;
 void InstallDrive(bool Enabled);
 UPROPERTY(SaveGame) int32 SavedBatches=-1;
 UPROPERTY(SaveGame) int32 Slot=-1;
 TAtomic<int32> Batches{-1};
 TAtomic<bool> Drive{false};
};
UCLASS(Abstract)
class AHWGenerator : public AFGBuildableGenerator
{
 GENERATED_BODY()
public:
 virtual void ApplyCustomizationData_Native(const FFactoryCustomizationData& Data) override;
protected:
 virtual void BeginPlay() override;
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
class UHWRiftDeliveryGate : public UFGAvailabilityDependency
{
 GENERATED_BODY()
public:
 int32 Required=0;
 virtual bool AreDependenciesMet(UObject* Context) const override;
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
public: friend class UHWTree;
 virtual FPrimaryAssetId GetPrimaryAssetId() const override {return FPrimaryAssetId(UFGSchematic::StaticClass()->GetFName(),GetClass()->GetFName());}
 void Setup(const TCHAR* Title,const TCHAR* Details,int32 Tier,const TCHAR* Icon,const FBill& Cost,const FSteps& Parents,const FPlans& Grants,int32 Index);
 FText Brief()const{return mDescription;}
};
UCLASS()
class UHWRiftCommission : public UHWStep
{
 GENERATED_BODY()
};
UCLASS()
class UHWPortableSurvey : public UHWStep
{
 GENERATED_BODY()
};
UCLASS()
class UHWPlacePortableRift : public UHWPlan
{
 GENERATED_BODY()
};
UCLASS()
class UHWBuildPortableRift : public UHWBuilding
{
 GENERATED_BODY()
};
UCLASS()
class AHWPortableRift : public AFGBuildable
{
 GENERATED_BODY()
public:
 AHWPortableRift();
};
UCLASS()
class UHWOutpostCopper : public UHWStep
{
 GENERATED_BODY()
};
UCLASS()
class UHWOutpostMinerals : public UHWStep
{
 GENERATED_BODY()
};
void HWRegisterOutpostOrders(UModContentRegistry* Registry);
void HWRegisterOutpostRecipe(UModContentRegistry* Registry);
void HWRegisterDrillRecipes(UModContentRegistry* Registry);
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
 UPROPERTY(SaveGame) int32 Expedition=0;
 // Older saves with progress but no serialised deck still require migration.
 UPROPERTY(SaveGame) bool bOutpostPacked=false;
 bool NeedsOutpost() const {return Expedition==0||bOutpostPacked;}
 UPROPERTY(SaveGame) bool bRiftStorySent=false;
 UPROPERTY(SaveGame) bool bOutpostKitIssued=false;
 UPROPERTY(SaveGame) bool bLandingAnnounced=false;
 UPROPERTY(SaveGame) bool bKitAnnounced=false;
 UPROPERTY(SaveGame) FVector Site=FVector::ZeroVector;
 // Older sites were always aligned to the world axes.
 UPROPERTY(SaveGame) double SiteYaw=0.;
 FRotator SiteRotation(double Offset=0.) const{return FRotator(0.,SiteYaw+Offset,0.);}
 FVector SitePoint(const FVector& Local) const{return Site+SiteRotation().RotateVector(Local);}
 UPROPERTY(SaveGame) TMap<FString,int32> Delivered;
 UPROPERTY(SaveGame) TObjectPtr<class AFGBuildableStorage> RiftFeed;
 // Save actor references, leaving fuel, wires and production to the native factories.
 UPROPERTY(SaveGame) TArray<TObjectPtr<class AFGBuildableGeneratorFuel>> OutpostBurners;
 UPROPERTY(SaveGame) FString LastMessage;
 AHWLogbook();
 virtual void GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& Out) const override;
 UPROPERTY(Replicated,SaveGame) TArray<FString> DriveOwners;
 // Game-thread holds live only for the duration of a build-gun call.
 TSet<int32> HeldDrives;
 TSet<int32> HeldSeats;
};

struct FHWSample{int32 Output[6]={};};
// Stable class-default paths for the three intermediate Rift shipments.
UCLASS()
class UHWRiftInstrumentation : public UFGGamePhase { GENERATED_BODY() };
UCLASS()
class UHWRiftSync : public UFGGamePhase { GENERATED_BODY() };
UCLASS()
class UHWRiftAperture : public UFGGamePhase { GENERATED_BODY() };

// UI owners only. The platform owns the visuals and the save record.
UCLASS(Transient)
class AHWOutpostDesk : public AFGBuildableHubTerminal
{
 GENERATED_BODY()
public:
 virtual bool ShouldSave_Implementation() const override {return false;}
 virtual bool CanDismantle_Implementation() const override {return false;}
};
UCLASS(Transient)
class AHWRiftDesk : public AFGBuildableSpaceElevator
{
 GENERATED_BODY()
public:
 virtual bool ShouldSave_Implementation() const override {return false;}
 virtual bool CanDismantle_Implementation() const override {return false;}
 virtual bool AddAsRepresentation() override {return false;}
 virtual bool UpdateRepresentation() override {return false;}
 virtual void UpgradeTowTruck_Implementation() override;
};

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
 friend class AHWRiftDesk;
 friend class AHWOutpostPreview;
 friend bool HWSnapWorkshop(AActor*,const FHitResult&);
 UPROPERTY(Transient) TMap<TSubclassOf<UFGRecipe>,int32> LandingOrders;
 double NextOutpostMenu=0.;
 TSharedPtr<class STextBlock> UseHint;
 void MaintainOutpostMenu();
 bool PollPhaseControls(APlayerController* PC,int32& DisplayOrder,bool Walk);
 void PollSite(APlayerController* PC);
 void SyncOutpost(APlayerController* PC,bool Preview);
 bool OpenOutpost(APlayerController* PC,int Desk);
 bool RiftLaunch=false,SiteUseHeld=false;
 TWeakObjectPtr<AHWRiftDesk> NativeRift;
 TWeakObjectPtr<AHWOutpostDesk> NativeHub;
 UPROPERTY(Transient) TArray<TObjectPtr<UFGGamePhase>> RiftPhases;
 UPROPERTY(Transient) TArray<FKey> SiteUseKeys;
 double NativeCheck=0;
 void BuildSite(int32 Stage,FVector At);
 void SiteOrder(APlayerController* PC,bool Send,bool Auto=false);
 double SiteRefresh=0;
 bool BrowseSite=false;
 UPROPERTY(Transient) TSubclassOf<UFGSchematic> SideOrder;
 double MastGround=-70.;
 double AnchorGround[4]={},PreviousGround[4]={};
 bool SiteSequence=false,bRiftInstalled=false;
 int SiteQueued=-1;
 static double RiftSeconds(int Level){return Level>=6?36.:Level>=4?26.:18.;}
 int32 ShotIndex=0,ReelFrame=0;
 double ShotTime=0;
 TWeakObjectPtr<class ACameraActor> SiteLens;
 bool SiteHeld=false;
 int8 ActiveDesk=0;
 bool DeskOpen=false;
 float DeskProgress=0;
 FString DeskText;
 int32 SiteStage=-1;
 FString SiteText;
 int32 VisualOrder=0,PhaseKeyMask=0;
 friend class AHWOutpostFoundation;
 void PaintSite(const FFactoryCustomizationData& Swatch);
 TWeakObjectPtr<AHWOutpostFoundation> Landing;
 TWeakObjectPtr<AHWOutpostFoundation> Platform;
 TArray<TWeakObjectPtr<UStaticMeshComponent>> SiteParts;
 TArray<int32> SiteRows;
 TSharedPtr<struct FLanceRuntime> Lance;
 TWeakObjectPtr<UMaterialInstanceDynamic> SitePaint;
 UPROPERTY(Transient) TObjectPtr<UStaticMesh> LegacySphere;
 UPROPERTY(Transient) TObjectPtr<UClass> SphereKind;
 TSet<TWeakObjectPtr<AActor>> WildSpheres;
 TSet<TWeakObjectPtr<AActor>> ProximitySpeakers;
 void SilenceProximityVoices();
 bool SphereRefreshQueued=false;
 void RefreshSpheres();
 TWeakObjectPtr<class UPointLightComponent> SiteLight;
 TWeakObjectPtr<UStaticMeshComponent> SiteRay,SiteBurst;
 struct FSiteEmber { FVector Origin,Velocity; double Birth=-100.; float Width=1.f; };
 TArray<FSiteEmber> HotMetal;
 TWeakObjectPtr<class UInstancedStaticMeshComponent> SiteSpray[2];
 TWeakObjectPtr<class UPointLightComponent> WeldLight;
 double LastWeld=-100.;
 int32 WeldCursor=0;
 void UpdateWelds(double Now,const FVector* Points,int32 Count,double Size);
 void CommissionSphere(AActor* A);
 void PrepareSpheres();
 void MoveSite(double Now);
 double SitePulse=-100.,SiteDeploy=-100.,SiteLastUpdate=-100.;
 UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> WellFinish;
 UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> NeckFinish;
 UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> TowerFinish;
 int SiteFrom=0,SiteNext=0;
 double SiteFoldSeconds=3.6;
 void BeginSiteMotion(int NextTier);
 int SiteRift=0;
 bool SiteRested=false;
 void PollWorkshop(APlayerController* PC);
 bool WorkshopHeld=false,WorkshopOpen=false,BeltHeld=false;
 double ReadWorkshopAt=0;
 FString WorkshopDisplay;
 void Dispatch();
 void UnlockChime();
 int32 LastInduction=-1;
 bool LandingSpoken=false,KitSpoken=false;
 void Silence();
 int32 CheckRadio();
 TSharedPtr<struct FStreamableHandle> SiteStream;
 void AnimateSite();
 FTimerHandle MeterTimer,KeyTimer,RigTimer;
 TWeakObjectPtr<AHWLogbook> Book;
 FHWSample History[120],Rolling;
 int32 Cursor=0,Elapsed=0;
 bool bBoard=false,bBoardHeld=false,bInterrupted=false;
 TArray<FString> Inbox;
 UPROPERTY(Transient) TObjectPtr<class UAudioComponent> Radio;
 UPROPERTY(Transient) TObjectPtr<class UFGMessage> NativeRadioMessage;
 double NativeRadioDeadline=0;
 float NativeRadioDuration=0;
 bool bNativeRadioStarted=false;
 bool bNativeRadioUnavailable=false;
 double InterruptedAt=0;
 void Survey();
 int32 MapScanner(UObject* Owner,FName Field);
 void UpdateInstrument();
 void SelfCheck();
 void AdaptPhase(int32 Number,const TCHAR* Title,const FBill& Bill);
 bool bReady=false;
 bool bMeter=false;
 TSharedPtr<class SWidget> Overlay;
 TSharedPtr<class SOverlay> RouteRows;
 FString LastRowKey;
 TSharedPtr<class SHWConsole> Panel,Board,Receiver,SiteDesk;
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
