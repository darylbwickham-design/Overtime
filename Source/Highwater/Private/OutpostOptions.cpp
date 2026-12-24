#include "OutpostOptions.h"
#include "Configuration/ConfigManager.h"
#include "Configuration/Properties/ConfigPropertyBool.h"
#include "Engine/GameInstance.h"
#include "Engine/World.h"

UHWOutpostOptions::UHWOutpostOptions()
{
 ConfigId.ModReference=TEXT("Highwater");
 DisplayName=NSLOCTEXT("Overtime","Options","Overtime");
 Description=NSLOCTEXT("Overtime","OptionHelp","Outpost and Rift settings");
}

static void HWSetupOptions(UHWOutpostOptions* Options)
{
 if(Options->RootSection)return;
 // Widget_Mod asks the registered root and its children to create their
 // editors. The native property bases only persist data and return no UI.
 auto* SectionType=LoadClass<UConfigPropertySection>(nullptr,TEXT("/SML/Interface/UI/Menu/Mods/ConfigProperties/BP_ConfigPropertySection.BP_ConfigPropertySection_C"));
 auto* BoolType=LoadClass<UConfigPropertyBool>(nullptr,TEXT("/SML/Interface/UI/Menu/Mods/ConfigProperties/BP_ConfigPropertyBool.BP_ConfigPropertyBool_C"));
 if(!SectionType||!BoolType)UE_LOG(LogTemp,Warning,TEXT("Overtime phase controls missing SML editor widgets"));
 auto* Root=NewObject<UConfigPropertySection>(Options,SectionType?SectionType:UConfigPropertySection::StaticClass());
 Root->bRequiresWorldReload=false;
 Root->bHidden=false;
 Options->RootSection=Root;
 auto* Toggle=NewObject<UConfigPropertyBool>(Root,BoolType?BoolType:UConfigPropertyBool::StaticClass());
 Toggle->bRequiresWorldReload=false;
 Toggle->bHidden=false;
 Toggle->DisplayName=NSLOCTEXT("Overtime","PhaseControls","Enable Rift phase controls");
 Toggle->Tooltip=NSLOCTEXT("Overtime","PhaseHelp","Visual preview only. Page Up / Down changes phase, Home resets, Insert replays, End pulses and F10 runs all phases. Disable to restore campaign visuals.");
 Toggle->DefaultValue=Toggle->Value=false;
 Root->SectionProperties.Add(TEXT("PhaseControls"),Toggle);
}

void UHWOptionsRegistration::Initialize(FSubsystemCollectionBase& Collection)
{
 Super::Initialize(Collection);
 Collection.InitializeDependency<UConfigManager>();
 HWSetupOptions(GetMutableDefault<UHWOutpostOptions>());
 if(auto* Manager=GetGameInstance()->GetSubsystem<UConfigManager>())
  Manager->RegisterModConfiguration(UHWOutpostOptions::StaticClass());
}

bool UHWOutpostOptions::PhaseControls(UWorld* World)
{
 auto* Instance=World->GetGameInstance();
 auto* Manager=Instance?Instance->GetSubsystem<UConfigManager>():nullptr;
 auto* Settings=Manager?Manager->GetConfigurationRootSection(GetDefault<UHWOutpostOptions>()->ConfigId):nullptr;
 auto* Value=Settings?Cast<UConfigPropertyBool>(Settings->SectionProperties.FindRef(TEXT("PhaseControls")).Get()):nullptr;
 return Value&&Value->Value;
}
