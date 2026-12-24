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

var list=await Catalog.List(default);
Assert(list.Any(r=>r.Version=="8.2.2")&&list[0].Version=="8.2.5","Public feed");
string tmp=Directory.CreateTempSubdirectory("OvertimeDownload-").FullName;
try{
 var file=Path.Combine(tmp,"public.zip");
 var progress=new Progress<string>();
 await Catalog.Download(list[0].Signature,file+".sig",64,progress,default);
 await Catalog.Download(list[0].Zip,file,3L<<30,progress,default);
 using var fs=File.OpenRead(file);
 Assert(Game.Extract(fs,File.ReadAllBytes(file+".sig"),Path.Combine(tmp,"extracted"),list[0].Version,default)=="8.2.5","Download, signature, tag and extraction");
}finally{
 if(Path.GetDirectoryName(tmp)==Path.TrimEndingDirectorySeparator(Path.GetTempPath())&&Path.GetFileName(tmp).StartsWith("OvertimeDownload-"))Directory.Delete(tmp,true);
}
