#include "Lance.h"
#include "Modules/ModuleManager.h"
#include "Playback.h"
#include "EngineUtils.h"
IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl,Lance,"Lance");
ALanceMode::ALanceMode(){DefaultPawnClass=nullptr;HUDClass=ALanceHUD::StaticClass();}
void ALanceMode::BeginPlay(){Super::BeginPlay();GetWorld()->SpawnActor<ALanceRig>();}

void ALanceHUD::DrawHUD(){
 Super::DrawHUD();
 for(TActorIterator<ALanceRig> It(GetWorld());It;++It){It->PaintHUD(Canvas);break;}
}
ALanceRig::ALanceRig(){
 PrimaryActorTick.bCanEverTick=true;
 SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Centre")));
}
void ALanceRig::BeginPlay(){
 Super::BeginPlay();
 Rig=new FLanceRuntime(this,TimeSec);
 Rig->Load();ApplyPose(TimeSec);Rig->InitPilot();Rig->FramePilot();
}
void ALanceRig::ApplyPose(float Seconds){Rig->Apply(Seconds);}
void ALanceRig::Tick(float Dt){
 Super::Tick(Dt);
 if(!Rig)return;
 if(!Rig->PilotEye.IsValid())Rig->InitPilot();
 if(Rig->Film)Rig->Shoot();else if(Rig->Testing)Rig->Review();else Rig->Pilot(Dt);
 ApplyPose(TimeSec);Rig->FramePilot();
}
FVector ALanceRig::Point(FString Name)const{return Rig->Point(Name);}
void ALanceRig::PaintHUD(UCanvas* Screen){if(Rig)Rig->DrawPilot(Screen);}
void ALanceRig::EndPlay(const EEndPlayReason::Type R){delete Rig;Rig=nullptr;Super::EndPlay(R);}
