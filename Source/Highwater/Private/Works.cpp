#include "Works.h"
#include "WorksCatalog.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "WorksPreview.h"
#include "Hologram/FGGenericBuildableHologram.h"
#include "FGClearanceData.h"
#include "FGAttachmentPoint.h"
#include "FGAttachmentPointComponent.h"
#include "FGLadderComponent.h"
#include "FGFactoryConnectionComponent.h"
#include "FGPipeConnectionComponent.h"
#include "FGPipeConnectionFactory.h"
#include "FGPowerConnectionComponent.h"
#include "FGPowerInfoComponent.h"
#include "FGInventoryComponent.h"
#include "FGConveyorChainSubsystem.h"
#include "UObject/UnrealType.h"
#include "UObject/ConstructorHelpers.h"
#include "UObject/StrongObjectPtr.h"

DEFINE_LOG_CATEGORY(LogHighwater);
// Our descriptors are native classes, so a scan of Blueprint asset tags alone
// misses them. Supply the full list before either conveyor lookup is built.
class FHighwaterModule final : public FDefaultModuleImpl
{
 FDelegateHandle BeltHandle;
 static void GatherSolids(UWorld*,TSet<TSubclassOf<UFGItemDescriptor>>& Items)
 {
  UClass* const Solids[]={
   #include "WorksSolids.inl"
  };
  for(UClass* Kind:Solids)Items.Add(Kind);
 }
public:
 void StartupModule() override
 {
  BeltHandle=AFGConveyorChainSubsystem::GetAdditionalItemDescriptors.AddStatic(&FHighwaterModule::GatherSolids);
 }
 void ShutdownModule() override
 {
  AFGConveyorChainSubsystem::GetAdditionalItemDescriptors.Remove(BeltHandle);
 }
};
IMPLEMENT_MODULE(FHighwaterModule, Highwater)

namespace HWPlant
{
 template<typename T> T* Art(const TCHAR* Kind,const TCHAR* Key)
 {
  FString File=FString(Kind)+Key;
  // Native class defaults may be outside the GC traversal. Keep runtime-loaded icons
  // and belt meshes alive for as long as the corresponding descriptor exists.
  static TMap<FString,TStrongObjectPtr<T>> Library;
  if(auto* Found=Library.Find(File))return Found->Get();
  auto* Object=LoadObject<T>(nullptr,*(TEXT("/Highwater/Works/")+File+TEXT(".")+File));
  if(Object)Library.Emplace(File,TStrongObjectPtr<T>(Object));
  else {UE_LOG(LogHighwater,Error,TEXT("Missing artwork %s"),*File);}
  return Object;
 }
 void Envelopes(TArray<FFGClearanceData>& Out,const TCHAR* Key,int32 L,int32 W,int32 H)
 {
  auto Add=[&Out](double X,double Y,double Z,double U,double V,double T){
   FFGClearanceData Bounds;
   Bounds.ClearanceBox=FBox(FVector(X,Y,Z),FVector(U,V,T));
   Out.Add(Bounds);
  };
  #include "WorksVolumes.inl"
  Add(-L*.5+4,-W*.5+4,1,L*.5-4,W*.5-4,H);
 }
 void Ladder(AActor* Owner,USceneComponent* Frame,int32 Index,double X,double Y,double Start,double Top)
 {
  auto* Rungs=Owner->CreateDefaultSubobject<UFGLadderComponent>(FName(*FString::Printf(TEXT("HWLadder%d"),Index)));
  Rungs->SetupAttachment(Frame);
  Rungs->SetRelativeLocationAndRotation(FVector(X,Y-42.,(Start+Top+10.)*.5),FRotator(0.,90.,0.));
  Rungs->SetBoxExtent(FVector(43,39,(Top-Start+10.)*.5),false);
  Rungs->SetCanEverAffectNavigation(false);
  Rungs->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
  Rungs->SetCollisionResponseToAllChannels(ECR_Ignore);
  Rungs->SetCollisionResponseToChannel(ECC_Pawn,ECR_Overlap);
  Rungs->SetGenerateOverlapEvents(true);
  Rungs->mClimbableLookAngle=55.f;
  Rungs->mEndClimbingLookAngle=78.f;
 }
 void Dock(AActor* Owner,USceneComponent* Frame,FVector Position)
 {
  auto* Port=Owner->CreateDefaultSubobject<UFGAttachmentPointComponent>(TEXT("Walkway"));
  Port->SetupAttachment(Frame);
  Port->SetRelativeLocationAndRotation(Position,FRotator(0.,-90.,0.));
  static ConstructorHelpers::FClassFinder<UFGAttachmentPointType> Walkway(TEXT("/Game/FactoryGame/Buildable/-Shared/AttachmentPointTypes/APT_Walkway"));
  // These two editor defaults are private in the 1.1 SDK.
  auto* Type=FindFProperty<FClassProperty>(Port->GetClass(),TEXT("mType"));
  auto* Usage=FindFProperty<FEnumProperty>(Port->GetClass(),TEXT("mUsage"));
  if(Walkway.Succeeded()&&Type&&Usage){
   Type->SetObjectPropertyValue_InContainer(Port,Walkway.Class.Get());
   *Usage->ContainerPtrToValuePtr<EAttachmentPointUsage>(Port)=EAttachmentPointUsage::EAPU_BuildableOnly;
  }else{UE_LOG(LogHighwater,Error,TEXT("Missing walkway connector type"));}
 }
 // Blueprint attachments are collected from decoration templates. Native
 // machines own the socket directly. Register its local pose on each instance,
 // including those reconstructed during a save load.
 void RegisterDeck(AFGBuildable* Owner,TArray<FFGAttachmentPoint>& Points)
 {
  auto* Port=Owner->FindComponentByClass<UFGAttachmentPointComponent>();
  if(!Port)return;
  FFGAttachmentPoint Point=Port->CreateAttachmentPoint(Owner);
  Point.RelativeTransform=Port->GetRelativeTransform();
  Point.Owner=Owner;
  for(auto& P:Points)if(P.Type==Point.Type&&P.RelativeTransform.Equals(Point.RelativeTransform))return;
  Points.Add(Point);
 }
 void Access(AActor* Owner,USceneComponent* Frame,const TCHAR* Key)
 {
  #include "WorksAccess.inl"
 }
 UStaticMeshComponent* Body(AActor* Owner,const TCHAR* Key)
 {
  auto* Model=Owner->CreateDefaultSubobject<UStaticMeshComponent>(TEXT("HighwaterBody"));
  if(Owner->GetRootComponent()) Model->SetupAttachment(Owner->GetRootComponent());
  else Owner->SetRootComponent(Model);
  Model->SetMobility(EComponentMobility::Static);
  Model->SetCollisionProfileName(TEXT("BlockAll"));
  ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(*FString::Printf(TEXT("/Highwater/Works/SM_%s.SM_%s"),Key,Key));
  Model->SetStaticMesh(Shape.Object);
  if(Owner->IsA<AFGBuildable>()){UHWDrive::Fit(Owner,Model,Key);Access(Owner,Model,Key);}
  return Model;
 }
 UFGPowerConnectionComponent* Terminal(AFGBuildable* Owner,USceneComponent* Frame,int32 W,int32 H,bool Generator)
 {
  auto* Socket=Owner->CreateDefaultSubobject<UFGPowerConnectionComponent>(TEXT("PowerConnection"));
  Socket->SetupAttachment(Frame);
  Socket->SetRelativeLocation(FVector(0,W*.5-70,FMath::Min(H-64,355)+35));
  if(auto* Max=FindFProperty<FIntProperty>(Socket->GetClass(),TEXT("mMaxNumConnectionLinks"))) Max->SetPropertyValue_InContainer(Socket,1);
  auto* Use=FindFProperty<FBoolProperty>(AFGBuildable::StaticClass(),TEXT("mIsUseable"));
  auto* Widget=FindFProperty<FSoftClassProperty>(AFGBuildable::StaticClass(),TEXT("mInteractWidgetSoftClass"));
  if(Use&&Widget)
  {
   Use->SetPropertyValue_InContainer(Owner,true);
   *Widget->ContainerPtrToValuePtr<FSoftObjectPtr>(Owner)=FSoftObjectPath(Generator?
    TEXT("/Game/FactoryGame/Buildable/-Shared/Widgets/Widget_Generator.Widget_Generator_C"):
    TEXT("/Game/FactoryGame/Buildable/-Shared/Widgets/Widget_Manufacturing.Widget_Manufacturing_C"));
  }
  return Socket;
 }
}
UHWStockGroup::UHWStockGroup(){mDisplayName=FText::FromString(TEXT("Overtime"));mMenuPriority=12;}
UHWBuildGroup::UHWBuildGroup(){mDisplayName=FText::FromString(TEXT("Overtime"));mMenuPriority=12;}
void UHWBuildGroup::Icon(UTexture2D* Texture){mCategoryIcon.SetResourceObject(Texture);mCategoryIcon.ImageSize=FVector2D(128,128);}
UHWPlantGroup::UHWPlantGroup(){mDisplayName=FText::FromString(TEXT("Industrial machinery"));mMenuPriority=1;}
void UHWStock::Setup(UClass* Peer,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Fluid)
{
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 mForm=Fluid==2?EResourceForm::RF_GAS:Fluid?EResourceForm::RF_LIQUID:EResourceForm::RF_SOLID;
 mStackSize=Fluid?EStackSize::SS_FLUID:EStackSize::SS_BIG;
 UpdateCachedStackSize();
 mCategory=UFGItemDescriptor::GetCategory(Peer);mCanBeDiscarded=true;
 mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Key);
 mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),Key);
 mFluidColor=mGasColor=FString(Key).Contains(TEXT("SmelterGas"))?FColor(192,199,78):Fluid==2?FColor(198,177,141):FString(Key).Contains(TEXT("Coolant"))?FColor(38,215,184):FString(Key).Contains(TEXT("iron"))?FColor(246,80,15):FColor(218,175,65);
}
void UHWCassiterite::Setup(UClass* Peer,const TCHAR* Details)
{
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(TEXT("Cassiterite"));
 mDescription=FText::FromString(Details);
 mForm=EResourceForm::RF_SOLID;mStackSize=EStackSize::SS_BIG;mCanBeDiscarded=true;mCategory=UFGItemDescriptor::GetCategory(Peer);
 UpdateCachedStackSize();
 mCompassTexture=mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),TEXT("P_Cassiterite"));
 mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),TEXT("P_Cassiterite"));
 mDepositMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),TEXT("Outcrop"));
 mCollectSpeedMultiplier=1;mPingColor=FLinearColor(.15f,.91f,.74f);
}
void UHWSeam::Setup(UClass* ParentOre,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details)
{
 // Keep the map's authored geology, collection effects and resource-specific hazards.
 // No asset is reimported or distributed from the game.
 auto* Host=ParentOre->GetDefaultObject<UFGResourceDescriptor>();
 for(TFieldIterator<FProperty> P(UFGResourceDescriptor::StaticClass());P;++P)
 {
  if(P->GetOwnerStruct()==UFGResourceDescriptor::StaticClass()||P->GetFName()==TEXT("mRadioactiveDecay")||P->GetFName()==TEXT("mEnergyValue"))
   P->CopyCompleteValue_InContainer(this,Host);
 }
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 mForm=EResourceForm::RF_SOLID;mStackSize=EStackSize::SS_BIG;mCanBeDiscarded=true;mCategory=UFGItemDescriptor::GetCategory(ParentOre);
 UpdateCachedStackSize();
 mCompassTexture=mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Key);
 mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),Key);
}
void UHWBuilding::Setup(UClass* Building,const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 SortIndex)
{
 mBuildableClass=Building;mUseDisplayNameAndDescription=true;
 HWPlant::Art<UStaticMesh>(TEXT("SM_"),Key);
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Key);
 // Use the same construction groups as the base machinery.
 const TCHAR* Peer=(SortIndex==17||SortIndex==18)?TEXT("/Game/FactoryGame/Buildable/Factory/GeneratorCoal/Desc_GeneratorCoal.Desc_GeneratorCoal_C"):
  SortIndex==0||SortIndex==1||SortIndex==5||SortIndex==6||SortIndex==9?TEXT("/Game/FactoryGame/Buildable/Factory/SmelterMk1/Desc_SmelterMk1.Desc_SmelterMk1_C"):
  TEXT("/Game/FactoryGame/Buildable/Factory/ConstructorMk1/Desc_ConstructorMk1.Desc_ConstructorMk1_C");
 auto* Template=LoadClass<UFGItemDescriptor>(nullptr,Peer);
 if(Template)mCategory=UFGItemDescriptor::GetCategory(Template);
 mSubCategories.Reset();
 if(Template)UFGItemDescriptor::GetSubCategories(Template,mSubCategories);
 if(!mCategory||mSubCategories.IsEmpty()){
  mCategory=UHWBuildGroup::StaticClass();mSubCategories={UHWPlantGroup::StaticClass()};
  UE_LOG(LogHighwater,Warning,TEXT("Fallback category %s"),Title);
 }
 mMenuPriority=SortIndex+20;
}
void UHWPlan::Setup(const TCHAR* Title,const FBill& Needs,const FBill& Goods,float Seconds,UClass* Producer,UClass* Manual,UClass* Secondary)
{
 mDisplayNameOverride=true;mDisplayName=FText::FromString(Title);
 mIngredients=Needs;mProduct=Goods;mManufactoringDuration=Seconds;mManualManufacturingMultiplier=.5f;
 mProducedIn.Reset();mProducedIn.Emplace(Producer);if(Manual)mProducedIn.Emplace(Manual);if(Secondary)mProducedIn.Emplace(Secondary);
}
void AHWWorksPreview::BeginPlay()
{
 Super::BeginPlay();
 if(!mBuildClass||!GetRootComponent())return;
 TArray<UObject*> Templates;
 mBuildClass->GetDefaultObject()->GetDefaultSubobjects(Templates);
 for(UObject* Object:Templates)
 {
  auto* Port=Cast<USceneComponent>(Object);
  if(!Port||(!Port->IsA<UFGFactoryConnectionComponent>()&&!Port->IsA<UFGPipeConnectionComponent>()))continue;
  // The machine body is identity relative to the building origin. Copy its
  // connector transform through the same path used for a Blueprint port.
  auto* Copy=FindObjectFast<USceneComponent>(this,Port->GetFName());
  if(!Copy)Copy=SetupComponent(GetRootComponent(),Port,Port->GetFName(),NAME_None);
  if(!Copy)continue;
  if(!Copy->IsRegistered())Copy->RegisterComponent();
  if(auto* Belt=Cast<UFGFactoryConnectionComponent>(Copy))mCachedFactoryConnectionComponents.AddUnique(Belt);
  if(auto* Pipe=Cast<UFGPipeConnectionComponent>(Copy))mCachedPipeConnectionComponents.AddUnique(Pipe);
 }
}
void AHWMachine::InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW,int32 In,int32 Out,int32 PipeIn,int32 PipeOut)
{
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
 // Use the factory preview to show the game's directional frames and arrows
 // on the same connectors used by belts, pipes and alignment guidelines.
 mHologramClass=AHWWorksPreview::StaticClass();
 HWPlant::Envelopes(mClearanceData,Key,Length,Width,Height);mAllowColoring=mShouldApplyCustomizationData=false;
 mPowerConsumptionExponent=1.321928f;mCanChangePotential=true;mManufacturingSpeed=1;
 if(auto* Power=FindFProperty<FFloatProperty>(AFGBuildableFactory::StaticClass(),TEXT("mPowerConsumption")))Power->SetPropertyValue_InContainer(this,float(MW));
 auto* Frame=HWPlant::Body(this,Key);
 if(!mPowerInfo)mPowerInfo=CreateDefaultSubobject<UFGPowerInfoComponent>(TEXT("WorksPower"));
 WorksPlug=HWPlant::Terminal(this,Frame,Width,Height,false);
 for(int32 End=0;End<=1;++End)
 {
  const int32 Belts=End?Out:In,Total=Belts+(End?PipeOut:PipeIn);
  const double Pitch=FMath::Min(275.,(Width-230.)/FMath::Max(1,Total-1));
  for(int32 Idx=0;Idx<Total;++Idx)
  {
   const bool Pipe=Idx>=Belts;
   const FName Label(*FString::Printf(TEXT("%s%s%d"),Pipe?TEXT("Pipe"):TEXT("FactoryConnection"),End?TEXT("Output"):TEXT("Input"),Idx+1));
   USceneComponent* Port;
   if(Pipe)
   {
    auto* Hose=CreateDefaultSubobject<UFGPipeConnectionFactory>(Label);
    Hose->SetPipeConnectionType(End?EPipeConnectionType::PCT_PRODUCER:EPipeConnectionType::PCT_CONSUMER);
    Hose->SetConnectorClearance(54);Port=Hose;
   }
   else
   {
    auto* Belt=CreateDefaultSubobject<UFGFactoryConnectionComponent>(Label);
    Belt->SetDirection(End?EFactoryConnectionDirection::FCD_OUTPUT:EFactoryConnectionDirection::FCD_INPUT);
    Belt->SetConnectorClearance(75);Port=Belt;
   }
   // The belt frame projects 20.6 cm past its pin. Seat the front of the
   // overlay 9.4 cm behind the folded lip. Pipe frames end at the pin.
   // Add the inset back to the lead-in so bends start 40 cm outside.
   const double Face=(End?1.:-1.)*(Length*.5-(Pipe?14.:35.));
   Port->SetupAttachment(Frame);Port->SetRelativeLocation(FVector(Face,(Idx-(Total-1)*.5)*Pitch,Pipe?180:100));
   Port->SetRelativeRotation(FRotator(0,End?0:180,0));
  }
 }
}
void AHWGenerator::InitWorks(const TCHAR* Key,const TCHAR* Title,const TCHAR* Details,int32 Length,int32 Width,int32 Height,int32 MW)
{
 mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);mHologramClass=AFGGenericBuildableHologram::StaticClass();
 HWPlant::Envelopes(mClearanceData,Key,Length,Width,Height);mAllowColoring=mShouldApplyCustomizationData=false;
 mPowerProduction=float(MW);mCanChangePotential=false;
 if(!mPowerInfo)mPowerInfo=CreateDefaultSubobject<UFGPowerInfoComponent>(TEXT("WorksPower"));
 WorksPlug=HWPlant::Terminal(this,HWPlant::Body(this,Key),Width,Height,true);
}
void AHWMachine::PostInitializeComponents()
{
 Super::PostInitializeComponents();
 HWPlant::RegisterDeck(this,mAttachmentPoints);
 if(mAttachmentPoints.Num())mShouldShowAttachmentPointVisuals=true;
 if(WorksPlug&&mPowerInfo&&!WorksPlug->GetPowerInfo())WorksPlug->SetPowerInfo(mPowerInfo);
}
void AHWGenerator::PostInitializeComponents()
{
 Super::PostInitializeComponents();
 HWPlant::RegisterDeck(this,mAttachmentPoints);
 if(mAttachmentPoints.Num())mShouldShowAttachmentPointVisuals=true;
 if(WorksPlug&&mPowerInfo&&!WorksPlug->GetPowerInfo())WorksPlug->SetPowerInfo(mPowerInfo);
}
void AHWGenerator::Factory_StartPowerProduction_Implementation()
{
 if(mPowerInfo){mPowerInfo->SetFullBlast(true);mPowerInfo->SetDynamicProductionCapacity(mPowerProduction);}
}
void AHWGenerator::Factory_StopPowerProduction_Implementation()
{
 if(mPowerInfo)mPowerInfo->SetDynamicProductionCapacity(0);
}
void AHWGenerator::Factory_TickPowerProduction_Implementation(float dt)
{
 if(mPowerInfo)mPowerInfo->SetDynamicProductionCapacity(mPowerProduction);
}

void UHWStock::Fabricate(UClass* Original,const TCHAR* Name,const TCHAR* Details,const TCHAR* Art)
{
 auto* Host=Original->GetDefaultObject<UFGItemDescriptor>();
 // Preserve the physical stack, radiation and presentation defaults for compatible parts.
 for(TFieldIterator<FProperty> P(UFGItemDescriptor::StaticClass());P;++P)
  if(P->GetOwnerStruct()==UFGItemDescriptor::StaticClass()&&!P->HasAnyPropertyFlags(CPF_Transient|CPF_InstancedReference|CPF_ContainsInstancedReference))
   P->CopyCompleteValue_InContainer(this,Host);
 mUseDisplayNameAndDescription=true;
 mDisplayName=FText::FromString(Name);
 mDescription=FText::FromString(Details);
 mCategory=UFGItemDescriptor::GetCategory(Original);
 if(*Art){
  mSmallIcon=mPersistentBigIcon=HWPlant::Art<UTexture2D>(TEXT("I_"),Art);
  mConveyorMesh=HWPlant::Art<UStaticMesh>(TEXT("SM_"),Art);
 }
 UpdateCachedStackSize();
}

