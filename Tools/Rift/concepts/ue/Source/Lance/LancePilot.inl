// Included inside FLanceRuntime. Distances in the lens table are metres.
// TimeSec is authoritative for both the shaft and the camera choreography.
TWeakObjectPtr<ACameraActor> PilotEye;
int32 PilotStage=8, PilotLens=0, PilotDir=1;
bool PilotRun=false, PilotAuto=false, PilotHUD=true;
float PilotRate=1.f, PilotYaw=.52f, PilotPitch=.19f, PilotZoom=1.f;

static float PilotEnd(int32 Index)
{
    static constexpr float Ends[]={0,22,44,66,96,126,166,206,252};
    return Ends[FMath::Clamp(Index,0,8)];
}

static float PilotEase(float V,float A,float B)
{
    const float K=FMath::Clamp((V-A)/(B-A),0.f,1.f);
    return K*K*(3.f-2.f*K);
}

void PilotView(int32 Index)
{
    static constexpr float Azimuth[]={.52f,.42f,.48f,2.57f,.34f,-1.67f,3.11f,.80f,-.153f,.254f,.42f,.72f};
    static constexpr float Altitude[]={.19f,.23f,.11f,.11f,.23f,.235f,.29f,.2f,1.03f,.34f,.115f,1.367f};
    PilotLens=FMath::Clamp(Index,0,11);
    PilotYaw=Azimuth[PilotLens];
    PilotPitch=Altitude[PilotLens];
    PilotZoom=1.f;
}

void InitPilot()
{
    UWorld* World=GetWorld();
    APlayerController* PC=World ? World->GetFirstPlayerController() : nullptr;
    if (!PC) return;
    ACameraActor* Eye=PilotEye.Get();
    if (!Eye)
    {
        Eye=World->SpawnActor<ACameraActor>();
        if (!Eye) return;
        PilotEye=Eye;
        UCameraComponent* Optics=Eye->GetCameraComponent();
        Optics->bConstrainAspectRatio=false;
        Optics->bOverrideAspectRatioAxisConstraint=true;
        Optics->AspectRatioAxisConstraint=AspectRatio_MaintainXFOV;
    }
    PC->bShowMouseCursor=false;
    FInputModeGameOnly Input;
    Input.SetConsumeCaptureMouseDown(false);
    PC->SetInputMode(Input);
    FramePilot();
    PC->SetViewTarget(Eye);
}

void Seek(int32 Index,float Fraction,int32 LensIndex)
{
    PilotStage=FMath::Clamp(Index,0,8);
    TimeSec=FMath::Lerp(PilotEnd(PilotStage-1),PilotEnd(PilotStage),FMath::Clamp(Fraction,0.f,1.f));
    PilotRun=PilotAuto=false;
    PilotDir=1;
    PilotView(LensIndex);
    FramePilot();
}

void PilotStep(int32 Direction)
{
    PilotAuto=false;
    PilotDir=Direction;
    if (Direction>0 && TimeSec>=PilotEnd(PilotStage))
    {
        if (PilotStage>=8) { PilotRun=false; return; }
        ++PilotStage;
    }
    if (Direction<0 && TimeSec<=PilotEnd(PilotStage-1))
        PilotStage=FMath::Max(0,PilotStage-1);
    PilotRun=PilotStage>0;
}

void Pilot(float Dt)
{
    UWorld* World=GetWorld();
    APlayerController* PC=World ? World->GetFirstPlayerController() : nullptr;
    if (!PC) return;
    if (!PilotEye.IsValid()) InitPilot();
    const auto Tap=[PC](const FKey& K){return PC->WasInputKeyJustPressed(K);};
    if (Tap(EKeys::H)) PilotHUD=!PilotHUD;
    if (Tap(EKeys::F10))
    {
        Seek(1,0.f,0);
        PilotRun=PilotAuto=true;
    }
    else if (Tap(EKeys::Home)) Seek(0,0.f,0);
    else if (Tap(EKeys::Insert))
    {
        Seek(FMath::Max(1,PilotStage),0.f,PilotLens);
        PilotRun=true;
    }
    else if (Tap(EKeys::PageUp)) PilotStep(1);
    else if (Tap(EKeys::PageDown)) PilotStep(-1);
    else if (Tap(EKeys::SpaceBar))
    {
        if (PilotRun) PilotRun=false;
        else if (TimeSec>=252.f && PilotDir>0)
        {
            Seek(8,0.f,PilotLens);
            PilotRun=true;
        }
        else if (PilotAuto) PilotRun=true;
        else if (PilotStage && TimeSec>PilotEnd(PilotStage-1) && TimeSec<PilotEnd(PilotStage))
            PilotRun=true;
        else PilotStep(1);
    }
    if (Tap(EKeys::One)) PilotView(0);
    if (Tap(EKeys::Two)) PilotView(7);
    if (Tap(EKeys::Three)) PilotView(8);
    if (Tap(EKeys::Four)) PilotView(1);
    if (Tap(EKeys::Five)) PilotView(2);
    if (Tap(EKeys::Six)) PilotView(3);
    if (Tap(EKeys::Seven)) PilotView(9);
    if (Tap(EKeys::Eight)) PilotView(10);
    if (Tap(EKeys::D)) PilotView(6);
    if (Tap(EKeys::Left)||Tap(EKeys::Right)){
        PilotRun=PilotAuto=false;
        TimeSec=FMath::Clamp(TimeSec+(Tap(EKeys::Left)?-.1f:.1f),0.f,252.f);
        PilotStage=1;while(PilotStage<8&&TimeSec>PilotEnd(PilotStage))++PilotStage;
    }
    if (Tap(EKeys::C)) PilotView(5);
    if (Tap(EKeys::B)) PilotView(11);
    if (Tap(EKeys::M)) PilotView(4);
    if (Tap(EKeys::Equals) || Tap(EKeys::Add)) PilotRate=FMath::Min(8.f,PilotRate*2.f);
    if (Tap(EKeys::Hyphen) || Tap(EKeys::Subtract)) PilotRate=FMath::Max(.125f,PilotRate*.5f);
    if (PC->IsInputKeyDown(EKeys::LeftMouseButton))
    {
        float X=0.f,Y=0.f;
        PC->GetInputMouseDelta(X,Y);
        PilotYaw=FMath::UnwindRadians(PilotYaw-X*.005f);
        PilotPitch=FMath::Clamp(PilotPitch-Y*.004f,.015f,1.448f);
    }
    if (Tap(EKeys::MouseScrollUp)) PilotZoom=FMath::Max(.06f,PilotZoom*.855f);
    if (Tap(EKeys::MouseScrollDown)) PilotZoom=FMath::Min(3.5f,PilotZoom/.855f);
    if (!PilotRun) return;
    TimeSec+=PilotDir*PilotRate*FMath::Max(0.f,Dt);
    if (PilotAuto && PilotDir>0)
        while (PilotStage<8 && TimeSec>=PilotEnd(PilotStage)) ++PilotStage;
    if (PilotDir>0 && TimeSec>=PilotEnd(PilotStage))
    {
        TimeSec=PilotEnd(PilotStage);
        PilotRun=PilotAuto=false;
    }
    else if (PilotDir<0 && TimeSec<=PilotEnd(PilotStage-1))
    {
        TimeSec=PilotEnd(PilotStage-1);
        PilotStage=FMath::Max(0,PilotStage-1);
        PilotRun=false;
        PilotDir=1;
    }
}

// Called after the pose is applied. Follow the measured gear or socket
// centre, including the first frame of a seek and a backwards pass.
void FramePilot()
{
    ACameraActor* Eye=PilotEye.Get();
    if (!Eye) return;
    APlayerController* PC=GetWorld()->GetFirstPlayerController();
    if (!PC) return;
    int32 W=0,H=0;
    PC->GetViewportSize(W,H);
    const float Aspect=(W>0 && H>0) ? float(W)/float(H) : 16.f/9.f;
    const int32 I=PilotStage, J=FMath::Max(I-1,0);
    // Four seconds of hatch release belong to the preceding framing.
    // The final six seconds of the firing sequence hold the last shot.
    const float U=I ? FMath::Clamp((TimeSec-PilotEnd(J)-4.f)/(I==8 ? 36.f : PilotEnd(I)-PilotEnd(J)-4.f),0.f,1.f) : 0.f;
    const float Phase=J+U;
    static constexpr float Finish[]={1.f,.25f,.45f,.55f,.49f,.42f,.33f,.2f,.79f};
    static constexpr float Centre[]={4.f,3.f,3.6f,5.f,8.f,17.f,48.f,74.f,112.f};
    static constexpr float Vertical[]={86,19,21,26,35,58,155,218,307};
    static constexpr float Width[]={113,27,29,33,36,49,99,112,137};
    const float Travel=PilotEase(U,0.f,Finish[I]);
    float Span=FMath::Max(FMath::Lerp(Vertical[J],Vertical[I],Travel),FMath::Lerp(Width[J],Width[I],Travel)/Aspect);
    float Z=FMath::Lerp(Centre[J],Centre[I],Travel);
    float Tilt=PilotPitch, ViewYaw=PilotYaw;
    float Safe=78.f;
    FVector Target(0,0,0);
    // The inspection camera follows the active mechanism at each hand-off.
    const int32 Lens=PilotLens==10 && I>=6 ? I-4 : PilotLens;
    switch (Lens)
    {
    case 1:
        Z=FMath::Min(17.f,Z); Span=FMath::Max(21.f/Aspect,2.8f*Z+7.f); break;
    case 2:
        Z=FMath::Lerp(34.f,65.f,PilotEase(Phase,5.f,5.46f)); Span=FMath::Max(98.f,45.f/Aspect); break;
    case 3:
        Z=FMath::Lerp(96.f,122.f,PilotEase(Phase,6.f,6.20f)); Span=FMath::Max(78.f,58.f/Aspect); break;
    case 4:
    {
        const float Collar=PilotEase(Phase,7.03f,7.39f);
        const float Fork=PilotEase(Phase,7.585f,7.795f);
        Z=FMath::Min(Z*2.f,148.f)+15.f*Collar+23.f*Fork;
        Span=FMath::Max(63.f+36.f*Fork,57.f/Aspect);
        Safe=115.f;
        break;
    }
    case 5:
    {
        const float Service=PilotEase(Phase,1.52f,4.6f)*(1.f-PilotEase(Phase,5.f,5.96f));
        Target=FVector(-1090,330,0); Z=7.5f+6.3f*Service;
        Span=FMath::Max(18.f+14.f*Service,17.f/Aspect); Safe=24.f;
        break;
    }
    case 6:
        Target=Point(TEXT("Socket3")); Z=0.f; Span=FMath::Max(15.f,18.f/Aspect); Safe=10.f; break;
    case 7:
    {
        const int32 Lift=FMath::Clamp(I-4,0,4);
        const int32 Prev=FMath::Max(0,Lift-1);
        const FVector From=Point(FString::Printf(TEXT("Lift%d"),Prev));
        const FVector To=Point(FString::Printf(TEXT("Lift%d"),Lift));
        const float Handoff=PilotEase(TimeSec-PilotEnd(J),.2f,3.85f);
        Target=From+(To-From)*Handoff+FVector(73.8,-2.2,0);
        Z=0.f; Span=FMath::Max(5.35f,8.f/Aspect); Safe=7.f;
        break;
    }
    case 8:
        Target=FVector(442.7,2091.7,0); Z=5.78f; Span=FMath::Max(8.5f,9.54f/Aspect); Safe=9.f; break;
    case 10:
    {
        // Sight through the opening in the HUB wing. Widen for the hinges
        // in flight, then close on the outer casing as the dogs seat.
        static constexpr float PinZ[]={0,2.04f,3.f,6.45f,9.42f,16.2f};
        static constexpr float FrameHeight[]={0,10.2f,13.8f,24.f,36.2f,44.f};
        const int32 Row=FMath::Clamp(I,1,5);
        const float Swing=PilotEase(U,0.f,.15f)*(1.f-PilotEase(U,.71f,.956f));
        Z=PinZ[Row]; Safe=Row<5 ? 15.3f : 45.f;
        Span=FMath::Max(FrameHeight[Row]+(Row==2 ? 4.8f:3.f)*Swing,(15.f+9.f*Swing)/Aspect);
        break;
    }
    case 11:
    {
        // View into the opening from beyond the moving leading edge.
        const float Shaft=PilotEase(Phase,5.f,5.27f);
        const float Tank=PilotEase(Phase,6.f,6.21f);
        const float Rail=PilotEase(Phase,7.f,7.45f);
        const float Rise=PilotEase(Phase,7.5f,7.82f);
        Z=FMath::Min(Z*2.f,34.f)+62.f*Shaft+52.f*Tank+29.f*Rail+24.f*Rise;
        if(Phase<5.f) Z=FMath::Min(34.f,2.f*Centre[I]);
        Span=18.f+15.f*Shaft+10.f*Tank+6.f*Rail+24.f*Rise;
        Safe=45.f+25.f*Rise;
        break;
    }
    case 9:
    {
        // Follow the optical pivot on the moving assembly. Keep watching
        // the previous socket while the next is still inside the launcher.
        for(int32 Cell=FMath::Clamp(I-1,0,7);Cell>=0;--Cell){
            const FString Name=FString::Printf(TEXT("Sphere%d"),Cell);
            if (!Anchors.Contains(Name)) continue;
            const FVector P=Point(Name);
            const float Radius=FMath::Sqrt(P.X*P.X+P.Y*P.Y);
            if (Cell && (P.Z<102.f || Radius<(Cell>=5 ? 940.f : 560.f))) continue;
            Target=P;Target.Z=FMath::Max(132.,P.Z);
            ViewYaw+=FMath::Atan2(P.X,P.Y);
            break;
        }
        Z=0.f;Span=2.15f;Safe=2.3f;break;
    }
    default:
        Tilt=FMath::Min(1.46f,Tilt+.302f*(1.f-PilotEase(Phase,3.f,6.f)));
        // Pull clear of each lift without resetting the camera at a phase boundary.
        ViewYaw+=.42f*PilotEase(Phase,.03f,2.8f)-.72f*PilotEase(Phase,3.f,5.7f)
            +.63f*PilotEase(Phase,5.8f,7.2f)-.33f*PilotEase(Phase,7.23f,7.97f);
        Z-=.032f*Span*PilotEase(Phase,4.4f,6.6f);
        break;
    }
    Target.Z+=Z*100.f;
    Span*=PilotZoom;
    // Dolly to the safe stand-off, then zoom optically. UE stores horizontal
    // FOV, whereas the framing spans above refer to the viewport height.
    // The lower rack has an outrigger behind the inspection position.
    // Widen the lens in place so zooming out cannot dolly through its skin.
    const float Limit=Lens==10 && I<5 ? 15.3f : PilotLens==7 && I<=4 ? 9.6f : (PilotLens==9 ? 5.1f : 1190.f);
    const float Distance=FMath::Clamp(Span*.5f/FMath::Tan(FMath::DegreesToRadians(16.f)),Safe,Limit);
    const float HFov=2.f*FMath::RadiansToDegrees(FMath::Atan(Aspect*.5f*Span/Distance));
    const FVector Sight(FMath::Sin(ViewYaw)*FMath::Cos(Tilt),FMath::Cos(ViewYaw)*FMath::Cos(Tilt),FMath::Sin(Tilt));
    Eye->SetActorLocationAndRotation(Target+Sight*(100.f*Distance),(-Sight).Rotation());
    Eye->GetCameraComponent()->SetFieldOfView(HFov);
}

void DrawPilot(UCanvas* Canvas)
{
    if (!PilotHUD || !Canvas || !GEngine || Canvas->SizeX<1 || Canvas->SizeY<1) return;
    UFont* Font=GEngine->GetMediumFont();
    if (!Font) return;
    static const TCHAR* Names[]={TEXT("Landing platform"),TEXT("Signal receiver"),TEXT("First coupling"),
        TEXT("Relay array"),TEXT("Load transfer"),TEXT("Induction core"),TEXT("Power tunnels"),
        TEXT("Cooling banks"),TEXT("Split-rail cannon")};
    static const TCHAR* Views[]={TEXT("Full view"),TEXT("Receiver"),TEXT("Power"),TEXT("Cooling"),
        TEXT("Muzzle"),TEXT("Crane"),TEXT("Dock"),TEXT("Lift"),TEXT("Fans"),TEXT("Mercer Sphere"),TEXT("Assembly"),TEXT("Bore")};
    const float Scale=FMath::Min(float(Canvas->SizeX)/1160.f,float(Canvas->SizeY)/635.f);
    const float Left=.5f*(Canvas->SizeX-1112.f*Scale), Top=Canvas->SizeY-103.f*Scale;
    const FLinearColor Amber(1.f,.342f,.045f), Ink(.006f,.013f,.026f,.935f);
    const FLinearColor White(.93f,.96f,1.f), Grey(.49f,.61f,.73f), Steel(.086f,.137f,.194f);
    const auto Tile=[&](float X,float Y,float W,float H,FLinearColor Color)
    {
        if (W<=0.f) return;
        FCanvasTileItem Item(FVector2D(Left+X*Scale,Top+Y*Scale),FVector2D(W*Scale,H*Scale),Color);
        Item.BlendMode=SE_BLEND_Translucent;
        Canvas->DrawItem(Item);
    };
    const auto Label=[&](float X,float Y,float Width,float Size,const FString& S,FLinearColor Color,bool Right=false)
    {
        const FVector2D Extent=Canvas->K2_TextSize(Font,S,FVector2D(1,1));
        const float R=FMath::Min(Width/FMath::Max(1.f,float(Extent.X)),Size/FMath::Max(1.f,float(Extent.Y)));
        const FVector2D Pos(Left+Scale*(X+(Right ? Width-float(Extent.X)*R : 0.f)),Top+Scale*Y);
        Canvas->K2_DrawText(Font,S,Pos,FVector2D(R*Scale,R*Scale),Color,0.f,FLinearColor::Transparent,
            FVector2D::ZeroVector,false,true,false,FLinearColor::Transparent);
    };
    Tile(0,0,1112,82,Ink);
    Tile(0,0,4,82,Amber);
    const float Elapsed=TimeSec-PilotEnd(PilotStage-1);
    const float Length=PilotEnd(PilotStage)-PilotEnd(PilotStage-1);
    for (int32 K=1;K<=8;++K)
    {
        const float Start=PilotEnd(K-1), End=PilotEnd(K);
        const float X=21.f+Start*4.25f, W=(End-Start)*4.25f-3.f;
        Tile(X,43,W,3,Steel);
        Tile(X,43,W*FMath::Clamp((TimeSec-Start)/(End-Start),0.f,1.f),3,Amber);
    }
    Label(21,22,123,17,FString::Printf(TEXT("LANCE V   /  %02d"),PilotStage),Amber);
    Label(154,22,248,23,Names[PilotStage],White);
    Label(413,22,130,17,Views[PilotLens],Grey);
    const TCHAR* State=PilotRun ? (PilotDir<0 ? TEXT("REVERSE") : (PilotAuto ? TEXT("RUN ALL") : TEXT("PLAYING"))) : TEXT("PAUSED");
    Label(540,22,228,17,FString::Printf(TEXT("%s     %gx"),State,PilotRate),PilotRun ? Amber : Grey,true);
    Label(790,22,300,18,FString::Printf(TEXT("%.1f / %.0f s      %02d:%02d / 04:12"),Elapsed,Length,
        int32(TimeSec)/60,int32(TimeSec)%60),White,true);
    Label(21,64,612,16,TEXT("F10  Run all     Space  Play / pause     PgUp / Dn  Step     Ins  Replay     Home  Start     +/-  Speed"),Grey);
    Label(649,64,441,16,TEXT("1 Full  2 Lift  3 Fans  4 Core  5 Power  6 Cooling  7 Spheres  8 Assembly  D Dock  C Crane  M Muzzle  B Bore  H Hide"),Grey,true);
}
