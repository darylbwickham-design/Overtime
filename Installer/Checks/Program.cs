using System.Text.Json;
using Overtime;
void Assert(bool value,string msg){
 if(!value)throw new Exception(msg);
 Console.WriteLine("PASS "+msg);
}
object Entry(string ver,bool draft=false,bool sig=true)=>new{draft,prerelease=true,body="notes",tag_name="v"+ver,assets=new[]{new{name=Catalog.Name(ver),state="uploaded"},new{name=Catalog.Name(ver)+".sig",state=sig?"uploaded":"new"}}};
var data=JsonSerializer.SerializeToElement(new[]{Entry("8.2.1"),Entry("8.2.2"),Entry("8.2.3",true),Entry("8.2.4",false,false),Entry("8.7.1")});
var release=Catalog.Parse(data).Single();
Assert(release.Version=="8.2.2"&&release.Zip.AbsoluteUri=="https://github.com/darylbwickham-design/Overtime/releases/download/v8.2.2/Overtime-8.2.2-Windows.zip","First release and exclusions");
try{Game.Extract(new MemoryStream([1,2,3]),new byte[64],"invalid",null,default);throw new Exception("accepted tampered bytes");}catch(InvalidDataException ex){Assert(ex.Message.Contains("signature"),"Tampered package rejected");}
if(args.Length==1&&args[0]=="network"){
 var items=await Catalog.List(default);Console.WriteLine($"GitHub release count {items.Count}");return;
}
if(args.Length<1)return;
var profile=Path.GetFullPath(args[0]);
var target=Directory.CreateTempSubdirectory("OvertimeCheck-").FullName;
try{
 void Fixture(string path){
  var dst=Path.Combine(target,path);Directory.CreateDirectory(Path.GetDirectoryName(dst)!);
  File.Copy(Path.Combine(profile,path),dst);
 }
 Fixture(@"Engine\Binaries\Win64\FactoryGameSteam-Win64-Shipping.exe");
 Fixture(@"FactoryGame\Mods\SML\SML.uplugin");
 Fixture(@"FactoryGame\Mods\SML\Binaries\Win64\FactoryGameSteam-SML-Win64-Shipping.dll");
 var g=Game.Inspect(target);
 Assert(Game.Inspect(g.Mods)==g&&g.Version=="Not installed","Folder selection and Steam build");
 Directory.CreateDirectory(g.Mod);
 var desc=Path.Combine(g.Mod,"Highwater.uplugin");
 File.WriteAllText(desc,"""{"VersionName":"8.7.1-dev","FriendlyName":"Overtime","Plugins":[{"Name":"FactoryParts"}]}""");
 try{Game.Inspect(target);throw new Exception();}catch(IOException){Console.WriteLine("PASS split installation protected");}
 File.WriteAllText(desc,"""{"VersionName":"8.2.1","FriendlyName":"Overtime","Plugins":[]}""");
 File.WriteAllText(Path.Combine(g.Mod,"original"),"test");
 g=Game.Inspect(target);
 Directory.CreateDirectory(g.Vault);
 try{g.Swap(Path.Combine(g.Vault,"missing"));throw new Exception();}catch(IOException){Assert(Game.Inspect(target)==g,"Failed swap preserves 8.2.1");}
 if(args.Length>1){
  string file=Path.GetFullPath(args[1]);
  await g.Install(null,file,new Progress<string>(),default);
  var installed=Game.Inspect(target);
  var expected=args.Length>2?args[2]:"8.2.5";
  Assert(installed.Version==expected&&!File.Exists(Path.Combine(g.Mod,"original")),"Clean update to signed "+expected);
  installed.Restore();
  Assert(Game.Inspect(target)==g&&File.ReadAllText(Path.Combine(g.Mod,"original"))=="test","Restore backup");
  Assert(File.Exists(Path.Combine(g.Mods,@"SML\SML.uplugin")),"SML still present");
 }
}finally{
 if(Path.GetDirectoryName(target)==Path.TrimEndingDirectorySeparator(Path.GetTempPath())&&Path.GetFileName(target).StartsWith("OvertimeCheck-"))Directory.Delete(target,true);
}
