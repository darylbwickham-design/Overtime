#include "Works.h"
#include "WorksCatalog.h"
#include "FGGamePhase.h"
#include "FGGamePhaseManager.h"
#include "FGInventoryComponent.h"
#include "FGSchematicManager.h"
#include "FGCharacterPlayer.h"
#include "GameFramework/PlayerController.h"
#include "Engine/World.h"
#include "EngineUtils.h"

void AHWMachine::BeginPlay()
{
 Super::BeginPlay();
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
 else Result=TEXT("Space Elevator    /    awaiting contract");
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
