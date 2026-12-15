// Keep the stock progression objects so the terminal, tutorial and milestones share state.
static bool HWContract(const TCHAR* Path,const TCHAR* Name,const TCHAR* Description,const TCHAR* Icon)
{
 auto* Type=LoadClass<UFGSchematic>(nullptr,Path);
 auto* Picture=LoadObject<UTexture2D>(nullptr,Icon);
 if(!Type||!Picture)return false;
 auto* CDO=Type->GetDefaultObject<UFGSchematic>();
 auto* Title=FindFProperty<FTextProperty>(Type,TEXT("mDisplayName"));
 auto* Text=FindFProperty<FTextProperty>(Type,TEXT("mDescription"));
 auto* Small=FindFProperty<FObjectPropertyBase>(Type,TEXT("mSmallSchematicIcon"));
 auto* Large=FindFProperty<FStructProperty>(Type,TEXT("mSchematicIcon"));
 if(!Title||!Text||!Small||!Large||Large->Struct!=FSlateBrush::StaticStruct())return false;
 Title->SetPropertyValue_InContainer(CDO,FText::FromString(Name));
 Text->SetPropertyValue_InContainer(CDO,FText::FromString(Description));
 Small->SetObjectPropertyValue_InContainer(CDO,Picture);
 auto* Brush=Large->ContainerPtrToValuePtr<FSlateBrush>(CDO);
 Brush->SetResourceObject(Picture);Brush->ImageSize=FVector2D(128,128);Brush->DrawAs=ESlateBrushDrawType::Image;
 return UFGSchematic::GetSchematicDisplayName(Type).ToString()==Name;
}
static void HWFieldStation()
{
 auto* Kind=LoadClass<UFGItemDescriptor>(nullptr,TEXT("/Game/FactoryGame/Buildable/Factory/TradingPost/Desc_TradingPost.Desc_TradingPost_C"));
 auto* Plan=LoadClass<UFGRecipe>(nullptr,TEXT("/Game/FactoryGame/Recipes/Buildings/Recipe_TradingPost.Recipe_TradingPost_C"));
 if(!Kind||!Plan)return;
 const FText Title=FText::FromString(TEXT("Highwater Field Station (HUB)"));
 auto* CDO=Kind->GetDefaultObject();
 if(auto* P=FindFProperty<FBoolProperty>(Kind,TEXT("mUseDisplayNameAndDescription")))P->SetPropertyValue_InContainer(CDO,true);
 if(auto* P=FindFProperty<FTextProperty>(Kind,TEXT("mDisplayName")))P->SetPropertyValue_InContainer(CDO,Title);
 if(auto* P=FindFProperty<FTextProperty>(Kind,TEXT("mDescription")))P->SetPropertyValue_InContainer(CDO,FText::FromString(TEXT("Highwater dispatch, bench and living quarters. Start with 20 siderite. Process the next load at the bench, then deliver parts at the terminal.")));
 if(auto* P=FindFProperty<FBoolProperty>(Plan,TEXT("mDisplayNameOverride")))P->SetPropertyValue_InContainer(Plan->GetDefaultObject(),true);
 if(auto* P=FindFProperty<FTextProperty>(Plan,TEXT("mDisplayName")))P->SetPropertyValue_InContainer(Plan->GetDefaultObject(),Title);
}
