'use strict';
// Test-only translation unit extension, appended in the isolated build directory.
// Never copied to the distribution. The next normal build replaces it.
const {buildings,schematics,recipes,items,redirects,retire}=require('./catalog.cjs'),fs=require('node:fs'),path=require('node:path');
const order=[];
function visitGate(n){
 if(order.includes(n))return;
 const s=schematics[n];
 s.parent.forEach(p=>visitGate(schematics.findIndex(x=>x.id===p)));
 order.push(n)
}
for(const row of require('../Design/cross-check.json').tiers){
 const audit=require('../Design/cross-check.json');
 for(const [n,s] of schematics.entries())if((s.t?s.tier:audit.research.find(a=>a.id===s.id)?.tier??({Petrology:1,Archive:4})[s.id])===row.tier)visitGate(n);
}
if(order.length!==schematics.length)throw new Error('Unproven MAM order');
const mamLab=fs.readFileSync(path.join(__dirname,'mam6.inl'),'utf8')
 .replace('/*PROTECTED*/',buildings.filter(b=>b.singleYield).map(b=>'GetDefault<AHWPlant'+b.id+'>()->CanChangeProductionBoost()').join('||'))
 .replace('/*PARENTS*/',schematics.map(s=>'{'+s.parent.map(p=>schematics.findIndex(x=>x.id===p)).join(',')+'}').join(','))
 .replace('/*REWARDS*/',schematics.map(s=>'{'+(s.t?'':s.recipes.map(id=>'UHWMake'+id+'::StaticClass()').join(','))+'}').join(','))
 .replace('/*ROUTE*/',order.join(','));
// Exercise a real stock recipe on every replacement type that accepts one.
// The full routing table is checked by Foundations.inl before this batch test.
const selectedStock=('IngotIron IngotCopper IronPlate IronRod Wire Cable Concrete Screw IronPlateReinforced '+
 'IngotSteel SteelBeam SteelPipe Motor AluminumSheet Plastic Rubber LiquidFuel PetroleumCoke ResidualPlastic '+
 'PackagedWater UnpackageWater Diamond TimeCrystal SuperpositionOscillator Alternate_ClassicBattery '+
 'ModularFrameHeavy AluminumScrap Alternate_PureIronIngot QuartzCrystal CrystalOscillator '+
 'HighSpeedConnector PressureConversionCube FusedModularFrame TemporalProcessor').split(' ').map(name=>{
 const r=redirects.find(x=>x.id==='Recipe_'+name+'_C');
 if(!r)throw Error('Missing fixture recipe '+name);
 return r
});
if(new Set(selectedStock.map(r=>r.to)).size!==new Set(redirects.map(r=>r.to)).size)throw Error('Unexercised production type');
if(require.main!==module){module.exports={selectedStock};return;}
function batchCase(b,job){
 const [mw,i,o,p,q]=b.ports;
 return '    {AHWPlant'+b.id+'::StaticClass(),UHWPlace'+b.id+'::StaticClass(),'+job+','+mw+','+(i+o)+','+(p+q)+'},'
}
const batchRows=[...recipes.filter(r=>!r.node&&!r.route).map(r=>batchCase(buildings.find(b=>b.n===r.machine),'UHWMake'+r.id+'::StaticClass()')),
 ...selectedStock.map(r=>batchCase(buildings.find(b=>b.id===r.to),'LoadClass<UFGRecipe>(nullptr,TEXT("'+r.path+'"))'))].join('\n');
const {layout}=require('./Art/access.cjs');
const accessRows=buildings.flatMap(b=>{
 const plan=layout(b);if(!plan)return [];
 return plan.ladders.map(([x,y,start,end],i)=>{
  const [left,front,,right,back]=plan.platforms[i];
  return '  {AHWPlant'+b.id+'::StaticClass(),'+[i,x,y,start,end,left,front,right,back,...plan.point].join(',')+'},';
 });
}).join('\n');
// A separate camera test uses the installed game renderer in an isolated throwaway world.
function viewLab(){
 if(!process.env.HW_VIEWLAB)return '';
 const include=leaf=>fs.readFileSync(path.join(__dirname,leaf),'utf8');
 const cases=buildings.map((b,i)=>{
  const job=recipes.find(r=>r.machine===b.n);
  const selected=({Rollstand:'Channel',Toolbench:'Gear',Shaker:'ScreenIron',Fittingtable:'Motor',Cleanbench:'Servoboard',Wetassembly:'Channelbed',Cylindermill:'Cardstock'})[b.id];
  const demo=selected?recipes.find(r=>r.machine===b.n&&r.id===selected):job;
  if(i<17&&!demo)throw Error('Missing production shot recipe for '+b.id);
  const cls=r=>r?'UHWMake'+r.id+'::StaticClass()':'nullptr';
  return ' {AHWPlant'+b.id+'::StaticClass(),UHWPlace'+b.id+'::StaticClass(),'+cls(job)+',TEXT("'+b.id+'"),'+[b.l,b.w,b.h,cls(demo),demo?.s||0].join(',')+'},'
 }).join('\n');
 return include('view-lab.inl').replace('/*MACHINES*/',cases)
  .replace('/*BELTS*/',()=>include('belt-lab.inl').replaceAll('/*SOLID_COUNT*/',String(items.filter(i=>!i.fluid).length)).replace('/*LOAD*/',()=>items.filter(i=>!i.fluid).map(i=>(i.id==='Cassiterite'?'UHWCassiterite':'UHWPart'+i.id)+'::StaticClass()').join(',\n')))
  .replace('/*PARTS*/',()=>items.map(i=>'   { '+(i.id==='Cassiterite'?'UHWCassiterite':'UHWPart'+i.id)+'::StaticClass(),TEXT("SM_P_'+i.id+'") },').join('\n'))
  .replace('/*STOCK*/',()=>include('vanilla-lab.inl'))
  .replace('/*WALK*/',()=>process.env.HW_VIEWLAB==='walk'?include('walk-lab.inl').replace('/*CASES*/',accessRows):'static void HWStartWalk(UWorld*,AFGCharacterPlayer*,const TArray<AFGBuildableFactory*>&,TFunction<void()> Done){ Done(); }');
}
const file=path.resolve(__dirname,'../../../tmp/FL3121/Mods/Highwater/Source/Highwater/Private/WorksCatalog.cpp');
let code=fs.readFileSync(file,'utf8');
if(code.includes('HWExercise'))throw Error('Fixture already applied');
code=code.replace('void UHighwaterWorld::SelfCheck()', '#include "PhysicsEngine/BodySetup.h"\n#include "FGUnlockSubsystem.h"\n#include "FGCharacterPlayer.h"\n#include "FGBuildableSubsystem.h"\n#include "Buildables/FGBuildableSpaceElevator.h"\n#include "FGGamePhaseManager.h"\n#include "TimerManager.h"\n#include "Misc/Paths.h"\nstatic void HWExercise(UWorld* W);\nvoid UHighwaterWorld::SelfCheck()').trim().slice(0,-1);
code+=`
 if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterRadioTest"))&&FParse::Param(FCommandLine::Get(),TEXT("HighwaterLab"))&&FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay")))
 {
  TArray<TWeakObjectPtr<UObject>> Art;
  for(TObjectIterator<UTexture2D> It;It;++It)if(It->GetPathName().StartsWith(TEXT("/Highwater/Works/I_")))Art.Add(*It);
  UE_LOG(LogHighwater,Display,TEXT("QA icon set %d"),Art.Num());
  FTimerHandle Check;
  GetWorld()->GetTimerManager().SetTimer(Check,FTimerDelegate::CreateWeakLambda(this,[this,J=0,Cues=TSet<FString>(),Art]() mutable {
   auto* Ph=AFGGamePhaseManager::Get(GetWorld());auto* M=AFGSchematicManager::Get(GetWorld());
   if(!M||!Ph||!Book.IsValid())return;
   const FSteps Steps={${schematics.map(s=>s.stock?'LoadClass<UFGSchematic>(nullptr,TEXT("'+s.stock+'"))':'UHW'+s.id+'::StaticClass()').join(',')}};
   UE_LOG(LogHighwater,Display,TEXT("QA board %d %s"),J,*Orders().Replace(TEXT("\\n"),TEXT(" | ")));
   auto* Pioneer=Cast<AFGCharacterPlayer>(GetWorld()->GetFirstPlayerController()->GetPawn());
   if(!Pioneer){UE_LOG(LogHighwater,Error,TEXT("QA missing pioneer"));return;}
   if(!Book->LastMessage.IsEmpty())Cues.Add(Book->LastMessage);
   for(const auto& Key:Inbox)Cues.Add(Key);
   FSteps All;M->GetAllSchematics(All);
   int32 N=1+J/3,Action=J%3;++J;
   if(Action==0){
    CollectGarbage(RF_NoFlags,true);
    int32 Retained=0;for(auto Ref:Art)Retained+=Ref.IsValid();
    UE_LOG(LogHighwater,Display,TEXT("QA icon check %d %d/%d"),N,Retained,Art.Num());
   }
   if(J==1&&FParse::Param(FCommandLine::Get(),TEXT("HighwaterElevator"))){
    auto* B=AFGBuildableSubsystem::Get(GetWorld());
    auto* Build=LoadClass<AFGBuildableSpaceElevator>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/SpaceElevator/Build_SpaceElevator.Build_SpaceElevator_C"));
    auto* Plan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/TowTruck/Recipe_SpaceElevator.Recipe_SpaceElevator_C"));
    if(B&&Build&&Plan){
     FTransform Pose(FRotator::ZeroRotator,Pioneer->GetActorLocation()+FVector(14000,0,3000));
     auto* A=B->BeginSpawnBuildable(Build,Pose);
     if(A){A->SetBuiltWithRecipe(Plan);A->FinishSpawning(Pose);UE_LOG(LogHighwater,Display,TEXT("QA elevator installed"));}
    }
   }
   if(N<=5&&Action==0)
   {
    for(int32 I=0;I<Steps.Num();++I){
     const int32 Stages[]={${schematics.map(s=>s.t?Math.ceil(s.t/2):5).join(',')}};
     if(Stages[I]!=N)continue;
     auto S=Steps[I];
     UE_LOG(LogHighwater,Display,TEXT("QA issue %s"),*S->GetName());
     M->GiveAccessToSchematic(S,Pioneer,ESchematicUnlockFlags::BlockTelemetry);
     if(!M->IsSchematicPurchased(S)){UE_LOG(LogHighwater,Warning,TEXT("QA ungranted %s"),*S->GetName());}
    }
    return;
   }
   if(N<=5&&Action==1)
   {
    UE_LOG(LogHighwater,Display,TEXT("QA order test %d"),N);
    const auto Bill=Ph->GetTargetGamePhaseCosts();
    for(auto K:Bill)Ph->PayOffOnTargetGamePhase(K);
    UE_LOG(LogHighwater,Display,TEXT("QA order test paid %d"),N);
    return;
   }
   if(N<5)
   {
    UE_LOG(LogHighwater,Display,TEXT("QA order test advance %d"),N);
    if(!Ph->ReadyToGoToNextGamePhase()){UE_LOG(LogHighwater,Error,TEXT("QA order not ready"));return;}
    Ph->GoToNextGamePhase();
    UE_LOG(LogHighwater,Display,TEXT("QA order test advanced %d"),N);
    return;
   }
   // Simulate completion without starting an ending movie, then exercise the threshold sampler.
   Completed(false);
   Elapsed=119;
   for(int32 K=0;K<6;++K)Rolling.Output[K]=K<4?6:2;
   Sample();
   int32 Granted=0;
   for(auto S:Steps)Granted+=M->IsSchematicPurchased(S);
   for(auto& Key:Inbox)Cues.Add(Key);
   for(auto& Key:Cues){UE_LOG(LogHighwater,Display,TEXT("QA cue %s"),*Key);}
   UE_LOG(LogHighwater,Display,TEXT("QA radio granted=%d queued=%d"),Granted,Cues.Num());
  }),2.f,true,8.f);
  FTimerHandle Watch;
  GetWorld()->GetTimerManager().SetTimer(Watch,FTimerDelegate::CreateWeakLambda(this,[this](){
   UE_LOG(LogHighwater,Display,TEXT("QA caption last=%s waiting=%d"),Book.IsValid()?*Book->LastMessage:TEXT("missing"),Inbox.Num());
   FPlatformMisc::RequestExit(false);
  }),37.f,false);
  return;
 }
 HWExercise(GetWorld());
}
#include "FGInventoryComponent.h"
#include "FGPowerConnectionComponent.h"
#include "FGPowerInfoComponent.h"
#include "FGPowerCircuit.h"
#include "Civil.h"
#include "FGBuildableSubsystem.h"
#include "Buildables/FGBuildableWire.h"
#include "Buildables/FGBuildableStorage.h"
#include "FGPipeConnectionFactory.h"
#include "Buildables/FGBuildableConveyorBelt.h"
#include "Buildables/FGBuildablePipeline.h"
#include "FGRecipeManager.h"
#include "FGGamePhaseManager.h"
#include "FGSaveSession.h"
#include "GameFramework/WorldSettings.h"
#include "FGFactoryConnectionComponent.h"
#include "FGPipeConnectionComponent.h"
#include "FGFactorySettings.h"
#include "Hologram/FGFactoryHologram.h"
#include "Hologram/FGGenericBuildableHologram.h"
#include "Equipment/FGBuildGun.h"
#include "EngineUtils.h"
#include "GameFramework/PlayerStart.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Components/StaticMeshComponent.h"
#include "TimerManager.h"
#include "Misc/Paths.h"
${fs.readFileSync(path.join(__dirname,'access-test.inl'),'utf8').replace('/*CASES*/',accessRows)}
${viewLab()}
${fs.readFileSync(path.join(__dirname,'traverse6.inl'),'utf8').replace('/*CASES*/',accessRows)}
static void HWExercise(UWorld* W)
{
 if(!FPaths::ProjectDir().Contains(TEXT("FactoryGame"))||!FPaths::ConvertRelativePathToFull(FPaths::ProjectDir()).Contains(TEXT("HWPlay"))||!FParse::Param(FCommandLine::Get(),TEXT("HighwaterLab")))return;
 FTimerHandle Delay;
 W->GetTimerManager().SetTimer(Delay,FTimerDelegate::CreateWeakLambda(W,[W](){
  auto* M=AFGSchematicManager::Get(W);auto* R=AFGRecipeManager::Get(W);auto* B=AFGBuildableSubsystem::Get(W);auto* Ph=AFGGamePhaseManager::Get(W);
  if(!M||!R||!B||!Ph){UE_LOG(LogHighwater,Error,TEXT("QA missing managers"));return;}
  FSteps All;M->GetAllSchematics(All);
  for(TActorIterator<APlayerStart> It(W);It;++It){UE_LOG(LogHighwater,Display,TEXT("SPAWN %s %s"),*It->PlayerStartTag.ToString(),*It->GetActorLocation().ToString());}
  for(TActorIterator<AFGResourceNode> It(W);It;++It)if(auto K=It->GetResourceClass()){UE_LOG(LogHighwater,Display,TEXT("ORE %s %d %s"),*K->GetName(),int32(It->GetResourcePurity()),*It->GetActorLocation().ToString());}
  FSteps Steps={${schematics.map(s=>s.stock?'LoadClass<UFGSchematic>(nullptr,TEXT("'+s.stock+'"))':'UHW'+s.id+'::StaticClass()').join(',')}};
  int32 Listed=0,Owned=0,Plans=0;
  if(Steps.Contains(nullptr)){UE_LOG(LogHighwater,Error,TEXT("Null milestone"));return;}
  FPlans Early;
  R->GetAvailableRecipesForProducer(LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Buildable/-Shared/WorkBench/BP_WorkBenchComponent.BP_WorkBenchComponent_C")),Early);
  UE_LOG(LogHighwater,Display,TEXT("QA bootstrap start=%d crush=%d sheet=%d forge=%d gear=%d late=%d"),int32(M->IsSchematicPurchased(Steps[0])),int32(Early.Contains(UHWMakeCrush::StaticClass())),int32(Early.Contains(UHWMakeSheet::StaticClass())),int32(Early.Contains(UHWMakeDirectiron::StaticClass())),int32(Early.Contains(UHWMakeGear::StaticClass())),int32(Early.Contains(UHWMakeTube::StaticClass())));
  if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterReadback")))
  {
   int32 Count=0,Good=0,PowerOk=0,Tin=0,Books=0,Stars=0,Loaded=0,Generators=0;
   for(auto S:Steps)Owned+=M->IsSchematicPurchased(S);
   for(TActorIterator<AHWGenerator> It(W);It;++It)++Generators;
   for(TActorIterator<AFGBuildableManufacturer> It(W);It;++It){
    if(!It->IsA<AHWMachine>()||It->IsA<AHWMineHeadBase>()||It->IsA<AHWRopeBase>())continue;
    ++Count;
    if(!It->GetCurrentRecipe()||!It->GetOutputInventory())continue;
    ++Loaded;
    bool Complete=true;
    for(auto K:It->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>()->GetProducts()){
     if(It->GetOutputInventory()->GetNumItems(K.ItemClass)<K.Amount)Complete=false;
    }
    Good+=int32(Complete);
    PowerOk+=int32(It->HasPower());
   }
   for(TActorIterator<AFGResourceNode> It(W);It;++It)if(It->GetResourceClass()==UHWPartSiderite::StaticClass())++Tin;
   for(TActorIterator<AHWLogbook> It(W);It;++It){++Books;Stars|=It->Trials;}
   TArray<FRemainingPhaseCost> Due;Ph->GetRemainingPhaseCosts(Due);
   int32 Paid=0;for(auto& Cost:Due)Paid+=Cost.TotalCost-Cost.RemainingCost;
   int32 Ends=0,Marks=0;
   for(TActorIterator<AHWRopeBase> It(W);It;++It)if(It->Connected()&&It->GetCurrentRecipe())Ends++;
   auto* Desk=AHWStockyard::Get(W);
   if(Desk)for(TActorIterator<AFGBuildableStorage> It(W);It;++It)if(Desk->IsMarked(*It))Marks++;
   UE_LOG(LogHighwater,Display,TEXT("QA district restored endpoints=%d marked=%d lots=%d"),Ends,Marks,Desk?Desk->GetLots():0);
   HWAccessTest(W,true);
   UE_LOG(LogHighwater,Display,TEXT("QA restored machines=%d recipes=%d batches=%d powered=%d generators=%d owned=%d tin=%d books=%d trials=%d deposited=%d"),Count,Loaded,Good,PowerOk,Generators,Owned,Tin,Books,Stars,Paid);
   for(int32 Index=1;Index<=5;++Index)
   {
    auto* Target=Ph->GetTargetGamePhase();
    if(!Target||!Target->GetName().EndsWith(FString::FromInt(Index)))break;
    const auto Bill=Ph->GetTargetGamePhaseCosts();
    int32 Sent=0;
    for(auto Pair:Bill)Sent+=Ph->PayOffOnTargetGamePhase(Pair);
    const bool Ready=Ph->ReadyToGoToNextGamePhase();
    UE_LOG(LogHighwater,Display,TEXT("QA paid phase=%d items=%d ready=%d"),Index,Sent,int32(Ready));
    if(!Ready)break;
    if(Index<5)Ph->GoToNextGamePhase();
   }
   FPlatformMisc::RequestExit(false);
   return;
  }
  ${mamLab}
  for(auto S:Steps)
  {
   Listed+=All.Contains(S);
   M->GiveAccessToSchematic(S,nullptr,ESchematicUnlockFlags::Force|ESchematicUnlockFlags::BlockTelemetry|ESchematicUnlockFlags::SuppressNarrativeMessages);
   Owned+=M->IsSchematicPurchased(S);
  }
  ${process.env.HW_VIEWLAB?'if(FParse::Param(FCommandLine::Get(),TEXT("HWViewLab"))){HWViewLab(W);return;}':''}
  auto* Bench=LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Buildable/-Shared/WorkBench/BP_WorkBenchComponent.BP_WorkBenchComponent_C"));
  auto* Gun=LoadClass<UObject>(nullptr,TEXT("/Game/FactoryGame/Equipment/BuildGun/BP_BuildGun.BP_BuildGun_C"));
  auto Count=[R](UClass* Maker){FPlans Options;R->GetAvailableRecipesForProducer(Maker,Options);return Options.FilterByPredicate([](auto P){return P&&P->IsChildOf(UHWPlan::StaticClass());}).Num();};
  UClass* Makers[]={${buildings.map(b=>'AHWPlant'+b.id+'::StaticClass()').join(',')}};
  for(auto* Maker:Makers)Plans+=Count(Maker);
  FPlans GunOptions;
  R->GetAvailableRecipesForProducer(Gun,GunOptions);
  int32 RetiredVisible=0;
  ${retire.map(r=>'RetiredVisible+=GunOptions.Contains(LoadClass<UFGRecipe>(nullptr,TEXT("'+r.path+'")));').join('\n  ')}
  UE_LOG(LogHighwater,Display,TEXT("QA retired visible=%d"),RetiredVisible);
  UE_LOG(LogHighwater,Display,TEXT("QA listed=%d owned=%d gun=%d bench=%d processes=%d"),Listed,Owned,Count(Gun),Count(Bench),Plans);
  for(auto Item:Ph->GetTargetGamePhaseCosts()){UE_LOG(LogHighwater,Display,TEXT("QA order %s %d"),*GetNameSafe(Item.ItemClass.Get()),Item.Amount);}
  for(int32 N=1;N<=5;++N)
  {
   auto* Phase=LoadObject<UFGGamePhase>(nullptr,*FString::Printf(TEXT("/Game/FactoryGame/GamePhases/GP_Project_Assembly_Phase_%d.GP_Project_Assembly_Phase_%d"),N,N));
   for(auto Item:Ph->GetGamePhaseCosts(Phase)){UE_LOG(LogHighwater,Display,TEXT("QA phase %d %s %d"),N,*GetNameSafe(Item.ItemClass.Get()),Item.Amount);}
  }
  auto* Wire=LoadClass<AFGBuildableWire>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/PowerLine/Build_PowerLine.Build_PowerLine_C"));
  auto* Power=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_PowerLine.Recipe_PowerLine_C"));
  struct FCase {UClass* Maker;UClass* Build;UClass* Job;int32 MW;int32 Belts;int32 Pipes;};
  const FCase Cases[]={
${batchRows}
  };
  TArray<TWeakObjectPtr<AFGBuildableManufacturer>> Lines;
  int32 Passed=0,Wired=0;
  const FVector Start=W->GetFirstPlayerController()->GetPawn()?W->GetFirstPlayerController()->GetPawn()->GetActorLocation():FVector(0,0,10000);
  UE_LOG(LogHighwater,Display,TEXT("QA start %s"),*Start.ToString());
  if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterTraverse"))){HWTraverse6(W,Start);return;}
  ${fs.readFileSync(path.join(__dirname,'belt6.inl'),'utf8').replace('/*PREVIEWS*/',()=>fs.readFileSync(path.join(__dirname,'preview6.inl'),'utf8'))}
  ${fs.readFileSync(path.join(__dirname,'mine-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'steam-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'civil-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'rope-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'oil-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'solvent-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'backhaul.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'carrier-lab.inl'),'utf8')}
  ${fs.readFileSync(path.join(__dirname,'transport.inl'),'utf8')}
  // Spatial machines have their own operating tests. Keep idle examples in
  // the saved access range for ladder, platform and hologram tests.
  AHWRopeBase* FirstEnd=nullptr;
  for(int i=0;i<3;i++){
   FTransform Pose(FRotator::ZeroRotator,Start+FVector(i==1?3300.:-3300.,i==2?-24300.:-17300.,7500.));
   auto* Unit=B->BeginSpawnBuildable(i==1?AHWPlantMineHead::StaticClass():AHWPlantRopeway::StaticClass(),Pose);
   if(Unit){Unit->SetBuiltWithRecipe(i==1?UHWPlaceMineHead::StaticClass():UHWPlaceRopeway::StaticClass());Unit->FinishSpawning(Pose);}
   if(i==0)FirstEnd=Cast<AHWRopeBase>(Unit);
   if(i==2){
    FString Message;
    auto* SecondEnd=Cast<AHWRopeBase>(Unit);
    if(!FirstEnd||!SecondEnd||!FirstEnd->Link(SecondEnd,Message)){UE_LOG(LogHighwater,Error,TEXT("QA saved span failed %s"),*Message);return;}
    FirstEnd->SetRecipe(UHWMakeLiftIronLoad::StaticClass());SecondEnd->SetRecipe(UHWMakeLiftIronReturn::StaticClass());
   }
  }
  {
   auto* Desk=AHWStockyard::Get(W);
   auto* Job=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_StorageContainerMk1.Recipe_StorageContainerMk1_C"));
   FTransform Pose(FRotator::ZeroRotator,Start+FVector(4150.,-23300.,7500.));
   auto* Bin=Cast<AFGBuildableStorage>(B->BeginSpawnBuildable(UFGBuildingDescriptor::GetBuildableClass(Job->GetDefaultObject<UFGRecipe>()->GetProducts()[0].ItemClass.Get()),Pose));
   if(Bin){Bin->SetBuiltWithRecipe(Job);Bin->FinishSpawning(Pose);}
   if(!Desk||!Bin||!Desk->Toggle(Bin)||Desk->CycleLots()!=2){UE_LOG(LogHighwater,Error,TEXT("QA saved yard missing"));return;}
  }
  int32 StockOptions=0,StockGranted=0;
  for(const auto& C:Cases)
  {
   if(!C.Maker||!C.Build||!C.Job){UE_LOG(LogHighwater,Error,TEXT("QA missing production class"));return;}
   if(C.Job->IsChildOf(UHWPlan::StaticClass()))continue;
   if(!R->IsRecipeAvailable(C.Job)){R->AddAvailableRecipe(C.Job);++StockGranted;}
   FPlans Options;
   R->GetAvailableRecipesForProducer(C.Maker,Options);
   if(Options.Contains(C.Job))++StockOptions;
   else UE_LOG(LogHighwater,Error,TEXT("QA missing stock assignment %s"),*C.Job->GetName());
  }
  UE_LOG(LogHighwater,Display,TEXT("QA stock assignments=%d granted=%d"),StockOptions,StockGranted);
  for(auto C:Cases)
  {
   int32 J=Lines.Num();
   FVector Pos=Start+FVector((J%5-2)*5600,((J/5)%5-2)*6450,5000+(J/25)*5400);
   auto Spawn=[B](UClass* Building,UClass* Build,FVector Pos0){
    FTransform Pose(FRotator::ZeroRotator,Pos0);
    auto* A=B->BeginSpawnBuildable(Building,Pose);
    if(A){A->SetBuiltWithRecipe(Build);A->FinishSpawning(Pose);}
    return A;
   };
   auto* A=Cast<AFGBuildableManufacturer>(Spawn(C.Maker,C.Build,Pos));if(!A){UE_LOG(LogHighwater,Error,TEXT("QA spawn failed"));return;}
   Lines.Add(A);
   auto* Body=A->FindComponentByClass<UStaticMeshComponent>();
   TInlineComponentArray<UFGFactoryConnectionComponent*> Belts(A);
   TInlineComponentArray<UFGPipeConnectionComponent*> Pipes(A);
   A->SetRecipe(C.Job);
   auto* Plan=C.Job->GetDefaultObject<UFGRecipe>();
   bool Ok=R->IsRecipeAvailable(C.Job)&&A->GetCurrentRecipe().Get()==C.Job&&(C.MW<0||(Body&&Body->GetStaticMesh()&&Belts.Num()==C.Belts&&Pipes.Num()==C.Pipes&&FMath::Abs(A->GetDefaultProducingPowerConsumption()-C.MW)<.1))&&A->GetInputInventory()&&A->GetOutputInventory();
   int32 Reps=1;
   if(C.Job==UHWMakeCablehoist::StaticClass()||C.Job==UHWMakePoweredwinch::StaticClass()||C.Job==UHWMakeTractionunit::StaticClass()||C.Job==UHWMakeLinecondenser::StaticClass())Reps=9;
   if(C.Job==UHWMakeCloudengine::StaticClass())Reps=3;
   if(C.Job==UHWMakeSumppack::StaticClass())Reps=14;
   if(A->GetInputInventory())for(auto K:Plan->GetIngredients())Ok&=A->GetInputInventory()->AddStack(FInventoryStack(K.Amount*Reps,K.ItemClass))==K.Amount*Reps;
   if(!Ok){UE_LOG(LogHighwater,Warning,TEXT("QA setup %s mesh=%s belts=%d pipes=%d MW=%.1f available=%d"),*C.Job->GetName(),*GetNameSafe(Body?Body->GetStaticMesh():nullptr),Belts.Num(),Pipes.Num(),A->GetDefaultProducingPowerConsumption(),int32(R->IsRecipeAvailable(C.Job)));}
   else ++Passed;
   bool Tall=C.MW>20||C.MW<0;
   auto* Supply=Cast<AHWGenerator>(Spawn(Tall?AHWPlantHighMast::StaticClass():AHWPlantRidgeRotor::StaticClass(),Tall?UHWPlaceHighMast::StaticClass():UHWPlaceRidgeRotor::StaticClass(),Pos+FVector(0,3270,0)));
   if(!Supply||!Wire||!Power)continue;
   // Only the isolated fixture uses uprated supplies for end-game field
   // equipment. Leave each machine's real consumption and connection intact.
   if(C.MW>150){
    auto* Rating=FindFProperty<FFloatProperty>(Supply->GetClass(),TEXT("mPowerProduction"));
    if(!Rating){UE_LOG(LogHighwater,Error,TEXT("QA power rating unavailable"));return;}
    Rating->SetPropertyValue_InContainer(Supply,float(C.MW+100));
    if(auto* Info=Supply->GetPowerInfo())Info->SetDynamicProductionCapacity(float(C.MW+100));
   }
   auto* Input=A->FindComponentByClass<UFGPowerConnectionComponent>();
   auto* Output=Supply->FindComponentByClass<UFGPowerConnectionComponent>();
   if(!Input||!Output)continue;
   auto* Cable=Cast<AFGBuildableWire>(Spawn(Wire,Power,Pos+FVector(0,1250,0)));
   if(Cable&&Cable->Connect(Input,Output))++Wired;
  }
  UE_LOG(LogHighwater,Display,TEXT("QA preparations=%d circuits=%d"),Passed,Wired);
  FTimerHandle Check,Travel;
  // Load the eight survey sectors in a disposable world. This function never ships.
  W->GetTimerManager().SetTimer(Travel,FTimerDelegate::CreateWeakLambda(W,[W,Index=0]() mutable {
   const FVector Markers[]={{-491,2317,-38},{-924,2661,-31},{-2584,-406,-3},{-1667,-266,-5},{-376,-1423,80},{591,-715,106},{2767,-1951,29},{2427,-1494,26}};
   if(Index>=8)return;
   if(auto* P=Cast<ACharacter>(W->GetFirstPlayerController()->GetPawn()))
   {
    P->GetCharacterMovement()->SetMovementMode(MOVE_Flying);
    P->SetActorLocation(Markers[Index]*100.+FVector(0,0,1500),false,nullptr,ETeleportType::TeleportPhysics);
    UE_LOG(LogHighwater,Display,TEXT("QA survey visit %d"),Index);
    ++Index;
   }
  }),8.f,true,7.f);
  W->GetWorldSettings()->SetTimeDilation(1.8f);
  W->GetTimerManager().SetTimer(Check,FTimerDelegate::CreateWeakLambda(W,[W,Lines](){
   int32 Done=0;
   for(TActorIterator<AHWGenerator> It(W);It;++It)
   {
    auto* Conn=It->FindComponentByClass<UFGPowerConnectionComponent>();
    auto* Info=It->GetPowerInfo();
    UE_LOG(LogHighwater,Display,TEXT("QA wind circuit=%d bound=%d connected=%d rated=%.1f dynamic=%.1f base=%.1f working=%d ready=%d"),Conn?Conn->GetCircuitID():-999,int32(Conn&&Info==Conn->GetPowerInfo()),int32(Info&&Info->IsConnected()),It->GetPowerProductionCapacity(),Info?Info->GetDynamicProductionCapacity():-1,Info?Info->GetBaseProduction():-1,int32(It->IsProducing()),int32(It->CanStartPowerProduction()));
    break;
   }
   if(auto* A=Lines[0].Get())
   {
    auto* Conn=A->FindComponentByClass<UFGPowerConnectionComponent>();auto* Info=A->GetPowerInfo();
    UE_LOG(LogHighwater,Display,TEXT("QA breaker circuit=%d bound=%d connected=%d use=%.2f power=%d active=%d stock=%d"),Conn?Conn->GetCircuitID():-999,int32(Conn&&Conn->GetPowerInfo()==Info),int32(Info&&Info->IsConnected()),Info?Info->GetActualConsumption():-1,int32(A->HasPower()),int32(A->IsProducing()),A->GetInputInventory()->GetNumItems(GetDefault<UHWMakeCrush>()->GetIngredients()[0].ItemClass));
   }
   for(auto Ref:Lines)
   {
    auto* A=Ref.Get();if(!A||!A->GetCurrentRecipe()||!A->GetOutputInventory())continue;
    auto* Recipe=A->GetCurrentRecipe()->GetDefaultObject<UFGRecipe>();
    bool Complete=true;
    for(auto K:Recipe->GetProducts())if(A->GetOutputInventory()->GetNumItems(K.ItemClass)<K.Amount)Complete=false;
    if(Complete)++Done;
    else if(Done>Lines.Num()-35){UE_LOG(LogHighwater,Warning,TEXT("QA waiting %s power=%d progress=%.3f"),*Recipe->GetClass()->GetName(),int32(A->HasPower()),A->GetProductionProgress());}
   }
   UE_LOG(LogHighwater,Display,TEXT("QA output %d/%d"),Done,Lines.Num());
   static int32 Visits=0;
   if(++Visits==1)
   {
    HWAccessTest(W,false);
    int32 DriveCount=0,Moving=0,Telltales=0,Green=0,Invalid=0;
    for(TActorIterator<AFGBuildableFactory> It(W);It;++It){
     if(!It->IsA<AHWMachine>()&&!It->IsA<AHWGenerator>())continue;
     TInlineComponentArray<UHWDrive*> Drives(*It);
     for(auto* D:Drives){
      if(!D->GetStaticMesh())++Invalid;
      if(D->Kind==2){++Telltales;Green+=D->Band==2;}
      else {++DriveCount;Moving+=FMath::Abs(D->Phase)>.0001;}
     }
    }
    UE_LOG(LogHighwater,Display,TEXT("QA assemblies=%d moving=%d indicators=%d running=%d missing=%d"),DriveCount,Moving,Telltales,Green,Invalid);
   }
   if(Visits%4==0)
   {
    auto* H=W->GetSubsystem<UHighwaterWorld>();
    UE_LOG(LogHighwater,Display,TEXT("QA flow %d %d %d %d %d %d flags=%d"),H->RollingCount(0),H->RollingCount(1),H->RollingCount(2),H->RollingCount(3),H->RollingCount(4),H->RollingCount(5),H->Certificates());
   }
   // The factory scheduler can advance more slowly than the world timer
   // when the frame rate is capped. Never save a partial production run.
   static bool Saving=false;
   if(!Saving&&Visits>=28&&Done==Lines.Num())
   {
    Saving=true;
    int32 Usable=0,Found=0;
    for(TActorIterator<AFGResourceNode> It(W);It;++It){
     if(It->GetResourceClass()!=UHWPartSiderite::StaticClass()||!It->CanPlaceResourceExtractor())continue;
     ++Found;
     if(It->ExtractResource(1)>0)++Usable;
    }
    UE_LOG(LogHighwater,Display,TEXT("QA tin extractable %d/%d"),Usable,Found);
    int32 Paid=AFGGamePhaseManager::Get(W)->PayOffOnTargetGamePhase(FItemAmount(UHWPartCablehoist::StaticClass(),5));
    UE_LOG(LogHighwater,Display,TEXT("QA deposit %d"),Paid);
    UFGSaveSession::Get(W)->SaveGame(TEXT("HighwaterQA_RoundTrip"),FOnSaveGameComplete::CreateLambda([](bool Ok,const FText& Reason,void*){
     UE_LOG(LogHighwater,Display,TEXT("QA save complete=%d"),int32(Ok));
     FPlatformMisc::RequestExit(false);
    }),nullptr);
   }
   if(Visits>82){UE_LOG(LogHighwater,Error,TEXT("QA timed out waiting for all batches"));FPlatformMisc::RequestExit(false);}
  }),5.f,true);
 }),6.f,false);
}
`;
fs.writeFileSync(file,code)
