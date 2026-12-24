// Leave the native vertical box and all its payment slots in place. The
// elevator capsule artwork has four recessed holders at the native pitch.
#include "Blueprint/WidgetTree.h"
#include "RiftArtwork.h"
#include "Components/Image.h"
#include "Engine/Texture2D.h"
#include "Components/CanvasPanel.h"
#include "Components/PanelWidget.h"
#include "Components/CanvasPanelSlot.h"
#include "Components/VerticalBoxSlot.h"
#include "Components/VerticalBox.h"
#include "Components/NativeWidgetHost.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"

namespace HWRiftBill
{
 struct FPages
 {
  TWeakObjectPtr<UPanelWidget> Rows;
  TWeakObjectPtr<UNativeWidgetHost> Controls;
  TArray<TWeakObjectPtr<UWidget>> Items;
  TArray<ESlateVisibility> Original;
  int32 Page=0,CheckPage=0;
  FVector2D TraySize;

  int32 Count() const {return (Items.Num()+3)/4;}
  void Show(int32 Requested)
  {
   Page=FMath::Clamp(Requested,0,FMath::Max(0,Count()-1));
   // Slots beyond the four native recesses can have zero desired height.
   // Allocate every displayed row an identical pitch, even on a short page.
   const int32 Visible=FMath::Min(4,Items.Num()-4*Page);
   if(auto* Tray=Rows.Get()){
    if(Tray->IsA<UVerticalBox>())if(auto* Box=Cast<UCanvasPanelSlot>(Tray->Slot)){
     Box->SetAutoSize(false);
     Box->SetSize(FVector2D(TraySize.X,TraySize.Y*Visible/4.));
    }
   }
   for(int32 I=0;I<Items.Num();++I){
    if(auto* Item=Items[I].Get()){
     if(I/4==Page){
      if(auto* Slot=Cast<UVerticalBoxSlot>(Item->Slot)){
       Slot->SetSize(FSlateChildSize(ESlateSizeRule::Fill));
       Slot->SetVerticalAlignment(VAlign_Center);
       Slot->SetHorizontalAlignment(HAlign_Fill);
      }else if(auto* Cell=Cast<UCanvasPanelSlot>(Item->Slot)){
       Cell->SetAutoSize(false);
       Cell->SetAnchors(FAnchors(0.f,0.f));
       Cell->SetAlignment(FVector2D::ZeroVector);
       Cell->SetPosition(FVector2D(0.,TraySize.Y*(I%4)/4.));
       Cell->SetSize(FVector2D(TraySize.X,TraySize.Y/4.));
      }
     }
     const auto State=I/4==Page?Original[I]:ESlateVisibility::Collapsed;
     if(Item->GetVisibility()!=State)Item->SetVisibility(State);
    }
   }
   UE_LOG(LogHighwater,Display,TEXT("Rift bill page %d/%d, slots %d-%d of %d"),
    Page+1,Count(),Page*4+1,FMath::Min(Items.Num(),Page*4+4),Items.Num());
  }
 };
}

static void HWFitRiftList(UFGInteractWidget* Screen,int32 Stage)
{
 if(!IsValid(Screen)||!Screen->WidgetTree)return;
 // The illustration is in a nested phase widget, separate from the payment tray.
 // Reuse its 240 x 240 slot so the engine still handles DPI scaling and layout.
 static TWeakObjectPtr<UFGInteractWidget> LastScreen;
 static TWeakObjectPtr<UImage> PhasePreview;
 if(LastScreen.Get()!=Screen||!PhasePreview.IsValid()){
  LastScreen=Screen;
  PhasePreview.Reset();
  Screen->WidgetTree->ForEachWidgetAndDescendants([](UWidget* Widget){
   if(Widget->GetFName()==TEXT("mPhasePreview"))PhasePreview=Cast<UImage>(Widget);
  });
 }
 if(auto* Image=PhasePreview.Get()){
  auto* Art=HWRiftArtwork::Column(Stage);
  if(Art&&Image->GetBrush().GetResourceObject()!=Art){
   Image->SetBrushFromTexture(Art,false);
   Image->SetBrushTintColor(FSlateColor(FLinearColor::White));
   Image->SetColorAndOpacity(FLinearColor::White);
  }
 }
 auto* Rows=Cast<UPanelWidget>(Screen->GetWidgetFromName(TEXT("mSlotContainer")));
 if(!Rows){
  if(auto* Field=FindFProperty<FObjectPropertyBase>(Screen->GetClass(),TEXT("mSlotContainer")))
   Rows=Cast<UPanelWidget>(Field->GetObjectPropertyValue_InContainer(Screen));
 }
 if(!Rows)return;
 auto* Canvas=Cast<UCanvasPanel>(Rows->GetParent());
 if(!Canvas)return;
 const auto& Geometry=Rows->GetCachedGeometry();
 const FVector2D Size=Geometry.GetLocalSize();
 if(Size.X<=0||Size.Y<=0)return;
 const auto& Frame=Canvas->GetCachedGeometry();
 const FVector2D Origin=Frame.AbsoluteToLocal(Geometry.LocalToAbsolute(FVector2D::ZeroVector));
 static TWeakPtr<HWRiftBill::FPages> Last;
 auto State=Last.Pin();
 int32 N=Rows->GetChildrenCount();
 if(State&&State->Rows.Get()==Rows&&State->Controls.IsValid()){
  bool Same=State->Items.Num()==N;
  for(int32 I=0;Same&&I<N;++I)Same=State->Items[I].Get()==Rows->GetChildAt(I);
  if(Same){
   // Only the disposable unattended map drives the pager automatically.
   if(FParse::Param(FCommandLine::Get(),TEXT("RiftDeskCheck"))&&State->CheckPage<State->Count()){
    int32 Visible=0;
    for(auto& Item:State->Items)if(Item.IsValid()&&Item->GetVisibility()!=ESlateVisibility::Collapsed)++Visible;
    UE_LOG(LogHighwater,Display,TEXT("Rift tray QA visible=%d page=%d"),Visible,State->Page+1);
    ++State->CheckPage;
    State->Show(State->CheckPage%State->Count());
   }
   return;
  }
  // Native phase updates may populate a new set in the same window.
  if(auto* Box=Cast<UCanvasPanelSlot>(Rows->Slot))Box->SetSize(State->TraySize);
  for(int32 I=0;I<State->Items.Num();++I)
   if(auto* Item=State->Items[I].Get())Item->SetVisibility(State->Original[I]);
  State->Controls->RemoveFromParent();
 }
 if(N<=4)return;
 auto* Host=Screen->WidgetTree->ConstructWidget<UNativeWidgetHost>();
 const FVector2D FullSize=State&&State->Rows.Get()==Rows?State->TraySize:Size;
 State=MakeShared<HWRiftBill::FPages>();
 State->TraySize=FullSize;
 State->Rows=Rows;
 State->Controls=Host;
 for(int32 I=0;I<N;++I){
  auto* Item=Rows->GetChildAt(I);
  State->Items.Add(Item);
  State->Original.Add(Item->GetVisibility());
 }
 auto Button=[State](int32 Direction){
  return SNew(SButton)
   .HAlign(HAlign_Center).VAlign(VAlign_Center).ContentPadding(FMargin(1,4))
   .ButtonColorAndOpacity(FLinearColor(.91f,.36f,.056f,1.f))
   .IsEnabled_Lambda([State,Direction](){return Direction<0?State->Page>0:State->Page+1<State->Count();})
   .OnClicked_Lambda([State,Direction](){State->Show(State->Page+Direction);return FReply::Handled();})
   [SNew(STextBlock).Font(FCoreStyle::GetDefaultFontStyle("Bold",18))
    .ColorAndOpacity(FLinearColor::Black).Text(FText::FromString(Direction<0?TEXT("<"):TEXT(">")))];
 };
 Host->SetContent(SNew(SVerticalBox)
  +SVerticalBox::Slot().FillHeight(1.f)[Button(-1)]
  +SVerticalBox::Slot().AutoHeight().HAlign(HAlign_Center).Padding(0,6)
   [SNew(STextBlock).Font(FCoreStyle::GetDefaultFontStyle("Bold",14))
    .ColorAndOpacity(FLinearColor::White)
    .Text_Lambda([State](){return FText::FromString(FString::Printf(TEXT("%d/%d"),State->Page+1,State->Count()));})]
  +SVerticalBox::Slot().FillHeight(1.f)[Button(1)]);
 auto* Nav=Canvas->AddChildToCanvas(Host);
 if(!Nav)return;
 // Keep the nav on the narrow bezel between the tray and the status strip.
 Nav->SetAnchors(FAnchors(0.f,0.f));
 Nav->SetAlignment(FVector2D::ZeroVector);
 Nav->SetPosition(Origin+FVector2D(Size.X+12.,128.));
 Nav->SetSize(FVector2D(48.,144.));
 Nav->SetZOrder(20);
 Host->SetVisibility(ESlateVisibility::SelfHitTestInvisible);
 Last=State;
 UE_LOG(LogHighwater,Display,TEXT("Rift bill fitted %d native slots, %s in %s at %.1f %.1f, %.1f x %.1f"),
  N,*Rows->GetName(),*Canvas->GetName(),Origin.X,Origin.Y,Size.X,Size.Y);
 State->Show(0);
}
