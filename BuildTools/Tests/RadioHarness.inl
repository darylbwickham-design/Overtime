// No audio device, game process or native UI is accessed by these tests.
namespace RadioTest {
struct FString:std::string {
 using std::string::string;
 FString(const std::string& value):std::string(value){}
 bool IsEmpty() const{return empty();}
 bool StartsWith(const char* prefix) const{return starts_with(prefix);}
 bool Contains(const char* part) const{return find(part)!=npos;}
 void Reset(){clear();}
};
template<class T> struct Ptr {
 T* value=nullptr;
 T* Get() const{return value;}
 T* operator->() const{return value;}
 operator T*() const{return value;}
 bool IsValid() const{return value!=nullptr;}
 T* operator=(T* target){return value=target;}
};
template<class T> bool IsValid(Ptr<T> value){return value.IsValid();}
using ::IsValid;
template<class T> T* GetMutableDefault(){static T value;return &value;}
template<class T> struct List:TArray<T> {
 void Reset(){this->clear();}
 void Insert(T value,int i){this->insert(this->begin()+i,value);}
 void RemoveAt(int i){this->erase(this->begin()+i);}
 T& AddDefaulted_GetRef(){return this->emplace_back();}
 template<class... Args>T& Emplace_GetRef(Args... args){return this->emplace_back(args...);}
};
struct UFGLocalSettings{
 bool mNoNarrativeMessages=false;
 static auto Get(){return GetMutableDefault<UFGLocalSettings>();}
};
struct FCommandLine{static int Get(){return 0;}};
struct FParse {
 static inline bool probe=false;
 static bool Param(int,const FString& flag){return probe&&flag=="HWNativeAdaProbe";}
};
struct Clip{float Duration=9.36f;};
namespace HWSpeech{
 struct Line{const char* Caption;float Duration;};
 const Line* Find(const FString& key){
  static Line x{"Landing",8.698f},y{"Kit",9.36f};
  if(key=="Exp33")return &x;
  if(key=="Exp34")return &y;
  return nullptr;
 }
 float Volume(){return 1.;}
 Clip* Read(const Line& line){static Clip wave;wave.Duration=line.Duration;return &wave;}
}
struct Sound {
 bool paused=false;
 int starts=0,stops=0;
 void SetVolumeMultiplier(float){}
 void SetPaused(bool flag){paused=flag;}
 void Play(){++starts;}
 void Stop(){++stops;}
};
struct Caption{FString Subtitle; int* sender=nullptr; float TimeOnScreen=0;};
struct Data{List<Caption> MessageSubtitles;};
struct UHWKitMessage {
 FString mMessage="Kit";
 struct Sender{int* LoadSynchronous(){static int id;return &id;}}mSenderClass;
 List<Caption> mSubtitles;
 List<Data> mDialogueData;
};
struct Widget {
 UHWKitMessage* message=nullptr;
 int cancelled=0;
 Caption caption;
 auto GetMessage(){return message;}
 Caption GetCurrentSubtitle(){return caption;}
 void CancelPlayback(){++cancelled;message=nullptr;}
};
struct UIState {
 bool mPendingInterruptMessage=false;
 List<int> mMessageQueue;
 Widget active;
 int submissions=0;
 UHWKitMessage* submitted=nullptr;
 Widget* GetActiveAudioMessage(){return active.message?&active:nullptr;}
 void PlayAudioMessage(UHWKitMessage* value){submitted=value;++submissions;}
};
struct AFGPlayerController{
 bool bShowMouseCursor=false,playing=false;
 UIState* ui=nullptr;
 Sound component;
 bool IsPlayingIntroSequence(){return playing;}
 UIState* GetGameUI(){return ui;}
};
struct UGameplayStatics{
 static inline bool paused=false;
 template<class T> static bool IsGamePaused(T*){return paused;}
 static Sound* CreateSound2D(AFGPlayerController* pc,Clip*){return &pc->component;}
};
using int16=short;
struct Speaker {
 FString name;
 const Speaker& ToSoftObjectPath()const{return *this;}
 FString GetAssetName()const{return name;}
 FString GetName()const{return name;}
};
struct Subtitle { Ptr<Speaker> SenderClass; };
struct Dialogue { std::vector<Subtitle> MessageSubtitles; };
struct UFGMessage {
 FString path;
 FString GetPathName()const{return path;}
 Speaker mSenderClass;
 std::vector<Subtitle> mSubtitles;
 std::vector<Dialogue> mDialogueData;
 struct Event{bool empty=true;bool IsNull()const{return empty;}}mAudioEvent;
};
#include "VoiceRules.inl"
void TestVoiceRules(){
 Speaker ada{"Sender_ADA_C"},alien{"Sender_Aliens_C"},ceo{"Sender_CEO_C"};
 const FString game="/Game/FactoryGame/Narrative/";
 assert(!ReplaceVanillaVoice(nullptr));
 for(auto id:{"Landing","Equip","Dismantle","Scan","HUB","HUB_Upgrade2","Completed"}){
  UFGMessage step{game+"Onboarding/MSG_Onboarding_"+id};
  assert(ReplaceVanillaVoice(&step));
 }
 UFGMessage message{game+"Tier3/MSG_Tier3"};
 assert(!ReplaceVanillaVoice(&message));
 message.mAudioEvent.empty=false;
 assert(ReplaceVanillaVoice(&message));
 message.mAudioEvent.empty=true;
 message.mSubtitles.push_back({{&ada}});
 assert(ReplaceVanillaVoice(&message));
 message.mSubtitles.clear();
 message.mDialogueData.emplace_back().MessageSubtitles.push_back({{&alien}});
 assert(ReplaceVanillaVoice(&message));
 message.mSenderClass=ada;
 assert(ReplaceVanillaVoice(&message));
 message.mSenderClass=ceo;
 assert(!ReplaceVanillaVoice(&message));
 message.mDialogueData.clear();
 assert(!ReplaceVanillaVoice(&message));
 for(auto sender:{"Sender_ADA_C","Sender_ADA_Ficsmas_C","Sender_ADA_Pelevator_C","Sender_Aliens_C"}){
  message.mSenderClass.name=sender;
  assert(ReplaceVanillaVoice(&message));
 }
 message.mSenderClass=ada;
 for(auto path:{"/Script/Highwater.Default__HWKitMessage","/OtherMod/Narrative/Onboarding/Intro",
                "/Game/FactoryGame/Narrative/IntroSequence/MSG_IntroSequence",
                "/Game/FactoryGame/Narrative/OutroSequence/MSG_Outro"}){
  message.path=path;
  assert(!ReplaceVanillaVoice(&message));
 }
 assert(VoiceTrim>2.400f&&VoiceTrim<2.402f);
 int last=-32768;
 for(int i=-32768;i<=32767;++i){
  const int value=LimitVoicePeak(int16(i));
  assert(value>=last&&std::abs(value)*VoiceTrim<32767);
  if(std::abs(i)<=11500)assert(i==value);
  last=value;
 }
 std::cout<<"PASS gameplay ADA, legacy and mixed alien messages, preserved Overtime, cinematics, CEO, +3 dB trim and every PCM16 sample\n";
}
struct Saved {
 FString LastMessage;
 bool bLandingAnnounced=false,bKitAnnounced=false;
};
struct UAkComponent {
 void* world;
 bool registered=true,active=true;
 float volume=1.f;
 void* GetWorld()const{return world;}
 bool IsRegistered()const{return registered;}
 bool HasActiveEvents()const{return active;}
 void SetOutputBusVolume(float level){volume=level;}
 void Stop(){active=false;}
};
struct Pickup {
 void* world;
 UAkComponent* voice;
 UAkComponent* loop;
 void* GetWorld(){return world;}
 auto GetClass(){return this;}
};
struct FObjectPropertyBase {
 UAkComponent* Pickup::*member;
 auto GetObjectPropertyValue_InContainer(Pickup* p)const{return p->*member;}
};
template<class T>const T* FindFProperty(Pickup*,const FString& name){
 static const T voice{&Pickup::voice},loop{&Pickup::loop};
 return name=="m_MercerSphereVO"?&voice:name=="m_WeirdAlienLoop"?&loop:nullptr;
}
struct Speakers:std::vector<Ptr<Pickup>> {
 struct Iterator {
  Speakers& items;
  int index;
  explicit operator bool()const{return index<int(items.size());}
  void operator++(){++index;}
  auto& operator*(){return items[index];}
  void RemoveCurrent(){items.erase(items.begin()+index);--index;}
 };
 Iterator CreateIterator(){return {*this,0};}
};
struct UHighwaterWorld {
 AFGPlayerController pc;
 bool bIsTearingDown=false;
 double elapsed=0;
 Ptr<Saved> Book;
 Ptr<Sound> Radio;
 Ptr<UHWKitMessage> NativeRadioMessage;
 double NativeRadioDeadline=0,NativeRadioDuration=0,NoticeEnds=0,NoticeDuration=0,InterruptedAt=0;
 bool bNativeRadioStarted=false,bNativeRadioUnavailable=false,bInterrupted=false;
 FString Notice;
 List<FString> Inbox;
 Speakers ProximitySpeakers;
 void SilenceProximityVoices();
 auto GetWorld(){return this;}
 double GetTimeSeconds(){return elapsed;}
 AFGPlayerController* GetFirstPlayerController(){assert(!bIsTearingDown);return &pc;}
 void Silence();
 void Dispatch();
};
#include "RadioMethods.inl"
void Test(){
 TestVoiceRules();
 UHighwaterWorld early;
 UAkComponent ambient{&early},voice{&early},foreign{nullptr},inactive{&early,false};
 Pickup target{&early,&voice,&ambient},shared{&early,&ambient,&ambient};
 Pickup stale{nullptr,&ambient,nullptr},unloaded{&early,&inactive,nullptr},other{&early,&foreign,nullptr};
 for(Pickup* p:{&target,&shared,&stale,&unloaded,&other})early.ProximitySpeakers.push_back({p});
 early.ProximitySpeakers.push_back({});
 early.SilenceProximityVoices();
 assert(!voice.active&&voice.volume==0&&ambient.active&&ambient.volume==1.f);
 assert(foreign.active&&inactive.active&&early.ProximitySpeakers.size()==4);
 std::cout<<"PASS distinct proximity speaker stopped, ambient loop, unregistered and foreign emitters preserved, stale pickups removed\n";
 UIState ui;
 Saved flags;
 early.Book=&flags;
 early.Inbox.Add("Exp33");
 early.Dispatch();
 early.pc.ui=&ui;
 early.pc.playing=true;
 early.Dispatch();
 early.pc.playing=false;
 ui.mPendingInterruptMessage=true;
 early.Dispatch();
 ui.mPendingInterruptMessage=false;
 ui.mMessageQueue.Add(1);
 early.Dispatch();
 assert(!flags.bLandingAnnounced&&early.pc.component.starts==0);
 ui.mMessageQueue.Reset();
 early.Dispatch();
 assert(flags.bLandingAnnounced&&flags.LastMessage=="Exp33"&&early.pc.component.starts==1);
 const auto due=early.NoticeEnds;
 early.elapsed=3.;
 ui.mPendingInterruptMessage=true;
 early.Dispatch();
 assert(early.pc.component.paused);
 early.elapsed=5.;
 ui.mPendingInterruptMessage=false;
 early.Dispatch();
 assert(!early.pc.component.paused&&early.NoticeEnds==due+2.);
 early.Inbox.Add("Exp34");
 early.Dispatch();
 assert(!flags.bKitAnnounced);
 early.elapsed=early.NoticeEnds;
 early.pc.bShowMouseCursor=true;
 UGameplayStatics::paused=true;
 early.Dispatch();
 assert(!flags.bKitAnnounced);
 UGameplayStatics::paused=false;
 early.Dispatch();
 assert(flags.bKitAnnounced&&early.pc.component.starts==2&&!ui.submitted);
 early.pc.bShowMouseCursor=false;
 early.Silence();
 FParse::probe=true;
 for(int mode=0;mode<4;++mode){
  UHighwaterWorld test;
  UIState native;
  test.pc.ui=&native;
  test.Inbox.Add("Exp34");
  test.Dispatch();
  assert(native.submissions==1&&native.submitted==GetMutableDefault<UHWKitMessage>());
  assert(native.submitted->mSubtitles.Num()==1&&native.submitted->mDialogueData.Num()==1);
  test.elapsed=1.;
  test.Dispatch();
  assert(test.pc.component.starts==0&&!test.bNativeRadioUnavailable);
  if(mode==0){
   test.elapsed=test.NativeRadioDeadline;
   test.Dispatch();
   assert(test.bNativeRadioUnavailable&&test.pc.component.starts==1&&!test.Notice.IsEmpty());
   assert(native.submissions==1&&!test.NativeRadioMessage);
   continue;
  }
  native.active.message=native.submitted;
  test.Dispatch();
  assert(test.pc.component.starts==0);
  native.active.caption.Subtitle="Kit";
  test.Dispatch();
  test.Dispatch();
  assert(test.pc.component.starts==1&&test.bNativeRadioStarted);
  if(mode==1){
   test.elapsed=test.NativeRadioDeadline;
   test.Dispatch();
   assert(native.active.cancelled==1);
  }else{
   UHWKitMessage other;
   if(mode==2)native.active.message=&other;
   if(mode==3)test.bIsTearingDown=true;
   test.Silence();
   assert(native.active.cancelled==0);
  }
  test.Silence();
  assert(test.pc.component.stops==1&&!test.Radio&&!test.NativeRadioMessage);
 }
 FParse::probe=false;
 UFGLocalSettings::Get()->mNoNarrativeMessages=true;
 early.Inbox.Add("Exp33");
 early.Dispatch();
 assert(early.Inbox.IsEmpty()&&early.pc.component.starts==2);
 UFGLocalSettings::Get()->mNoNarrativeMessages=false;
 std::cout<<"PASS radio and native cue arbitration, pause/resume, subtitle wait, timeout fallback, cancellation ownership, disabled narrative and teardown\n";
}
}
