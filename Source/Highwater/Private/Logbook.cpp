#include "Works.h"
#include "MineHead.h"
#include "WorksCatalog.h"
#include "FGGamePhase.h"
#include "FGGamePhaseManager.h"
#include "FGInventoryComponent.h"
#include "FGSchematicManager.h"
#include "FGCharacterPlayer.h"
#include "GameFramework/PlayerController.h"
#include "Engine/World.h"
#include "EngineUtils.h"

#include "FGFactoryConnectionComponent.h"
#include "FGPipeConnectionComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "PortLights.inl"
#include "Materials/Material.h"
#include "FGFactoryColoringTypes.h"
#include "FGFactorySettings.h"

// Slot zero is editable too. Preserve the authored enamel only for its
// original factory colour pair, and honour edits to either channel.
void HWPaintEnamel(UMaterialInstanceDynamic* Paint,const FFactoryCustomizationData& S)
{
 if(!Paint)return;
 bool Original=S.Data.Num()<6;
 if(!Original&&S.ColorSlot==0){
  if(auto* Defaults=UFGFactorySettings::Get()){
   const auto& A=Defaults->mDefaultFactoryColor_Primary;
   const auto& B=Defaults->mDefaultFactoryColor_Secondary;
   const FLinearColor First(S.Data[0],S.Data[1],S.Data[2],A.A);
   const FLinearColor Second(S.Data[3],S.Data[4],S.Data[5],B.A);
   Original=First.Equals(A,.002f)&&Second.Equals(B,.002f);
  }
 }
 for(int32 I=0;I<6;++I)
  Paint->SetScalarParameterValue(FName(*FString::Printf(TEXT("Swatch%d"),I)),Original?-1.f:S.Data[I]);
}
static void ApplyPaint(AFGBuildable* Building,const FFactoryCustomizationData& Swatch)
{
 if(!Building->HasActorBegunPlay() && !Building->IsActorBeginningPlay())return;
 if(Building->GetNetMode()==NM_DedicatedServer||Swatch.Data.Num()<6)return;
 TInlineComponentArray<UStaticMeshComponent*> Pieces(Building);
 TSet<UMaterialInstanceDynamic*> Seen;
 for(auto* Piece:Pieces){
  if(!Piece->GetStaticMesh())continue;
  auto* Mat=Cast<UMaterialInstanceDynamic>(Piece->GetMaterial(0));
  if(!Mat||Seen.Contains(Mat)||!Mat->GetMaterial()||(Mat->GetMaterial()->GetName()!=TEXT("M_Field6")&&Mat->GetMaterial()->GetName()!=TEXT("M_BenchPaint")))continue;
  Seen.Add(Mat);
  const bool Bench=Mat->GetMaterial()->GetName()==TEXT("M_BenchPaint");
  if(Bench&&!Building->IsA<AHWFieldStand>()){HWPaintEnamel(Mat,Swatch);continue;}
  // Use the actual factory pair even on untouched workshop stands. The
  // furnace paints its cheeks and drive primary, its retaining rings secondary.
  const bool Reverse=Bench&&Building->IsA<AHWPlantFieldFurnace>();
  for(int32 I=0;I<6;++I)
   Mat->SetScalarParameterValue(FName(*FString::Printf(TEXT("Swatch%d"),I)),Swatch.Data[Reverse?(I+3)%6:I]);
 }
 UE_LOG(LogHighwater,Log,TEXT("Swatch %s slot=%d materials=%d RGB=%.3f %.3f %.3f"),*Building->GetName(),Swatch.ColorSlot,Seen.Num(),Swatch.Data[0],Swatch.Data[1],Swatch.Data[2]);
}
void AHWMachine::ApplyCustomizationData_Native(const FFactoryCustomizationData& Data)
{
 Super::ApplyCustomizationData_Native(Data);
 ApplyPaint(this,Data);
}
void AHWGenerator::ApplyCustomizationData_Native(const FFactoryCustomizationData& Data)
{
 Super::ApplyCustomizationData_Native(Data);
 ApplyPaint(this,Data);
}
static void InstallPaint(AFGBuildable* Building)
{
 if(Building->GetNetMode()==NM_DedicatedServer)return;
 auto* Paint=LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_Field6.M_Field6"));
 if(!Paint)return;
 // The drive and interchangeable tools share the workshop palette. The older
 // field finish fixes the white enamel and tints the frame instead.
 auto* Enamel=(Building->IsA<AHWFieldStand>()||Building->IsA<AHWFieldDrill>())
  ?LoadObject<UMaterialInterface>(nullptr,TEXT("/Highwater/Works/M_BenchPaint.M_BenchPaint")):nullptr;
 TInlineComponentArray<UStaticMeshComponent*> Pieces(Building);
 TMap<UMaterialInterface*,UMaterialInstanceDynamic*> Finishes;
 for(auto* Piece:Pieces){
  if(!Piece->GetStaticMesh())continue;
  auto* Source=Piece->GetMaterial(0);
  if(!Source||!Source->GetMaterial())continue;
  if(Enamel&&Source->GetMaterial()==Paint->GetMaterial()&&Piece->GetStaticMesh()->GetName().StartsWith(TEXT("SM_Field")))
   Source=Enamel;
  if(Source->GetMaterial()->GetName()==TEXT("M_BenchPaint")){
   auto*& Body=Finishes.FindOrAdd(Source);
   if(!Body)Body=UMaterialInstanceDynamic::Create(Source,Building);
   Piece->SetMaterial(0,Body);
   continue;
  }
  float CoatingMode=0.f;
  Source->GetScalarParameterValue(FMaterialParameterInfo(TEXT("Industrial")),CoatingMode);
  if(CoatingMode>2.5f){
   auto*& Early=Finishes.FindOrAdd(Source);
   if(!Early)Early=UMaterialInstanceDynamic::Create(Source,Building);
   Piece->SetMaterial(0,Early);
   continue;
  }
  if(Source->GetMaterial()==Paint->GetMaterial()){
   auto*& Field=Finishes.FindOrAdd(Source);
   if(!Field)Field=UMaterialInstanceDynamic::Create(Paint,Building);
   Piece->SetMaterial(0,Field);
   continue;
  }
  if(Source->GetMaterial()->GetName()==TEXT("M_DPStock")){
   auto*& Body=Finishes.FindOrAdd(Source);
   if(!Body){
    auto* Base=LoadObject<UTexture2D>(nullptr,TEXT("/Highwater/Works/T_DPfinish.T_DPfinish"));
    auto* Surface=LoadObject<UTexture2D>(nullptr,TEXT("/Highwater/Works/T_DPsurface.T_DPsurface"));
    if(!Base||!Surface)continue;
    Body=UMaterialInstanceDynamic::Create(Paint,Building);
    Body->SetScalarParameterValue(TEXT("Industrial"),2.f);
    Body->SetTextureParameterValue(TEXT("Finish"),Base);
    Body->SetTextureParameterValue(TEXT("Surface"),Surface);
   }
   Piece->SetMaterial(0,Body);
   continue;
  }
  if(Source->GetMaterial()->GetName()!=TEXT("M_Highwater"))continue;
  auto*& Finish=Finishes.FindOrAdd(Source);
  if(!Finish){
   UTexture *Base=nullptr,*Normal=nullptr,*Surface=nullptr;
   if(!Source->GetTextureParameterValue(FMaterialParameterInfo(TEXT("Finish")),Base)||
      !Source->GetTextureParameterValue(FMaterialParameterInfo(TEXT("Normal")),Normal)||
      !Source->GetTextureParameterValue(FMaterialParameterInfo(TEXT("Surface")),Surface))continue;
   Finish=UMaterialInstanceDynamic::Create(Paint,Building);
   Finish->SetScalarParameterValue(TEXT("Industrial"),1.f);
   Finish->SetTextureParameterValue(TEXT("Finish"),Base);
   Finish->SetTextureParameterValue(TEXT("Normal"),Normal);
   Finish->SetTextureParameterValue(TEXT("Surface"),Surface);
  }
  Piece->SetMaterial(0,Finish);
 }
 ApplyPaint(Building,Building->GetCustomizationData_Native());
}
void AHWGenerator::BeginPlay()
{
 Super::BeginPlay();
 InstallPaint(this);
}
void AHWMachine::BeginPlay()
{
 Super::BeginPlay();
 InstallPaint(this);
 if(!IsA<AHWFieldDrill>())InstallSignals();
 if(HasAuthority()&&mOutputInventory)mOutputInventory->OnItemAddedDelegate.AddUniqueDynamic(this,&AHWMachine::Received);
}
void AHWMachine::Received(TSubclassOf<UFGItemDescriptor> Product,int32 Count,UFGInventoryComponent* Source)
{
 if(Source||Count<=0||!mCurrentRecipe)return;
 int32 Slot=INDEX_NONE;
 if(Product==UHWPartCrush::StaticClass())Slot=0;
 else if(Product==UHWPartKilngas::StaticClass())Slot=1;
 else if(Product==UHWPartWornDie::StaticClass())Slot=2;
 else if(Product==UHWPartEmptyTray::StaticClass())Slot=3;
 else if(Product==UHWPartFilterFrame::StaticClass())Slot=4;
 else if(Product==UHWPartSpentCell::StaticClass())Slot=5;
 if(Slot!=INDEX_NONE)FPlatformAtomics::InterlockedAdd(&Counts[Slot],Count);
}
void UHighwaterWorld::Sample()
{
 AHWFieldStand::Reconcile(GetWorld());
 UWorld* W=GetWorld();
 if(!Book.IsValid())
 {
  for(TActorIterator<AHWLogbook> It(W);It;++It){Book=*It;break;}
  if(!Book.IsValid())Book=W->SpawnActor<AHWLogbook>();
  if(!Book.IsValid())return;
  RefreshStudies();
  if(auto* Ph=AFGGamePhaseManager::Get(W)){
   Ph->mOnCurrentGamePhaseUpdated.AddUniqueDynamic(this,&UHighwaterWorld::Advanced);
   Ph->mOnGameCompleted.AddUniqueDynamic(this,&UHighwaterWorld::Completed);
  }
 }
 FHWSample Now;
 for(TActorIterator<AHWMachine> It(W);It;++It)
 {
  for(int32 J=0;J<6;++J)Now.Output[J]+=It->ReadCount(J);
 }
 for(int32 J=0;J<6;++J)Rolling.Output[J]+=Now.Output[J]-History[Cursor].Output[J];
 History[Cursor]=Now;
 Cursor=(Cursor+1)%UE_ARRAY_COUNT(History);
 Elapsed=FMath::Min(120,Elapsed+1);
}
FString UHighwaterWorld::Orders() const
{
 auto* Ph=AFGGamePhaseManager::Get(GetWorld());

 FString Result;
 auto* Order=Ph?Ph->GetTargetGamePhase():nullptr;
 if(Ph&&Ph->GetGameIsCompleted())Result=TEXT("Project Assembly complete");
 else if(Order&&Original.Contains(Order))
 {
  Result=Order->mDisplayName.ToString()+TEXT("    /    Elevator");
  TArray<FRemainingPhaseCost> Due;Ph->GetRemainingPhaseCosts(Due);
  for(auto& D:Due)if(D.ItemClass)Result+=FString::Printf(TEXT("\n%s    %d / %d"),*UFGItemDescriptor::GetItemName(D.ItemClass).ToString(),D.TotalCost-D.RemainingCost,D.TotalCost);
 }
 else Result=TEXT("Rift    /    awaiting contract");
 if(GetWorld()->GetNetMode()==NM_Client)return Result;
 const float Window=FMath::Max(1,Elapsed);
 Result+=FString::Printf(TEXT("\n\nMATERIAL FLOW     /     last %d s"),Elapsed);
 Result+=FString::Printf(TEXT("\nCrusher feedstock    %.1f / min\nKiln exhaust    %.1f m3 / min"),Rolling.Output[0]*60.f/Window,Rolling.Output[1]*.06f/Window);
 static const TCHAR* Names[]={TEXT("Worn dies"),TEXT("Quench racks"),TEXT("Filter baskets"),TEXT("Discharged cells")};
 bool HasLoop=false;
 for(int J=0;J<4;++J){
  if(!Rolling.Output[J+2])continue;
  if(!HasLoop)Result+=TEXT("\n\nRETURN BELTS     /     released per min");
  HasLoop=true;
  Result+=FString::Printf(TEXT("\n%s    %.1f"),Names[J],Rolling.Output[J+2]*60.f/Window);
 }
 if(!HasLoop)Result+=TEXT("\n\nNo return loads in this sample.");
 Result+=TEXT("\n\nF7    Machine Diagnostics");
 return Result;
}
