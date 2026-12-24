#pragma once
#include "Widgets/SCompoundWidget.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SScaleBox.h"
#include "Widgets/Text/STextBlock.h"
#include "Rendering/DrawElements.h"
#include "Styling/CoreStyle.h"

// Non-interactive overlays. No input capture, external textures or per-frame UObject allocations.
class SHWConsole final : public SCompoundWidget
{
public:
 SLATE_BEGIN_ARGS(SHWConsole) {}
 SLATE_END_ARGS()
 void Construct(const FArguments&,int32 InMode)
 {
  Mode=InMode;
  const float Width=Mode==3?542.f:Mode==2?547.f:464.f;
  ChildSlot
  [
   SNew(SBox).WidthOverride(Width).Padding(FMargin(27,66,27,43))
   [
    SAssignNew(Lines,STextBlock)
    .Font(FCoreStyle::GetDefaultFontStyle("Regular",Mode==1?12:13))
    .ColorAndOpacity(FLinearColor(.76f,.91f,.87f))
    .WrapTextAt(Width-55.f)
    .LineHeightPercentage(1.09f)
   ]
  ];
  SetVisibility(EVisibility::Collapsed);
 }
 void Display(const FString& Text,float Fraction,int32 Mask=0)
 {
  if(Text.IsEmpty()){SetVisibility(EVisibility::Collapsed);return;}
  SetVisibility(EVisibility::HitTestInvisible);
  if(Text!=Last){Last=Text;Lines->SetText(FText::FromString(Text));}
  Fraction=FMath::Clamp(Fraction,0.f,1.f);
  if(Fraction!=Value||Mask!=Lights){Value=Fraction;Lights=Mask;Invalidate(EInvalidateWidgetReason::Paint);}
 }
 int32 OnPaint(const FPaintArgs& Args,const FGeometry& G,const FSlateRect& Clip,FSlateWindowElementList& Draw,
               int32 Layer,const FWidgetStyle& Style,bool Enabled) const override
 {
  const auto Size=G.GetLocalSize();
  const float W=Size.X,H=Size.Y;
  if(W<105||H<84)return Layer;
  const FLinearColor Edge(.018,.021,.029),Steel(.115,.126,.147),Silver(.39,.41,.44),Orange(.87,.33,.063),
    Glass(.006,.021,.025,.985),Letter(.80,.91,.83),Mint(.095,.88,.69),Unlit(.047,.117,.123);
  auto Rect=[&](float X,float Y,float A,float B,FLinearColor C,int32 N=0){
   FSlateDrawElement::MakeBox(Draw,Layer+N,G.ToPaintGeometry(FVector2f(A,B),FSlateLayoutTransform(FVector2f(X,Y))),
    FCoreStyle::Get().GetBrush("WhiteBrush"),ESlateDrawEffect::None,C);
  };
  auto Stroke=[&](float X,float Y,float U,float V,float T,FLinearColor C){
   TArray<FVector2f> Pts={FVector2f(X,Y),FVector2f(U,V)};
   FSlateDrawElement::MakeLines(Draw,Layer+5,G.ToPaintGeometry(),Pts,ESlateDrawEffect::None,C,true,T);
  };
  auto Label=[&](float X,float Y,const FString& T,int32 Pt,FLinearColor C){
   FSlateDrawElement::MakeText(Draw,Layer+6,G.ToPaintGeometry(FVector2f(W-X,26),FSlateLayoutTransform(FVector2f(X,Y))),
     T,FCoreStyle::GetDefaultFontStyle("Bold",Pt),ESlateDrawEffect::None,C);
  };
  Rect(3,5,W,H,FLinearColor(0,0,0,.40));Rect(0,0,W,H,Edge,1);
  Rect(2,2,W-4,H-5,Steel,2);Rect(3,2,W-6,2,Silver,3);
  Rect(13,12,W-26,30,Mode==3&&Lights==1?Mint:Orange,3);Rect(13,12,W-26,2,FLinearColor(.97,.58,.21),4);
  Rect(13,47,W-26,H-60,Silver,3);Rect(13,46,W-26,H-60,Edge,4);
  Rect(17,50,W-34,H-69,Glass,5);
  Label(25,17,Mode==3?(Lights==1?TEXT("OUTPOST    /    MILESTONES"):TEXT("RIFT    /    PHASE DELIVERIES")):Mode==0?TEXT("HW    MACHINE DIAGNOSTICS"):Mode==1?TEXT("HW    PRODUCTION LOG"):TEXT("HW    RADIO   /   ADA"),11,Edge);
  Label(W-105,19,Mode==3?TEXT("F8    CLOSE"):Mode==0?TEXT("F7    CLOSE"):Mode==1?TEXT("F8    CLOSE"):TEXT("RECEIVING"),9,Edge);
  for(float X:{8.f,W-8.f})for(float Y:{9.f,H-10.f}){
   Rect(X-4,Y-4,8,8,Edge,3);Rect(X-3,Y-3,6,6,Silver,4);
   Stroke(X-2,Y+2,X+2,Y-2,1.3f,Edge);
  }
  for(int32 J=0;J<5;J++){
   Rect(W-170+J*9,19,6,16,Edge,4);
   Rect(W-169+J*9,20,4,14,(Mode==1?(Lights&(1<<J))!=0:Value>.19f*J)?Mint:Unlit,5);
  }
  const float Rail=W-107;
  for(int32 I=0;I<30;I++)Rect(27+Rail*I/30,H-35,Rail/30-2,8,I<30*Value?(Mode==1?Orange:Mint):Unlit,6);
  Label(W-71,H-40,FString::Printf(TEXT("%3d%%"),FMath::RoundToInt(Value*100)),10,Letter);
  for(int32 I=0;I<7;I++)Rect(W/2-28+I*9,H-11,6,5,Edge,3);
  return SCompoundWidget::OnPaint(Args,G,Clip,Draw,Layer+7,Style,Enabled);
 }
private:
 int32 Mode=0,Lights=0;
 float Value=0;
 TSharedPtr<STextBlock> Lines;
 FString Last;
};
