using UnrealBuildTool;
public class Lance : ModuleRules {
 public Lance(ReadOnlyTargetRules Target) : base(Target) {
  PCHUsage=PCHUsageMode.UseExplicitOrSharedPCHs;
  PublicDependencyModuleNames.AddRange(new string[]{"Core","CoreUObject","Engine","InputCore","ProceduralMeshComponent","RHI","RenderCore"});
 }
}
