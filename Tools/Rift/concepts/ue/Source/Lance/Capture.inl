// Deterministic offline capture, independent of viewport or GPU frame rate.
bool Film=FParse::Param(FCommandLine::Get(),TEXT("LanceFilm"));
bool Mechanisms=FParse::Param(FCommandLine::Get(),TEXT("Mechanisms"));
bool Reel=FParse::Param(FCommandLine::Get(),TEXT("Reel"));
int32 FrameNumber=0;
int32 Warmup=22;
bool Pending=false;
void* VideoPipe=nullptr;
FProcHandle Encoder;
FDelegateHandle Hook;
static constexpr int32 FilmRate=30;
void FilmFrame(int32 W,int32 H,const TArray<FColor>& Pixels){
 if(!Pending)return;
 Pending=false;
 if(!VideoPipe){
  void* Reader=nullptr;
  if(!FPlatformProcess::CreatePipe(Reader,VideoPipe,true))UE_LOG(LogTemp,Fatal,TEXT("Could not open video pipe"));
  FString Output=FPaths::ProjectSavedDir()/(Mechanisms?TEXT("Lance-Motion.mp4"):Reel?TEXT("Lance-Cut.mp4"):TEXT("Lance.mp4"));
  FString Flags=FString::Printf(TEXT("-loglevel error -nostats -y -f rawvideo -pix_fmt bgra -s %dx%d -r %d -i pipe:0 -an -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v h264_nvenc -preset p4 -rc vbr -cq 17 -b:v 0 -movflags +faststart \"%s\""),W,H,FilmRate,*Output);
  Encoder=FPlatformProcess::CreateProc(TEXT("C:/Program Files/Tracktion/Waveform 13/ffmpeg.exe"),*Flags,false,true,true,nullptr,0,nullptr,nullptr,Reader);
  FPlatformProcess::ClosePipe(Reader,nullptr);
  if(!Encoder.IsValid()) UE_LOG(LogTemp,Fatal,TEXT("Encoder unavailable"));
  UE_LOG(LogTemp,Display,TEXT("Rendering Lance at %d x %d"),W,H);
 }
 const uint8* P=reinterpret_cast<const uint8*>(Pixels.GetData());
 int32 Left=Pixels.Num()*4;
 while(Left>0){
  int32 Sent=0;
  if(!FPlatformProcess::WritePipe(VideoPipe,P,Left,&Sent)||Sent<1){
   UE_LOG(LogTemp,Error,TEXT("Encoder stopped at frame %d"),FrameNumber);
   FPlatformMisc::RequestExit(false);return;
  }
  P+=Sent; Left-=Sent;
 }
 if(++FrameNumber%300==0)UE_LOG(LogTemp,Display,TEXT("Lance encoded frame %d"),FrameNumber);
}
void Shoot(){
 if(Pending)return;
 if(!Hook.IsValid())Hook=UGameViewportClient::OnScreenshotCaptured().AddRaw(this,&FLanceRuntime::FilmFrame);
 PilotHUD=false;
 const int32 Total=(Mechanisms?136:Reel?48:252)*FilmRate;
 if(FrameNumber>=Total){
  UGameViewportClient::OnScreenshotCaptured().Remove(Hook);Hook.Reset();
  FPlatformProcess::ClosePipe(nullptr,VideoPipe);VideoPipe=nullptr;
  FPlatformProcess::WaitForProc(Encoder);
  int32 Code=-1;FPlatformProcess::GetProcReturnCode(Encoder,&Code);
  UE_LOG(LogTemp,Display,TEXT("Lance film complete %d frames, encoder exit %d"),FrameNumber,Code);
  FPlatformProcess::CloseProc(Encoder);
  FPlatformMisc::RequestExit(false);return;
 }
 const float T=float(FrameNumber)/FilmRate;
 if(Mechanisms){
  // Every take runs one second per second, including the deceleration.
  struct Take { int32 Duration,Start,Lens; float Yaw,Tilt,Zoom,Pan; };
  static constexpr Take Details[]={
   {16,5,10,.36f,.133f,1.f,.12f},
   {16,27,10,.48f,.096f,1.f,-.12f},
   {15,50,10,.29f,.109f,1.f,.15f},
   {20,71,10,.51f,.107f,1.f,-.193f},
   {4,91,6,3.35f,.29f,.98f,-.29f},
   {21,100,10,.32f,.147f,1.f,.34f},
   {4,121,6,3.35f,.26f,.89f,-.37f},
   {6,136,2,.4f,.18f,.8f,.27f},
   {4,145,11,.32f,1.48f,.92f,.37f},
   {8,180,3,2.07f,.13f,.897f,.42f},
   {6,198,11,.28f,1.46f,.91f,.46f},
   {16,230,4,.19f,.22f,.984f,.23f}
  };
  int32 Begin=0;
  for(const Take& Cut:Details){
   if(T<Begin+Cut.Duration){
    TimeSec=Cut.Start+(T-Begin);PilotLens=Cut.Lens;
    PilotYaw=Cut.Yaw+Cut.Pan*PilotEase(T-Begin,0,Cut.Duration);
    PilotPitch=Cut.Tilt;PilotZoom=Cut.Zoom;
    break;
   }
   Begin+=Cut.Duration;
  }
 }else if(Reel){
  // Source time in seconds. Straight cuts at mechanical hand-offs.
  struct Shot { float End,From,To; int32 Lens; float Yaw,Tilt,Zoom,Pan; };
  static constexpr Shot Cuts[]={
   {1.5f,0,5,0,.26f,.53f,1.10f,.13f},
   {5.3f,5,21,10,.36f,.132f,1.f,.12f},
   {8.6f,27,43,10,.48f,.093f,1.f,-.12f},
   {11.7f,50,61,10,.28f,.108f,1.f,.158f},
   {13.8f,61,65,9,.28f,.19f,1.4f,0.f},
   {16.5f,71,95,10,.51f,.103f,1.f,-.193f},
   {19.6f,100,125,10,.28f,.149f,1.f,.32f},
   {21.2f,126,130.5f,1,.39f,1.32f,.46f,.27f},
   {24.8f,130.5f,150.1f,2,.48f,.20f,1.03f,.38f},
   {27.8f,146.45f,151.8f,7,1.10f,.19f,.92f,-.49f},
   {29.5f,151.8f,165.93f,11,.36f,1.42f,.96f,.37f},
   {32.2f,170,197.4f,3,2.21f,.16f,.97f,.59f},
   {33.45f,197.4f,205.8f,11,.31f,1.48f,.93f,.36f},
   {34.65f,202,206,6,3.35f,.29f,.96f,-.39f},
   {37.5f,207,221,0,.12f,.12f,.91f,.29f},
   {39.8f,221,233.5f,4,-.61f,.28f,1.035f,.64f},
   {43,233.5f,241.5f,4,.03f,.25f,1.035f,.43f},
   {46,241.5f,246.3f,4,.46f,.25f,.974f,.28f},
   {48,246.3f,252,0,.9f,.17f,1.f,.12f}
  };
  float Begin=0;
  for(const Shot& Cut:Cuts){
   if(T<Cut.End){
    const float U=(T-Begin)/(Cut.End-Begin);
    TimeSec=FMath::Lerp(Cut.From,Cut.To,U);
    PilotLens=Cut.Lens; PilotYaw=Cut.Yaw+Cut.Pan*U; PilotPitch=Cut.Tilt; PilotZoom=Cut.Zoom;
    break;
   }
   Begin=Cut.End;
  }
 }else{
  TimeSec=T;PilotLens=0;PilotYaw=.52f;PilotPitch=.19f;PilotZoom=1.f;
 }
 PilotStage=1;while(PilotStage<8&&TimeSec>PilotEnd(PilotStage))++PilotStage;
 if(Warmup-->0)return;
 Pending=true;
 FScreenshotRequest::RequestScreenshot(false);
}
