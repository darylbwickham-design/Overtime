// The game owns translated milestone titles, icons and purchase state.
static bool HWContract(const TCHAR* Path,const TCHAR*,const TCHAR* Description,const TCHAR*)
{
 auto* Type=LoadClass<UFGSchematic>(nullptr,Path);
 if(!Type)return false;
 auto* Text=FindFProperty<FTextProperty>(Type,TEXT("mDescription"));
 if(!Text)return false;
 Text->SetPropertyValue_InContainer(Type->GetDefaultObject(),FText::FromString(Description));
 return true;
}
