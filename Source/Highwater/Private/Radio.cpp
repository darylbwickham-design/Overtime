#include "Works.h"
#include "RopeBase.h"
#include "Audio.h"
#include "Components/AudioComponent.h"
#include "Engine/World.h"
#include "FGGameUserSettings.h"
#include "FGLocalSettings.h"
#include "FGOptionInterface.h"
#include "FGPlayerController.h"
#include "FGGamePhase.h"
#include "FGGamePhaseManager.h"
#include "Interfaces/IPluginManager.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Sound/SoundWaveProcedural.h"
#include "UI/FGGameUI.h"

namespace HWSpeech
{
 struct FLine{const TCHAR* Name;const TCHAR* Caption;float Duration;};
 const FLine Table[]={
 #include "WorksVoice.inl"
 };
 const FLine* Find(const FString& Key)
 {
  for(auto& Line:Table)if(Key==Line.Name)return &Line;
  return nullptr;
 }
 float Volume()
 {
  auto Settings=UFGGameUserSettings::GetOptionInterface();
  if(!Settings)return 1.f;
  auto Value=[&Settings](const TCHAR* Key){return FMath::Clamp(Settings->GetOptionValueTyped<float>(Key,1.f),0.f,1.f);};
  return Value(TEXT("RTPC.Menu_Volume_Master"))*Value(TEXT("RTPC.Menu_Volume_Dialogue"));
 }
 USoundWaveProcedural* Read(const FLine& Line)
 {
  auto Mod=IPluginManager::Get().FindPlugin(TEXT("Highwater"));
  if(!Mod)return nullptr;
  TArray<uint8> Bytes;
  const auto Path=Mod->GetBaseDir()/TEXT("Resources/Voice")/(FString(Line.Name)+TEXT(".wav"));
  const int64 Size=IFileManager::Get().FileSize(*Path);
  if(Size<44||Size>1024*1024||!FFileHelper::LoadFileToArray(Bytes,*Path))return nullptr;
  FWaveModInfo Info;
  if(!Info.ReadWaveInfo(Bytes.GetData(),Bytes.Num())||*Info.pFormatTag!=FWaveModInfo::WAVE_INFO_FORMAT_PCM||
    *Info.pChannels!=1||*Info.pSamplesPerSec!=24000||*Info.pBitsPerSample!=16||
    Info.SampleDataStart<Bytes.GetData()||Info.SampleDataEnd>Bytes.GetData()+Bytes.Num()||
    Info.SampleDataSize%2||FMath::Abs(Info.SampleDataSize/48000.f-Line.Duration)>.005f)return nullptr;
  auto* Wave=NewObject<USoundWaveProcedural>(GetTransientPackage(),NAME_None,RF_Transient);
  Wave->SetSampleRate(24000);Wave->NumChannels=1;Wave->Duration=Line.Duration;
  Wave->QueueAudio(Info.SampleDataStart,Info.SampleDataSize);
  return Wave;
 }
}
int32 UHighwaterWorld::CheckRadio()
{
 int32 Good=0;
 for(const auto& Line:HWSpeech::Table)if(HWSpeech::Read(Line))++Good;
 UE_LOG(LogHighwater,Display,TEXT("Highwater radio decoded %d/%d"),Good,int32(UE_ARRAY_COUNT(HWSpeech::Table)));
 return int32(UE_ARRAY_COUNT(HWSpeech::Table))-Good;
}
void UHighwaterWorld::Queue(const FString& Key)
{
 if(Key.StartsWith(TEXT("Trial"))||Key.StartsWith(TEXT("Order"))||Key.StartsWith(TEXT("Hub")))return;
 if(GetWorld()->GetNetMode()==NM_DedicatedServer||UFGLocalSettings::Get()->mNoNarrativeMessages)return;
 if(HWSpeech::Find(Key))Inbox.AddUnique(Key);
}
void UHighwaterWorld::Advanced(UFGGamePhase* Phase,bool Suppressed)
{
 if(!Phase||Suppressed||!Original.Contains(Phase))return;
 const auto Id=Phase->GetName().Right(1);
 if(Id!=TEXT("5"))Queue(TEXT("Order")+Id);
}
void UHighwaterWorld::Completed(bool Suppressed)
{
 if(!Suppressed)Queue(TEXT("Order5"));
}
void UHighwaterWorld::Silence()
{
 if(IsValid(Radio))Radio->Stop();
 Radio=nullptr;bInterrupted=false;Notice.Reset();NoticeEnds=0;
}
void UHighwaterWorld::Dispatch()
{
 if(Notice.IsEmpty()&&Inbox.IsEmpty())return;
 if(UFGLocalSettings::Get()->mNoNarrativeMessages){Silence();Inbox.Reset();return;}
 auto* W=GetWorld();
 auto* Controller=Cast<AFGPlayerController>(W->GetFirstPlayerController());
 auto* UI=Controller?Controller->GetGameUI():nullptr;
 double Clock=W->GetTimeSeconds();
 if(UI&&(UI->GetActiveAudioMessage()||!UI->mMessageQueue.IsEmpty()))
 {
  if(!bInterrupted&&!Notice.IsEmpty())
  {
   if(IsValid(Radio))Radio->SetPaused(true);
   InterruptedAt=Clock;bInterrupted=true;
  }
  return;
 }
 if(bInterrupted){
  NoticeEnds+=Clock-InterruptedAt;bInterrupted=false;
  if(IsValid(Radio))Radio->SetPaused(false);
 }
 if(IsValid(Radio))Radio->SetVolumeMultiplier(HWSpeech::Volume());
 if(NoticeEnds>Clock)return;
 Silence();
 if(Inbox.IsEmpty()||!Controller||Controller->bShowMouseCursor)return;
 const FString Cue=Inbox[0];Inbox.RemoveAt(0);
 auto* Script=HWSpeech::Find(Cue);if(!Script)return;
 if(Book.IsValid())Book->LastMessage=Cue;
 Notice=TEXT("ADA   /   HIGHWATER\n")+FString(Script->Caption);
 NoticeDuration=Script->Duration+.55;
 NoticeEnds=Clock+NoticeDuration;
 if(FParse::Param(FCommandLine::Get(),TEXT("nosound"))||FParse::Param(FCommandLine::Get(),TEXT("HighwaterCheck")))return;
 if(auto* Wave=HWSpeech::Read(*Script))
 {
  Radio=UGameplayStatics::CreateSound2D(Controller,Wave);
  if(Radio){Radio->SetVolumeMultiplier(HWSpeech::Volume());Radio->Play();}
 }
}
void UHighwaterWorld::PollKeys()
{
 auto* PC=GetWorld()->GetFirstPlayerController();if(!PC||!PC->IsLocalController())return;
 HWRope::Poll(PC);
 const bool Press=PC->IsInputKeyDown(EKeys::F7),Show=PC->IsInputKeyDown(EKeys::F8);
 if(!PC->bShowMouseCursor)
 {
  if(Press&&!bHeld){RefreshStudies();if(Known&1){bMeter=!bMeter;bBoard=false;}}
  if(Show&&!bBoardHeld)
  {
   if(PC->IsInputKeyDown(EKeys::LeftAlt)||PC->IsInputKeyDown(EKeys::RightAlt)){Silence();Inbox.Reset();}
   else if(PC->IsInputKeyDown(EKeys::LeftControl)||PC->IsInputKeyDown(EKeys::RightControl)){
    if(Book.IsValid()&&Notice.IsEmpty())Queue(Book->LastMessage);
   }
   else {bBoard=!bBoard;bMeter=false;}
  }
 }
 bHeld=Press;bBoardHeld=Show;
}
