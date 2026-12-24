// Included by Fieldwork.cpp. Read the active manufacturer's real inventory
// bindings. The visual order of recipe products need not be the port order.
namespace HWOutputGuide
{
 struct FPort
 {
  int32 Slot;
  bool bPipe;
  bool bSide;
  double Along;
 };
 struct FRow
 {
  FString Label,Pattern;
  FVector2D At{0,0};
  float Scale=1;
  float Width() const {return Pattern.Len()*26.f+(Label.IsEmpty()?0.f:35.f);}
 };
 // Upper-case marks the assigned port. Angled belt hoods and round pipe
 // collars match the hardware on the machine when viewed from its outlets.
 class SOutlet final : public SLeafWidget
 {
 public:
  SLATE_BEGIN_ARGS(SOutlet) {} SLATE_END_ARGS()
  void Construct(const FArguments&,const FRow& In){Row=In;SetVisibility(EVisibility::HitTestInvisible);}
  FVector2D ComputeDesiredSize(float) const override {return FVector2D(Row.Width()*Row.Scale,24*Row.Scale);}
  int32 OnPaint(const FPaintArgs&,const FGeometry& G,const FSlateRect&,FSlateWindowElementList& Draw,
                int32 Layer,const FWidgetStyle&,bool) const override
  {
   const float S=Row.Scale;
   const FLinearColor Ink(.017f,.043f,.047f),Mint(.12f,1.f,.46f),Grey(.122f,.153f,.16f);
   const float Offset=Row.Label.IsEmpty()?0.f:35.f;
   if(Offset>0)
    FSlateDrawElement::MakeText(Draw,Layer,G.ToPaintGeometry(FVector2D(35*S,20*S),FSlateLayoutTransform(FVector2D(0,4*S))),Row.Label,
      FCoreStyle::GetDefaultFontStyle("Bold",FMath::Max(6,FMath::RoundToInt(9*S))),ESlateDrawEffect::None,Ink);
   for(int32 I=0;I<Row.Pattern.Len();++I){
    const TCHAR Code=Row.Pattern[I];
    const bool Active=Code=='B'||Code=='P',Pipe=Code=='P'||Code=='p';
    const float X=Offset+13+26*I;
    auto Line=[&](const TArray<FVector2f>& Points,FLinearColor Color,float Thickness,int32 Z){
     FSlateDrawElement::MakeLines(Draw,Layer+Z,G.ToPaintGeometry(),Points,ESlateDrawEffect::None,Color,true,Thickness*S);
    };
    auto Pt=[&](float U,float V){return FVector2f((X+U)*S,(12+V)*S);};
    TArray<FVector2f> Outline;
    if(Pipe){
     for(int32 J=0;J<=16;++J){const float A=J*PI/8;Outline.Add(Pt(9*FMath::Cos(A),9*FMath::Sin(A)));}
    }else Outline={Pt(-9,8),Pt(-9,-4),Pt(-4,-9),Pt(4,-9),Pt(9,-4),Pt(9,8),Pt(-9,8)};
    if(Active){
     for(int32 J=-8;J<=8;++J){const float W=Pipe?FMath::Sqrt(float(81-J*J)):FMath::Min(9.f,13.f+J);Line({Pt(-W,J),Pt(W,J)},Ink,2,1);}
    }
    Line(Outline,Active?Ink:Grey,2.5f,2);
    if(Active)Line({Pt(-5,-3),Pt(0,3),Pt(5,-3)},Mint,3.5f,3);
   }
   return Layer+3;
  }
 private:
  FRow Row;
 };
 static UObject* Field(UObject* Object,const TCHAR* Name)
 {
  const auto* Prop=FindFProperty<FObjectPropertyBase>(Object->GetClass(),Name);
  return Prop?Prop->GetObjectPropertyValue_InContainer(Object):nullptr;
 }
 // Attach to the actual slot so scrolling, tab visibility and HUD scaling
 // are handled by the same canvas as the game's inventory icon.
 static bool Attach(UUserWidget* Row,const FRow& Badge)
 {
  if(!Row->WidgetTree)return false;
  UCanvasPanel* Canvas=Cast<UCanvasPanel>(Row->GetRootWidget());
  if(!Canvas)Row->WidgetTree->ForEachWidget([&](UWidget* Child){
   if(!Canvas)Canvas=Cast<UCanvasPanel>(Child);
  });
  if(!Canvas)return false;
  static const FName Tag(TEXT("OvertimeOutlet"));
  UNativeWidgetHost* Host=FindObjectFast<UNativeWidgetHost>(Canvas,Tag);
  if(Badge.Pattern.IsEmpty()){
   if(Host)Host->SetVisibility(ESlateVisibility::Collapsed);
   return true;
  }
  if(!Host)Host=NewObject<UNativeWidgetHost>(Canvas,Tag,RF_Transient);
  auto* Slot=Cast<UCanvasPanelSlot>(Host->Slot);
  if(!Slot)Slot=Canvas->AddChildToCanvas(Host);
  if(!Slot)return false;
  FString Bits; for(TCHAR C:Badge.Pattern)Bits.AppendChar(C=='B'||C=='P'?'1':'0');
  const FName Key(*(Badge.Label+TEXT("_")+Badge.Pattern+TEXT("_")+Bits));
  if(!Host->GetContent().IsValid()||Host->GetContent()->GetTag()!=Key){
   Host->SetContent(SNew(SOutlet,Badge).Tag(Key));
   Slot->SetAnchors(FAnchors(1.f,1.f));
   Slot->SetAlignment(FVector2D(1,1));
   Slot->SetPosition(FVector2D(-10,-2));
   Slot->SetSize(FVector2D(Badge.Width(),24));
   Slot->SetZOrder(10);
   UE_LOG(LogHighwater,Display,TEXT("Outlet marker %s on %s"),*Key.ToString(),*Row->GetName());
  }
  Host->SetVisibility(ESlateVisibility::HitTestInvisible);
  return true;
 }
 static bool Current(APlayerController* PC,TArray<FRow>& Rows,const FGeometry& Layer)
 {
  auto* HUD=Cast<AFGHUD>(PC->GetHUD());
  auto* UI=HUD?HUD->GetGameUI():nullptr;
  if(!IsValid(UI)||!UI->HasActiveInteractWidget())return {};
  const auto Stack=UI->GetInteractWidgetStack();
  if(Stack.IsEmpty()||!IsValid(Stack.Last())||!Stack.Last()->IsVisible())return {};
  const auto* Object=FindFProperty<FObjectPropertyBase>(UFGInteractWidget::StaticClass(),TEXT("mInteractObject"));
  auto* Machine=Object?Cast<AHWMachine>(Object->GetObjectPropertyValue_InContainer(Stack.Last())):nullptr;
  if(!IsValid(Machine)||!Machine->GetCurrentRecipe())return {};
  const auto& Products=Machine->GetCurrentRecipe().GetDefaultObject()->GetProducts();
  if(Products.IsEmpty())return {};
  TArray<FPort> Ports;
  auto Add=[&](USceneComponent* Port,int32 Slot,bool bPipe)
  {
   // Looking towards the building from its output face, +Y is on the left.
   // Side outlets are on the +Y wall, with +X on the viewer's right.
   const bool bSide=Port->GetRelativeRotation().Vector().Y>.7;
   const auto P=Port->GetRelativeLocation();
   Ports.Add(FPort{Slot,bPipe,bSide,bSide?P.X:-P.Y});
  };
  TInlineComponentArray<UFGFactoryConnectionComponent*> Belts(Machine);
  for(auto* B:Belts)if(B->GetDirection()==EFactoryConnectionDirection::FCD_OUTPUT)Add(B,B->GetInventoryAccessIndex(),false);
  TInlineComponentArray<UFGPipeConnectionComponent*> Pipes(Machine);
  for(auto* P:Pipes)if(P->GetPipeConnectionType()==EPipeConnectionType::PCT_PRODUCER)Add(P,P->GetInventoryAccessIndex(),true);
  if(Ports.Num()<2&&Products.Num()<2&&!Machine->IsA<AHWFieldStand>())return {};
  Ports.Sort([](const FPort& A,const FPort& B){return A.bSide!=B.bSide?!A.bSide:A.Along<B.Along;});
  auto* Store=Machine->GetOutputInventory();
  TMap<int32,FRow> Badges;
  for(const auto& Port:Ports){
   if(!Products.IsValidIndex(Port.Slot))continue;
   auto Item=Products[Port.Slot].ItemClass;
   if(!Item||Port.bPipe==(UFGItemDescriptor::GetForm(Item)==EResourceForm::RF_SOLID))continue;
   if(IsValid(Store)&&Port.Slot<Store->GetSizeLinear()){
    const auto Filter=Store->GetAllowedItemOnIndex(Port.Slot);
    if(Filter&&Filter!=Item)continue;
   }
   FRow Badge;
   if(Port.bSide)Badge.Label=TEXT("SIDE");
   for(const auto& Peer:Ports)if(Peer.bSide==Port.bSide){
    const bool Assigned=Peer.Slot==Port.Slot&&Peer.bPipe==Port.bPipe;
    Badge.Pattern.AppendChar(Peer.bPipe?(Assigned?'P':'p'):(Assigned?'B':'b'));
   }
   Badges.Add(Port.Slot,Badge);
  }
  auto* Screen=Stack.Last();
  TArray<UUserWidget*> Slots;
  // Manufacturing stores the dynamic rows separately from the designer tree.
  if(auto* Array=FindFProperty<FArrayProperty>(Screen->GetClass(),TEXT("mOutputSlots"))){
   if(auto* Inner=CastField<FObjectPropertyBase>(Array->Inner)){
    FScriptArrayHelper Data(Array,Array->ContainerPtrToValuePtr<void>(Screen));
    for(int32 I=0;I<Data.Num();++I)
     if(auto* Slot=Cast<UUserWidget>(Inner->GetObjectPropertyValue(Data.GetRawPtr(I))))
      if(Slot->GetClass()->GetName().Contains(TEXT("ManufacturingIOSlot")))Slots.AddUnique(Slot);
   }
  }
  if(Slots.IsEmpty()&&Screen->WidgetTree){
   Screen->WidgetTree->ForEachWidgetAndDescendants([&](UWidget* Child){
    auto* Slot=Cast<UUserWidget>(Child);
    if(!Slot||!Slot->GetClass()->GetName().Contains(TEXT("ManufacturingIOSlot")))return;
    const auto* Output=FindFProperty<FBoolProperty>(Slot->GetClass(),TEXT("mIsOutput"));
    if(Output&&Output->GetPropertyValue_InContainer(Slot))Slots.AddUnique(Slot);
   });
  }
  bool NeedsLayer=false;
  for(int32 I=0;I<Slots.Num();++I){
   auto* Slot=Slots[I];
   if(!IsValid(Slot))continue;
   const auto* Idx=FindFProperty<FIntProperty>(Slot->GetClass(),TEXT("mSlotIdx"));
   const int32 Index=Idx?Idx->GetPropertyValue_InContainer(Slot):I;
   // Native manufacturing draws the main output but leaves some empty
   // secondary trays blank. Put previews inside their own scrolling rows.
   if(Slot->WidgetTree){
    auto* Panel=Cast<UCanvasPanel>(Slot->GetRootWidget());
    if(!Panel)Slot->WidgetTree->ForEachWidget([&](UWidget* Child){if(!Panel)Panel=Cast<UCanvasPanel>(Child);});
    if(Panel){
     const FName Name(TEXT("OvertimeTrayPreview"));
     auto* Preview=FindObjectFast<UImage>(Panel,Name);
     auto* Icon=Products.IsValidIndex(Index)&&Store&&Index>=0&&Index<Store->GetSizeLinear()&&Store->IsIndexEmpty(Index)?
        UFGItemDescriptor::GetSmallIcon(Products[Index].ItemClass):nullptr;
     if(Icon&&!Preview){
      Preview=NewObject<UImage>(Panel,Name,RF_Transient);
      if(auto* LayerSlot=Panel->AddChildToCanvas(Preview)){
       LayerSlot->SetAnchors(FAnchors(0.f,.5f));LayerSlot->SetAlignment(FVector2D(0,.5));
       LayerSlot->SetPosition(FVector2D(7,0));LayerSlot->SetSize(FVector2D(46,46));LayerSlot->SetZOrder(5);
      }
     }
     if(Preview){
      if(Icon&&Preview->GetBrush().GetResourceObject()!=Icon)Preview->SetBrushFromTexture(Icon);
      Preview->SetVisibility(Icon?ESlateVisibility::HitTestInvisible:ESlateVisibility::Collapsed);
     }
    }
   }
   FRow Badge=Badges.FindRef(Index);
   if(Attach(Slot,Badge)||Badge.Pattern.IsEmpty())continue;
   // Alternative row layouts without a canvas still expose the bound slot.
   NeedsLayer=true;
   if(!Slot->IsVisible()||Layer.GetLocalSize().X<=0)continue;
   const auto& G=Slot->GetCachedGeometry();
   auto* Icon=Cast<UWidget>(Field(Slot,TEXT("mCachedInventorySlot")));
   const auto& IG=Icon?Icon->GetCachedGeometry():G;
   const auto BR=Layer.AbsoluteToLocal(G.LocalToAbsolute(G.GetLocalSize()));
   const auto Base=Layer.AbsoluteToLocal(IG.LocalToAbsolute(FVector2D::ZeroVector));
   const auto End=Layer.AbsoluteToLocal(IG.LocalToAbsolute(IG.GetLocalSize()));
   if(End.Y-Base.Y<10||BR.X<=Base.X)continue;
   Badge.Scale=FMath::Clamp(float((End.Y-Base.Y)/64.),.5f,2.5f);
   Badge.At=FVector2D(BR.X-(Badge.Width()+10)*Badge.Scale,End.Y-24*Badge.Scale);
   Rows.Add(Badge);
  }
  static TWeakObjectPtr<UUserWidget> LastScreen;
  static int32 LastCount=-1;
  if(LastScreen.Get()!=Screen||LastCount!=Slots.Num()){
   LastScreen=Screen;LastCount=Slots.Num();
   UE_LOG(LogHighwater,Display,TEXT("Outlet layout %s rows=%d assignments=%d canvas=%d"),*Screen->GetName(),Slots.Num(),Badges.Num(),!NeedsLayer);
  }
  return NeedsLayer;
 }
}

