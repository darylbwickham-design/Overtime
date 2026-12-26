#include "Works.h"
#include "RopeBase.h"
#include "Audio.h"
#include "AkAudioEvent.h"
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
#include "UI/Message/FGAudioMessage.h"
#include "UI/Message/FGMessageSender.h"
#include "Narrative/FGMessage.h"

namespace HWSpeech
{
 struct FLine{const TCHAR* Name;const TCHAR* Caption;float Duration;};
 const FLine Table[]={
 #include "WorksVoice.inl"
 #include "ExpeditionVoice.inl"
 };
 const FLine* Find(const FString& Key)
 {
  for(auto& Line:Table)if(Key==Line.Name)return &Line;
  return nullptr;
 }
 float Volume()
 {
  auto Settings=UFGGameUserSettings::GetOptionInterface();
  // Matched to the landing VO through the game mixer. Preserve a true zero.
  constexpr float Trim=1.70f;
  if(!Settings)return Trim;
  auto Value=[&Settings](const TCHAR* Key){return FMath::Clamp(Settings->GetOptionValueTyped<float>(Key,1.f),0.f,1.f);};
  return Trim*Value(TEXT("RTPC.Menu_Volume_Master"))*Value(TEXT("RTPC.Menu_Volume_Dialogue"));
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
    Info.SampleDataSize%2)return nullptr;
  // Steam intercom masters include a one-second reverb tail. Dry masters
  // remain valid for editor builds.
  const float Seconds=Info.SampleDataSize/48000.f;
  const float Tail=Seconds-Line.Duration;
  if(FMath::Abs(Tail)>.005f&&FMath::Abs(Tail-1.f)>.005f)return nullptr;
  auto* Wave=NewObject<USoundWaveProcedural>(GetTransientPackage(),NAME_None,RF_Transient);
  Wave->SetSampleRate(24000);Wave->NumChannels=1;Wave->Duration=Seconds;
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
void UHighwaterWorld::UnlockChime()
{
 auto* W=GetWorld();
 if(!W||W->GetNetMode()==NM_DedicatedServer||FParse::Param(FCommandLine::Get(),TEXT("nosound"))||FParse::Param(FCommandLine::Get(),TEXT("HighwaterCheck")))return;
 // Let the game's own upgrade event handle routing and volume.
 auto* Lead=LoadObject<UAkAudioEvent>(nullptr,TEXT("/Game/WwiseAudio/Events/Interface/UpgradeVisuals/Play_UI_UnlockUpgradeJuice_Lead.Play_UI_UnlockUpgradeJuice_Lead"));
 if(Lead&&Lead->PostAmbient(nullptr,nullptr,nullptr,AkCallbackType{},nullptr)!=AK_INVALID_PLAYING_ID){
  UE_LOG(LogHighwater,Display,TEXT("Outpost milestone: native upgrade lead"));
 }else UE_LOG(LogHighwater,Warning,TEXT("Could not play native upgrade lead"));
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
 if(NativeRadioMessage){
  auto* PC=Cast<AFGPlayerController>(GetWorld()->GetFirstPlayerController());
  auto* UI=PC?PC->GetGameUI():nullptr;
  auto* Widget=UI?UI->GetActiveAudioMessage():nullptr;
  if(Widget&&Widget->GetMessage()==NativeRadioMessage)Widget->CancelPlayback();
  NativeRadioMessage=nullptr;
 }
 Radio=nullptr;bInterrupted=false;Notice.Reset();NoticeEnds=0;
}
void UHighwaterWorld::Dispatch()
{
 if(Notice.IsEmpty()&&Inbox.IsEmpty()&&!NativeRadioMessage)return;
 if(UFGLocalSettings::Get()->mNoNarrativeMessages){Silence();Inbox.Reset();return;}
 auto* W=GetWorld();
 auto* Controller=Cast<AFGPlayerController>(W->GetFirstPlayerController());
 auto* UI=Controller?Controller->GetGameUI():nullptr;
 double Clock=W->GetTimeSeconds();
 if(NativeRadioMessage){
  auto* Widget=UI?UI->GetActiveAudioMessage():nullptr;
  if(Widget&&Widget->GetMessage()==NativeRadioMessage&&Clock<NativeRadioDeadline){
   if(IsValid(Radio)&&!bNativeRadioStarted&&!Widget->GetCurrentSubtitle().Subtitle.IsEmpty()){
    bNativeRadioStarted=true;
    Radio->Play();
    NativeRadioDeadline=Clock+NativeRadioDuration;
    UE_LOG(LogHighwater,Display,TEXT("Native ADA probe: subtitle and Exp34 playback started"));
   }
   return;
  }
  if(!bNativeRadioStarted){
   bNativeRadioUnavailable=true;
   Inbox.Insert(TEXT("Exp34"),0);
   UE_LOG(LogHighwater,Warning,TEXT("Native ADA probe: subtitle did not start, returning to existing playback"));
  }else UE_LOG(LogHighwater,Display,TEXT("Native ADA probe: message ended"));
  Silence();
 }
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
 if(UI&&!bNativeRadioUnavailable&&Cue==TEXT("Exp34")&&FParse::Param(FCommandLine::Get(),TEXT("HWNativeAdaProbe"))){
  auto* Sender=LoadClass<UFGMessageSender>(nullptr,TEXT("/Game/FactoryGame/Interface/UI/Message/Sender/Sender_ADA.Sender_ADA_C"));
  auto* Wave=Sender?HWSpeech::Read(*Script):nullptr;
  if(Wave&&(Radio=UGameplayStatics::CreateSound2D(Controller,Wave))){
   Radio->SetVolumeMultiplier(HWSpeech::Volume()/1.70f);
   NativeRadioMessage=NewObject<UFGMessage>(this);
   NativeRadioMessage->mTitle=FText::FromString(TEXT("Outpost kit recovered"));
   NativeRadioMessage->mMessage=FText::FromString(Script->Caption);
   NativeRadioMessage->mSenderClass=Sender;
   NativeRadioMessage->mIsLegacyMessage=true;
   auto& Subtitle=NativeRadioMessage->mSubtitles.Emplace_GetRef(NativeRadioMessage->mMessage,Sender);
   Subtitle.TimeOnScreen=Wave->Duration;
   NativeRadioMessage->mDialogueData.AddDefaulted_GetRef().MessageSubtitles.Add(Subtitle);
   NativeRadioDeadline=Clock+Wave->Duration+5.;
   NativeRadioDuration=Wave->Duration;
   bNativeRadioStarted=false;
   UI->PlayAudioMessage(NativeRadioMessage);
   UE_LOG(LogHighwater,Display,TEXT("Native ADA probe: submitted Exp34"));
   return;
  }
  UE_LOG(LogHighwater,Warning,TEXT("Native ADA probe: missing sender or recording"));
 }
 Notice=TEXT("ADA   /   HIGHWATER\n")+FString(Script->Caption);
 NoticeDuration=Script->Duration+.55;
 NoticeEnds=Clock+NoticeDuration;
 if(FParse::Param(FCommandLine::Get(),TEXT("nosound"))||FParse::Param(FCommandLine::Get(),TEXT("HighwaterCheck")))return;
 if(auto* Wave=HWSpeech::Read(*Script))
 {
  NoticeDuration=Wave->Duration+.55;NoticeEnds=Clock+NoticeDuration;
  Radio=UGameplayStatics::CreateSound2D(Controller,Wave);
  if(Radio){Radio->SetVolumeMultiplier(HWSpeech::Volume());Radio->Play();
   UE_LOG(LogHighwater,Display,TEXT("ADA playback %s gain=%.2f"),*Cue,HWSpeech::Volume());}
 }else UE_LOG(LogHighwater,Warning,TEXT("Missing or invalid ADA recording %s"),*Cue);
}
void UHighwaterWorld::PollKeys()
{
 auto* PC=GetWorld()->GetFirstPlayerController();if(!PC||!PC->IsLocalController())return;
 HWRope::Poll(PC);
 PollSite(PC);
 PollWorkshop(PC);
 const bool Press=PC->IsInputKeyDown(EKeys::F7),Show=PC->IsInputKeyDown(EKeys::F8);
 if(!PC->bShowMouseCursor)
 {
  if(Press&&!bHeld){RefreshStudies();if(Known&1){bMeter=!bMeter;bBoard=false;}}
  if(Show&&!bBoardHeld)
  {
   if(PC->IsInputKeyDown(EKeys::LeftShift)||PC->IsInputKeyDown(EKeys::RightShift)){
    if(ActiveDesk==1){DeskOpen=true;bBoard=false;bMeter=false;BrowseSite=true;SiteRefresh=0;}
    else {bBoard=true;bMeter=false;SiteRefresh=0;}
   }
   else if(PC->IsInputKeyDown(EKeys::LeftAlt)||PC->IsInputKeyDown(EKeys::RightAlt)){Silence();Inbox.Reset();}
   else if(PC->IsInputKeyDown(EKeys::LeftControl)||PC->IsInputKeyDown(EKeys::RightControl)){
    if(Book.IsValid()&&Notice.IsEmpty())Queue(Book->LastMessage);
   }
   else if(ActiveDesk){DeskOpen=!DeskOpen;bBoard=false;bMeter=false;SideOrder=nullptr;SiteRefresh=0;}
   else {bBoard=!bBoard;bMeter=false;SideOrder=nullptr;SiteRefresh=0;}
  }
 }
 bHeld=Press;bBoardHeld=Show;
}
