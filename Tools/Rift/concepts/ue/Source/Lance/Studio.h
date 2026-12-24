#pragma once

#include "CoreMinimal.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/PostProcessComponent.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInterface.h"
#include "ProceduralMeshComponent.h"

// Entry has no sky, lights or ground. Keep the studio in world space so
// the camera and the machine can move independently of the lighting rig.
inline void LightStudio(AActor* Owner)
{
 if (!IsValid(Owner)) return;

 auto Mount = [Owner](USceneComponent* Component)
 {
  Component->SetMobility(EComponentMobility::Movable);
  Component->SetAbsolute(true,true,true);
  Owner->AddInstanceComponent(Component);
  Component->RegisterComponent();
 };
 auto Source = [Owner,&Mount](const TCHAR* Name, FVector From, FLinearColor Tint,
                              float Lux, float Angle, float Specular, bool Shadows)
 {
  auto* Light=NewObject<UDirectionalLightComponent>(Owner,FName(Name));
  Light->SetMobility(EComponentMobility::Movable);
  Light->SetWorldRotation((-From).Rotation());
  Light->SetIntensity(Lux);
  Light->SetLightColor(Tint,false);
  Light->SetLightSourceAngle(Angle);
  Light->SetSpecularScale(Specular);
  Light->SetCastShadows(Shadows);
  if (Shadows)
  {
   // Cover the far side of the crown even at the widest camera distance.
   Light->SetDynamicShadowDistanceMovableLight(148000.f);
   Light->SetDynamicShadowCascades(4);
   Light->SetCascadeDistributionExponent(2.65f);
   Light->SetCascadeTransitionFraction(.13f);
   Light->SetShadowDistanceFadeoutFraction(.12f);
   Light->SetShadowBias(.38f);
   Light->SetShadowSlopeBias(.47f);
   Light->ContactShadowLength=.014f;
  }
  Mount(Light);
 };
 Source(TEXT("StudioKey"),FVector(1.,-.26,1.19),FLinearColor(1.f,.892f,.767f),6.5f,2.2f,1.f,true);
 Source(TEXT("StudioFill"),FVector(.14,1.,.43),FLinearColor(.658f,.825f,1.f),2.7f,13.f,.6f,false);
 Source(TEXT("StudioRim"),FVector(-1.,-.52,.42),FLinearColor(.67f,.877f,1.f),4.1f,6.2f,1.f,false);
 Source(TEXT("StudioBounce"),FVector(-.17,.18,-1.),FLinearColor(.79f,.844f,1.f),.96f,22.f,.12f,false);

 auto* Volume=NewObject<UPostProcessComponent>(Owner,TEXT("StudioExposure"));
 Volume->bEnabled=true;
 Volume->bUnbound=true;
 Volume->Priority=50.f;
 Volume->BlendWeight=1.f;
 FPostProcessSettings& S=Volume->Settings;
 S.bOverride_AutoExposureMethod=true;
 S.AutoExposureMethod=AEM_Manual;
 S.bOverride_AutoExposureApplyPhysicalCameraExposure=true;
 S.AutoExposureApplyPhysicalCameraExposure=false;
 S.bOverride_AutoExposureBias=true;
 S.AutoExposureBias=0.f;
 S.bOverride_DynamicGlobalIlluminationMethod=true;
 S.DynamicGlobalIlluminationMethod=EDynamicGlobalIlluminationMethod::None;
 S.bOverride_ReflectionMethod=true;
 S.ReflectionMethod=EReflectionMethod::ScreenSpace;
 S.bOverride_MotionBlurAmount=true;
 S.MotionBlurAmount=0.f;
 S.bOverride_VignetteIntensity=true;
 S.VignetteIntensity=.22f;
 S.bOverride_BloomIntensity=true;
 S.BloomIntensity=.185f;
 S.bOverride_LensFlareIntensity=true;
 S.LensFlareIntensity=0.f;
 Mount(Volume);

 UMaterialInterface* Finish=LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Lance/M_Base.M_Base"));
 if (!ensureMsgf(Finish,TEXT("Lance studio material is missing"))) return;
 auto* Sweep=NewObject<UProceduralMeshComponent>(Owner,TEXT("StudioSweep"));
 Sweep->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 Sweep->SetGenerateOverlapEvents(false);
 Sweep->SetCastShadow(false);
 Sweep->SetCanEverAffectNavigation(false);
 Sweep->SetMaterial(0,Finish);

 // A continuous 360-degree cyclorama. The roll begins outside all camera
 // tracks, so the sweep has no hard horizon or visible backdrop corners.
 constexpr int32 Segments=128;
 constexpr double Ground=-20.;
 TArray<FVector> Vertices,Normals;
 TArray<FVector2D> UV;
 TArray<FProcMeshTangent> Tangents;
 TArray<FColor> Colours;
 TArray<int32> Indices;
 Vertices.Emplace(0.,0.,Ground);
 Normals.Add(FVector::UpVector);
 UV.Emplace(0.,0.);
 Tangents.Emplace(FVector::ForwardVector,false);
 Colours.Emplace(48,51,54,2);
 auto Ring=[&](double Radius,double Z,double Bend,FColor Colour)
 {
  const int32 Start=Vertices.Num();
  const double Slope=FMath::Sin(Bend),Rise=FMath::Cos(Bend);
  for (int32 I=0;I<Segments;++I)
  {
   const double Phi=2.*UE_DOUBLE_PI*I/Segments;
   const double X=FMath::Cos(Phi),Y=FMath::Sin(Phi);
   Vertices.Emplace(X*Radius,Y*Radius,Ground+Z);
   Normals.Emplace(-X*Slope,-Y*Slope,Rise);
   UV.Emplace(X*Radius/100.,Y*Radius/100.);
   Tangents.Emplace(FVector(X*Rise,Y*Rise,Slope),false);
   Colours.Add(Colour);
   const int32 A=Start+I,B=Start+(I+1)%Segments;
   if (Start==1)
   {
    Indices.Add(0); Indices.Add(B); Indices.Add(A);
   }
   else
   {
    Indices.Add(A-Segments); Indices.Add(B); Indices.Add(A);
    Indices.Add(A-Segments); Indices.Add(B-Segments); Indices.Add(B);
   }
  }
 };
 Ring(4800.,0.,0.,FColor(48,51,54,2));
 Ring(14500.,0.,0.,FColor(40,45,51,2));
 Ring(46000.,0.,0.,FColor(28,35,44,2));
 Ring(126000.,0.,0.,FColor(20,28,39,2));
 for (int32 K=1;K<=24;++K)
 {
  const double Bend=UE_DOUBLE_PI*K/48.;
  Ring(126000.+78000.*FMath::Sin(Bend),78000.*(1.-FMath::Cos(Bend)),Bend,
       FColor(20-K/4,28-K/3,39-K/3,2));
 }
 Ring(204000.,189000.,UE_DOUBLE_PI*.5,FColor(10,15,24,2));
 // Close the set for close-ups looking straight up the launch axis.
 for (int32 K=1;K<=12;++K)
 {
  const double Bend=UE_DOUBLE_PI*(.5+K/24.);
  Ring(126000.+78000.*FMath::Sin(Bend),189000.-78000.*FMath::Cos(Bend),Bend,
       FColor(10,15,24,2));
 }
 const int32 Pole=Vertices.Num();
 Vertices.Emplace(0.,0.,Ground+267000.);
 Normals.Emplace(0.,0.,-1.);
 UV.Emplace(0.,0.);
 Tangents.Emplace(FVector::ForwardVector,false);
 Colours.Emplace(10,15,24,2);
 for (int32 I=0;I<Segments;++I)
 {
  Indices.Add(Pole);
  Indices.Add(Pole-Segments+I);
  Indices.Add(Pole-Segments+(I+1)%Segments);
 }
 Sweep->CreateMeshSection(0,Vertices,Indices,Normals,UV,Colours,Tangents,false);
 Mount(Sweep);
}
