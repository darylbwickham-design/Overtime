#include "Buildables/FGBuildableGeneratorFuel.h"
#include "Buildables/FGBuildableTradingPost.h"
#include "FGBuildableSubsystem.h"
#include "FGPowerConnectionComponent.h"
#include "FGPowerInfoComponent.h"

// Share the same non-dismantlable HUB actor with the milestone UI. Its
// lifetime is one world, so the parent redirect must be renewed after load.
static AHWOutpostDesk* HWGetOutpostHub(AHWLogbook* Book,TWeakObjectPtr<AHWOutpostDesk>& Desk)
{
 if(!Desk.IsValid()){
  FActorSpawnParameters Opt;
  Opt.ObjectFlags|=RF_Transient;
  Opt.SpawnCollisionHandlingOverride=ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
  Desk=Book->GetWorld()->SpawnActor<AHWOutpostDesk>(Book->SitePoint(FVector(2181,-356,208)),Book->SiteRotation(),Opt);
  if(Desk.IsValid())Desk->SetActorEnableCollision(false);
 }
 return Desk.Get();
}

static void HWOutpostPower(AHWLogbook* Book,TWeakObjectPtr<AHWOutpostDesk>& Desk,int Count)
{
 if(!Book->HasAuthority())return;
 auto& Saved=Book->OutpostBurners;
 // Never remove a working burner when reloading a save made with a skipped
 // tutorial. The saved factory continues to own the grid link and fuel stack.
 if(Saved.Num()<Count)Saved.SetNum(Count);
 if(Saved.IsEmpty())return;
 auto* World=Book->GetWorld();
 auto* Hub=HWGetOutpostHub(Book,Desk);
 if(!Hub)return;
 for(int32 I=0;I<Saved.Num()&&I<2;++I){
  auto* Burner=Saved[I].Get();
  if(IsValid(Burner)&&Burner->GetParentBuildableActor()==Hub)continue;
  const int Side=I==0?-1:1;
  // The platform origin is 55 cm above Site. The pad adds another 10 cm.
  const FVector At=Book->SitePoint(FVector(3100,580*Side,65));
  if(!IsValid(Burner)){
   auto* Factory=AFGBuildableSubsystem::Get(World);
   if(!Factory)continue;
   auto* Type=LoadClass<AFGBuildableGeneratorFuel>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/GeneratorBiomass/Build_GeneratorIntegratedBiomass.Build_GeneratorIntegratedBiomass_C"));
   auto* Plan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_GeneratorIntegratedBiomass.Recipe_GeneratorIntegratedBiomass_C"));
   if(!Type||!Plan){
    UE_LOG(LogHighwater,Error,TEXT("Outpost integrated generator unavailable"));
    return;
   }
   // Recover an existing unit at this exact socket if the save lacked the
   // reference. Never capture ordinary constructors or free-standing burners.
   Burner=nullptr;
   for(TActorIterator<AFGBuildableGeneratorFuel> It(World,Type);It;++It){
    if(It->GetClass()==Type&&It->GetActorLocation().Equals(At,1.)&&It->GetBuiltWithRecipe()==Plan){
     Burner=*It;break;
    }
   }
   if(!Burner){
    // Both roller intakes face the rear service aisle, clear of the cabin.
    const FTransform Pose(Book->SiteRotation(90.),At);
    Burner=Cast<AFGBuildableGeneratorFuel>(Factory->BeginSpawnBuildable(Type,Pose));
    if(!Burner)continue;
    Burner->SetBuiltWithRecipe(Plan);
    Burner->FinishSpawning(Pose);
   }
   if(!IsValid(Burner))continue;
   Saved[I]=Burner;
  }
  if(!Burner->HasActorBegunPlay())continue;
  Burner->SetParentBuildableActor(Hub);
  Burner->SetBuildableHiddenInGame(false);
  if(Burner->GetClass()->ImplementsInterface(UFGTradingPostIntegratedBuildable::StaticClass()))
   IFGTradingPostIntegratedBuildable::Execute_UpdateBuildableVisibility(Burner,true,true);
  auto* Plug=Burner->FindComponentByClass<UFGPowerConnectionComponent>();
  auto* Info=Burner->GetPowerInfo();
  if(Plug&&Info&&!Plug->GetPowerInfo())Plug->SetPowerInfo(Info);
  const int Links=Plug?Plug->GetMaxNumConnections():0;
  const bool Ready=Burner->GetFuelInventory()&&Info&&Links>0&&Plug->GetPowerInfo()==Info;
  UE_LOG(LogHighwater,Display,TEXT("Outpost burner %d %s %.1f MW fuel=%d sockets=%d ready=%d"),
   I+1,*Burner->GetName(),Burner->GetDefaultPowerProductionCapacity(),Burner->GetFuelInventory()!=nullptr,Links,int(Ready));
 }
}
