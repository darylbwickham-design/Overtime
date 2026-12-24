#include "Works.h"
#include "FGRecipe.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "UObject/ConstructorHelpers.h"
#include "UObject/StrongObjectPtr.h"

#include "Heading.inl"
namespace HWDriveData
{
 struct FPart {const TCHAR* Plant;const TCHAR* Key;FVector Origin;int32 Kind,Offset,Count;double Period,Up,Down,Park,Beat;bool Hardware;const TCHAR* Recipes;};
 const int16 Keys[][11]={
 #include "WorksTracks.inl"
 };
 const int16 SheetLength[]={
 #include "WorksWeb.inl"
 };
 const FPart Parts[]={
 #include "WorksMotion.inl"
 };
}
UHWDrive::UHWDrive()
{
 PrimaryComponentTick.bCanEverTick=true;
 PrimaryComponentTick.bStartWithTickEnabled=true;
 PrimaryComponentTick.bAllowTickOnDedicatedServer=false;
 PrimaryComponentTick.TickGroup=TG_PostPhysics;
 SetMobility(EComponentMobility::Movable);
 SetCollisionEnabled(ECollisionEnabled::NoCollision);
 SetGenerateOverlapEvents(false);
 SetCanEverAffectNavigation(false);
}
void UHWDrive::Fit(AActor* Plant,USceneComponent* Frame,const TCHAR* Key)
{
 for(const auto& P:HWDriveData::Parts)
 {
  if(FCString::Strcmp(P.Plant,Key)!=0)continue;
  auto* Part=Plant->CreateDefaultSubobject<UHWDrive>(FName(P.Key));
  static TMap<FName,TStrongObjectPtr<UStaticMesh>> Shapes;
  if(!Shapes.Contains(FName(P.Key)))
  {
   ConstructorHelpers::FObjectFinder<UStaticMesh> Mesh(*FString::Printf(TEXT("/Highwater/Works/SM_%s.SM_%s"),P.Key,P.Key));
   Shapes.Emplace(FName(P.Key),TStrongObjectPtr<UStaticMesh>(Mesh.Object));
  }
  Part->SetStaticMesh(Shapes.FindChecked(FName(P.Key)).Get());
  Part->SetupAttachment(Frame);
  if(FCString::Strcmp(P.Key,TEXT("Drive_Toolbench_4"))==0){
   static ConstructorHelpers::FObjectFinder<UStaticMesh> Platen(TEXT("/Highwater/Works/SM_FieldPunch.SM_FieldPunch"));
   if(Platen.Succeeded()){
    auto* Die=Plant->CreateDefaultSubobject<UStaticMeshComponent>(TEXT("HeadingPlaten"));
    Die->SetMobility(EComponentMobility::Movable);
    Die->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Die->SetCanEverAffectNavigation(false);
    Die->SetupAttachment(Part);
    Die->SetStaticMesh(Platen.Object);
    Die->SetVisibility(false);
   }
  }
  Part->Origin=P.Origin;
  if(P.Kind==2){
   static ConstructorHelpers::FObjectFinder<UStaticMesh> Lens(TEXT("/Highwater/Works/SM_FieldLens.SM_FieldLens"));
   if(Lens.Succeeded())Part->SetStaticMesh(Lens.Object);
  }
  if(P.Kind==4){
   static ConstructorHelpers::FObjectFinder<UStaticMesh> Gauge(TEXT("/Highwater/Works/SM_FieldGauge.SM_FieldGauge"));
   if(Gauge.Succeeded()){
    auto* Dial=Plant->CreateDefaultSubobject<UStaticMeshComponent>(TEXT("LoadDial"));
    Dial->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Dial->SetCanEverAffectNavigation(false);
    Dial->SetupAttachment(Frame);
    Dial->SetStaticMesh(Gauge.Object);
    Dial->SetRelativeLocation(P.Origin);
    Part->Origin.Y-=6.;
   }
   Part->SetRelativeLocation(Part->Origin);
  }
  Part->Kind=P.Kind;
  Part->Track=int32(&P-HWDriveData::Parts);
  Part->PrimaryComponentTick.bStartWithTickEnabled=(P.Kind==2);
  Part->Selected=P.Hardware||(P.Kind!=40&&!P.Recipes[0]);
  Part->Pose(0,0,0,0);
 }
}

void UHWDrive::Pose(double Clock,double Load,double Lamp,double Pressure)
{
 Phase=Clock;
 if(Kind==2){SetRelativeLocation(Origin+FVector(0,0,34.*Lamp));return;}
 if(Kind==4){SetRelativeRotation(FQuat(FVector::RightVector,-2.12+4.24*Pressure));return;}
 const auto& P=HWDriveData::Parts[Track];
 // The stock on a station transfers to the next part at the cycle boundary.
 // A work track has an explicit final sample. Never tween back across the factory.
 const bool Work=Kind==40;
 if(Work&&!Selected){if(IsVisible())SetVisibility(false);return;}
 const double Frame=Work?FMath::Clamp(Clock,0.,1.)*(P.Count-1):FMath::Fmod(Clock,P.Period)*P.Count/P.Period;
 const int32 Whole=FMath::FloorToInt(Frame);
 const int32 I=Whole%P.Count;
 const auto* A=HWDriveData::Keys[P.Offset+I];
 const auto* B=HWDriveData::Keys[P.Offset+(I+1)%P.Count];
 const bool HiddenKey=Work&&(FMath::Min3(A[7],A[8],A[9])<=8||FMath::Min3(B[7],B[8],B[9])<=8);
 const double Blend=HiddenKey?0.:Frame-Whole;
 auto L=[&](int i){return A[i]+Blend*(B[i]-A[i]);};
 FVector Scale(L(7)/4096.,L(8)/4096.,L(9)/4096.);
 if(Work)
 {
  const bool Visible=Scale.GetMin()>.002;
  if(Visible!=IsVisible())SetVisibility(Visible);
  if(!Visible)return;
 }
 if(Kind==25||Kind==28||Kind==34)
 {
  const double Power=FMath::Min(1.,Load*4.);
  const bool Visible=Scale.X*Power>.002;
  if(Visible!=IsVisible())SetVisibility(Visible);
  if(!Visible)return;
  Scale*=Power;
  SetCustomPrimitiveDataFloat(14,float(L(10)/4096.*Power));
 }
 const FQuat R0(A[3]/32767.,A[4]/32767.,A[5]/32767.,A[6]/32767.);
 const FQuat R1(B[3]/32767.,B[4]/32767.,B[5]/32767.,B[6]/32767.);
 const FQuat Rotation=FQuat::FastLerp(R0,R1,Blend).GetNormalized();
 Scale*=StockFit;
 SetRelativeTransform(FTransform(Rotation,Origin+FVector(L(0),L(1),L(2))/32.+Rotation.RotateVector(StockOffset*Scale),Scale));
}

void UHWDrive::TickComponent(float dt,ELevelTick TickType,FActorComponentTickFunction* TickFunction)
{
 Super::TickComponent(dt,TickType,TickFunction);
 auto* Plant=Cast<AFGBuildableFactory>(GetOwner());
 if(Kind!=2||!Plant||(!Plant->IsA<AHWMachine>()&&!Plant->IsA<AHWGenerator>())){SetComponentTickEnabled(false);return;}
 // Only one tick drives the entire plant. A small placement-dependent pickup delay
 // keeps adjacent machines from running in lockstep without offsetting any linkage.
 if(!Followers.Num()){
  TInlineComponentArray<UHWDrive*> Local(Plant);
  for(auto* D:Local)Followers.Add(D);
  const auto Loc=Plant->GetActorLocation();
  Lead=FMath::Fmod(FMath::Abs(Loc.X*.000051+Loc.Y*.000139+Loc.Z*.000099),.18);
 }
 const auto& P=HWDriveData::Parts[Track];
 const bool Wind=Plant->IsA<AHWGenerator>();
 auto* PC=GetWorld()->GetFirstPlayerController();
 auto* Camera=PC?PC->GetViewTarget():nullptr;
 const double Dist=Camera?FVector::DistSquared(Camera->GetActorLocation(),Plant->GetActorLocation()):0.;
 const bool DormantVisual=!Plant->GetIsSignificant()||Dist>FMath::Square(Wind?50000.:16000.)||
  (Dist>FMath::Square(4000.)&&!Plant->WasRecentlyRendered(1.f));
 const bool Wake=WasDormant&&!DormantVisual;
 WasDormant=DormantVisual;
 const bool Off=Plant->IsProductionPaused()||(!Wind&&!Plant->HasPower());
 const bool Live=!Off&&Plant->IsProducing();
 // Follow the manufacturer directly, including overclocking, reload, blocked
 // output, starvation and manual standby. A powered motor is not a craft timer.
 bool Changed=false;
 if(auto* Machine=Cast<AHWMachine>(Plant)){
  UClass* Job=Machine->GetCurrentRecipe().Get();
  LampCheck-=dt;
  if(LampCheck<=0.){Machine->RefreshSignals();LampCheck=DormantVisual?1.:.3;}
  const FName JobName=Job?Job->GetFName():NAME_None;
  const double Now=Job?FMath::Clamp(double(Machine->GetProductionProgress()),0.,1.):0.;
  if(JobName!=DisplayRecipe){
   DisplayRecipe=JobName;
   IndexStep=0;
   Changed=true;
   FString Motion=JobName.ToString();
   if(Plant->IsA<AHWFieldStand>()){
    Motion.RemoveFromStart(TEXT("HWMakeField"));
    if(Motion==TEXT("Wire")||Motion==TEXT("Cable"))Motion=TEXT("Spring");
    if(Motion==TEXT("Bar")||Motion==TEXT("WireRod"))Motion=TEXT("Spindle");
    if(Motion==TEXT("Order")||Motion==TEXT("Tools"))Motion=TEXT("Rivets");
    Motion=TEXT("HWMake")+Motion;
   }
   const FString Token=TEXT("|")+Motion+TEXT("|");
   const UFGRecipe* Recipe=Job?Job->GetDefaultObject<UFGRecipe>():nullptr;
   for(UHWDrive* D:Followers)if(IsValid(D)){
    const auto* Filter=HWDriveData::Parts[D->Track].Recipes;
    D->Selected=HWDriveData::Parts[D->Track].Hardware||(Job&&(!Filter[0]||FCString::Strstr(Filter,*Token)!=nullptr));
    if(!Recipe||D->Kind!=40)continue;
    const FString Key(HWDriveData::Parts[D->Track].Key);
    const bool Feed=Key.StartsWith(TEXT("Feed0_DP"));
    const bool Goods=Key.StartsWith(TEXT("Goods0_DP"));
    const bool Sight=Key.StartsWith(TEXT("Sight"));
    if(!Feed&&!Goods&&!Sight)continue;
    const bool In=Feed||Key.StartsWith(TEXT("Sight1_"));
    const auto& Amounts=In?Recipe->GetIngredients():Recipe->GetProducts();
    D->Selected=false;
    for(const auto& Row:Amounts){
     if(!Row.ItemClass)continue;
     const bool Solid=UFGItemDescriptor::GetForm(Row.ItemClass)==EResourceForm::RF_SOLID;
     if(Sight==Solid)continue;
     if(Sight){
      if(auto* Paint=D->CreateDynamicMaterialInstance(0)){
       Paint->SetVectorParameterValue(TEXT("ProcessColour"),UFGItemDescriptor::GetFluidColorLinear(Row.ItemClass));
       D->Selected=true;
      }
     }else if(auto* Mesh=UFGItemDescriptor::GetItemMesh(Row.ItemClass)){
      D->SetStaticMesh(Mesh);
      const FBox Box=Mesh->GetBoundingBox();
      D->StockFit=86./FMath::Max(1.,Box.GetSize().GetMax());
      D->StockOffset=-Box.GetCenter();
      D->StockOffset.Z=-Box.Min.Z;
      D->Selected=true;
     }
     break;
    }
   }
  }else if(Batch>.5&&Now<Batch-.5){
   ++IndexStep;
  }
  Changed|=Batch!=Now;
  Batch=Now;
 }
 bool Heading=false;
 if(FCString::Strcmp(P.Plant,TEXT("Toolbench"))==0){
  for(UHWDrive* D:Followers)if(IsValid(D)&&D->Selected&&D->GetFName()==TEXT("Drive_Toolbench_41")){Heading=true;break;}
  if(Changed||Band<0)for(UHWDrive* D:Followers)if(IsValid(D)&&D->GetFName()==TEXT("Drive_Toolbench_4"))
   for(USceneComponent* C:D->GetAttachChildren())if(C&&C->GetFName()==TEXT("HeadingPlaten"))C->SetVisibility(Heading);
 }
 const int32 Next=Live?2:Off?0:1;
 const float Interval=DormantVisual?.5f:Dist>64000000.?.1f:Dist>16000000.?.05f:0.f;
 if(!FMath::IsNearlyEqual(GetComponentTickInterval(),Interval))SetComponentTickInterval(Interval);
 double Seconds=dt;
 if(Live&&Lead>0){const double Skip=FMath::Min(Lead,Seconds);Lead-=Skip;Seconds-=Skip;}
 Gap=Live?0.:Gap+Seconds;
 const bool Run=Live||(!Off&&Band==2&&Gap<.18);
 const int32 State=Run?2:Next;
 if(!Wake&&!Changed&&State==Band&&!Run&&Speed==0&&Signal==Band&&Needle==0&&Rest<0)return;
 Band=State;
 const double Target=Run?(Wind?1.:FMath::Sqrt(FMath::Clamp(double(Plant->GetCurrentPotential()),.01,2.5))):0.;
 Signal+=(Band-Signal)*(1.-FMath::Exp(-Seconds*10.));
 if(FMath::Abs(Band-Signal)<.0005)Signal=Band;
 // Integrate a critically damped velocity analytically, including the distance
 // travelled. Changing render rate or interrupting a ramp preserves momentum.
 if(Run||Off)Rest=-1;
 if(!Run&&!Off&&P.Park>0&&Speed>.01&&Rest<0){
  const double Remaining=P.Park-FMath::Fmod(Phase,P.Park);
  if(Remaining<Speed*P.Down*.95){
   Rest=Phase+Remaining;
   Brake=FMath::Clamp(2.*Speed/Remaining,1.,36.);
  }
 }
 const double Omega=5.83/(Target>Speed?P.Up:P.Down);
 const double Offset=Speed-Target;
 const double Slope=Acceleration+Omega*Offset;
 const double E=FMath::Exp(-Omega*Seconds);
 const double Distance=Target*Seconds+Offset*(1-E)/Omega+Slope*(1-E*(1+Omega*Seconds))/(Omega*Omega);
 const double OldSpeed=Speed;
 Speed=FMath::Max(0.,Target+(Offset+Slope*Seconds)*E);
 Acceleration=(Acceleration-Omega*Slope*Seconds)*E;
 if(Rest>Phase&&!Run){
  const double W=Brake;
  const double Error=Phase-Rest,B=OldSpeed+W*Error,F=FMath::Exp(-W*Seconds);
  Phase=Rest+(Error+B*Seconds)*F;
  Speed=FMath::Max(0.,(OldSpeed-W*B*Seconds)*F);
  Acceleration=-2*W*Speed-W*W*(Phase-Rest);
  if(Rest-Phase<.0001){Phase=Rest;Rest=-1;Speed=Acceleration=0.;}
 }else{
  Phase+=FMath::Max(0.,Distance);
  if(FMath::Abs(Target-Speed)<.00005&&FMath::Abs(Acceleration)<.0002){Speed=Target;Acceleration=0.;}
 }
 const double Gauge=FMath::Clamp(.79*Speed+.022*Acceleration+.012*Speed*FMath::Sin(Phase*11.),0.,1.);
 Needle+=(Gauge-Needle)*(1.-FMath::Exp(-Seconds*13.));
 if(Gauge==0&&Needle<.0001)Needle=0;
 if(DormantVisual)return;
 for(UHWDrive* D:Followers)if(IsValid(D)){
  const auto& Part=HWDriveData::Parts[D->Track];
  // A completed batch advances a carousel by ONE station. Shafts without
  // workpiece contact can still coast when the drive loses power.
  double Clock=D->Kind==40?Batch:Part.Beat>0.?Part.Beat*(IndexStep+Batch):Phase;
  if((D->Kind==0||D->Kind==33)&&FCString::Strcmp(Part.Plant,TEXT("Cylindermill"))==0){
   const double U=FMath::Clamp(Batch*1000.,0.,1000.);
   const int32 I=FMath::Min(999,FMath::FloorToInt(U));
   const auto* Web=HWDriveData::SheetLength;
   const double Drawn=Web[I]+(Web[I+1]-Web[I])*(U-I);
   Clock=Part.Beat*(IndexStep+Drawn/Web[1000]);
  }
  if(Heading&&HWHeadingPose(D,FCString::Atoi(Part.Key+16),Batch))continue;
  D->Pose(Clock,Live?Speed:0.,Signal,Needle);
 }
}
