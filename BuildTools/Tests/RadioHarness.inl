// No audio device, game process or native UI is accessed by these tests.
namespace RadioTest {
struct FString:std::string {
 using std::string::string;
 FString(const std::string& value):std::string(value){}
 bool IsEmpty() const{return empty();}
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
 static Sound* CreateSound2D(AFGPlayerController* pc,Clip*){return &pc->component;}
};
struct Saved {
 FString LastMessage;
 bool bLandingAnnounced=false,bKitAnnounced=false;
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
 auto GetWorld(){return this;}
 double GetTimeSeconds(){return elapsed;}
 AFGPlayerController* GetFirstPlayerController(){assert(!bIsTearingDown);return &pc;}
 void Silence();
 void Dispatch();
};
#include "RadioMethods.inl"
void Test(){
 UHighwaterWorld early;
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
 early.Dispatch();
 assert(flags.bKitAnnounced&&early.pc.component.starts==2&&!ui.submitted);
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
