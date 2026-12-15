using UnrealBuildTool;
public class Highwater : ModuleRules
{
 public Highwater(ReadOnlyTargetRules target) : base(target)
 {
   PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
   PrivateDependencyModuleNames.AddRange(new[] { "Core","CoreUObject","Engine","FactoryGame","SML","AbstractInstance","Slate","SlateCore","UMG","Projects","InputCore","GameplayTags","PhysicsCore" });
 }
}
