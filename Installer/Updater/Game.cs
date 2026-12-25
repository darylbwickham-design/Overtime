using System.Diagnostics;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace Overtime;
record Release(string Version,string Notes,Uri Zip,Uri Signature,bool Preview) {
 public string DisplayNotes {
  get {
   var text=Regex.Replace(Notes,@"\[([^\]\r\n]+)\]\(https?://[^)\r\n]+\)","$1",RegexOptions.None,TimeSpan.FromSeconds(1));
   var lines=text.Replace("**","").Replace(((char)96).ToString(),"").ReplaceLineEndings("\n").Split('\n');
   return string.Join(Environment.NewLine,lines.Select(line=>line.TrimStart('#').Trim())).Trim();
  }
 }
 public override string ToString()=>Version+(Preview?"   |   Prerelease":"");
}
static class Catalog {
 public const string Repo="darylbwickham-design/Overtime";
 public const string Site="https://github.com/"+Repo+"/releases";
 static readonly HttpClient Web=new(new HttpClientHandler{AllowAutoRedirect=false,UseCookies=false}){Timeout=TimeSpan.FromMinutes(3)};
 static Catalog(){ Web.DefaultRequestHeaders.UserAgent.ParseAdd("OvertimeUpdater/1.1.1"); }
 public static bool Eligible(string v)=>Regex.IsMatch(v,@"^8\.2\.(0|[1-9]\d*)\z") && Version.TryParse(v,out var parsed)&&parsed>=new Version(8,2,2);
 public static string Name(string v)=>"Overtime-"+v+"-Windows.zip";
 public static IEnumerable<Release> Parse(JsonElement page){
  foreach(var r in page.EnumerateArray()){
   if(r.GetProperty("draft").GetBoolean())continue;
   var tag=r.GetProperty("tag_name").GetString()??"";
   if(!tag.StartsWith('v')||!Eligible(tag[1..]))continue;
   string ver=tag[1..],name=Name(ver);
   var assets=r.GetProperty("assets").EnumerateArray().Where(a=>a.GetProperty("state").GetString()=="uploaded").Select(a=>a.GetProperty("name").GetString()).ToHashSet();
   if(!assets.Contains(name)||!assets.Contains(name+".sig"))continue;
   string url=Site+"/download/"+tag+"/"+name;
   yield return new(ver,r.GetProperty("body").GetString()??"",new(url),new(url+".sig"),r.GetProperty("prerelease").GetBoolean());
  }
 }
 public static async Task<List<Release>> List(CancellationToken ct){
  List<Release> items=[];
  for(int page=1;page<=10;page++){
   using var response=await Web.GetAsync($"https://api.github.com/repos/{Repo}/releases?per_page=100&page={page}",ct);
   response.EnsureSuccessStatusCode();
   using var doc=JsonDocument.Parse(await response.Content.ReadAsByteArrayAsync(ct));
   items.AddRange(Parse(doc.RootElement)); if(doc.RootElement.GetArrayLength()<100)break;
  }
  return items.OrderBy(x=>x.Preview).ThenByDescending(x=>Version.Parse(x.Version)).ToList();
 }
 public static async Task Download(Uri url,string output,long limit,IProgress<string> progress,CancellationToken ct){
  for(int i=0;i<5;i++){
   if(url.Scheme!="https"||!url.IsDefaultPort||url.Host is not ("github.com" or "release-assets.githubusercontent.com" or "objects.githubusercontent.com"))throw new InvalidDataException("Unexpected download host.");
   using var res=await Web.GetAsync(url,HttpCompletionOption.ResponseHeadersRead,ct);
   if((int)res.StatusCode is >=300 and <400 &&res.Headers.Location is Uri loc){url=new Uri(url,loc);continue;}
   res.EnsureSuccessStatusCode();
   long size=res.Content.Headers.ContentLength??0;
   if(size>limit)throw new InvalidDataException("Unexpected download size.");
   await using var input=await res.Content.ReadAsStreamAsync(ct);
   await using var file=new FileStream(output,FileMode.CreateNew,FileAccess.Write,FileShare.None);
   byte[] buf=new byte[131072]; long got=0,shown=-1;
   while(true){
    using var idle=CancellationTokenSource.CreateLinkedTokenSource(ct);
    idle.CancelAfter(TimeSpan.FromSeconds(90));
    int count=await input.ReadAsync(buf,idle.Token);if(count==0)break;
    got+=count;if(got>limit)throw new InvalidDataException("Download exceeds size limit.");
    await file.WriteAsync(buf.AsMemory(0,count),ct);
    if((got>>20)!=shown){shown=got>>20;progress.Report($"Downloaded {shown:N0} MB"+(size>0?$" of {size>>20:N0} MB":""));}
   }
   if(got==0||size>0&&got!=size)throw new IOException("Incomplete download.");
   return;
  }
  throw new IOException("Too many redirects.");
 }
}
record Game(string Root,string Store,string Version){
 public string Mods=>Path.Combine(Root,"FactoryGame","Mods");
 public string Mod=>Path.Combine(Mods,"Highwater");
 public string Vault=>Path.Combine(Root,"OvertimeBackups");
 public string Exe=>$"FactoryGame{Store}-Win64-Shipping";
 public static void Safe(string dir){
  for(DirectoryInfo? p=new(dir);p!=null;p=p.Parent)
   if(p.LinkTarget!=null||(p.Exists&&p.Attributes.HasFlag(FileAttributes.ReparsePoint)))throw new IOException("Select a physical folder without links: "+p.FullName);
 }
 public static void Stopped(){
  if(Process.GetProcesses().Any(p=>p.ProcessName.StartsWith("FactoryGame",StringComparison.OrdinalIgnoreCase)||p.ProcessName is "SatisfactoryModManager" or "Satisfactory Mod Manager" or "SatisfactoryModManager3"))
   throw new IOException("Close Satisfactory and SMM before changing files.");
 }
 static JsonElement Read(string file)=>JsonSerializer.Deserialize<JsonElement>(File.ReadAllText(file));
 public static string CheckMod(string dir,bool package){
  Safe(dir);
  var plugin=Read(Path.Combine(dir,"Highwater.uplugin"));
  string v=plugin.GetProperty("VersionName").GetString()??"";
  if(plugin.GetProperty("FriendlyName").GetString()!="Overtime"||plugin.GetProperty("Plugins").EnumerateArray().Any(p=>(p.GetProperty("Name").GetString()??"").StartsWith("Factory",StringComparison.OrdinalIgnoreCase)))
   throw new IOException("This is not classic Overtime. Modular installations are protected.");
  if(package&&(!Catalog.Eligible(v)||plugin.GetProperty("SemVersion").GetString()!=v||plugin.GetProperty("GameVersion").GetString()!=">=588266 <588267"))throw new IOException("Incompatible build.");
  if(!package&&!Regex.IsMatch(v,@"^8\.[012]\.\d+$"))throw new IOException("Only classic 8.0 to 8.2 releases are supported.");
  return v;
 }
 public static Game Inspect(string path){
  if(string.IsNullOrWhiteSpace(path))throw new IOException("Choose the Satisfactory installation folder.");
  var d=new DirectoryInfo(Path.GetFullPath(path.Trim().Trim('"')));
  if(d.Name.Equals("Mods",StringComparison.OrdinalIgnoreCase))d=d.Parent!;
  if(d.Name.Equals("FactoryGame",StringComparison.OrdinalIgnoreCase)&&Directory.Exists(Path.Combine(d.FullName,"Mods")))d=d.Parent!;
  var root=d.FullName;Safe(root);
  var bin=Path.Combine(root,"Engine","Binaries","Win64");
  string store=new[]{"Steam","EGS"}.SingleOrDefault(k=>File.Exists(Path.Combine(bin,$"FactoryGame{k}-Win64-Shipping.exe")))??throw new IOException("Choose the game root with Engine and FactoryGame folders.");
  var g=new Game(root,store,"Not installed");Safe(g.Vault);Safe(g.Mod);
  var build=FileVersionInfo.GetVersionInfo(Path.Combine(bin,g.Exe+".exe")).FileVersion??"";
  if(!build.EndsWith("-CL-588266",StringComparison.Ordinal))throw new IOException("Requires Satisfactory CL 588266. Found "+build);
  var sml=Path.Combine(g.Mods,"SML");
  Safe(sml);
  if(!File.Exists(Path.Combine(sml,"SML.uplugin"))||Read(Path.Combine(sml,"SML.uplugin")).GetProperty("SemVersion").GetString()!="3.12.1"||
   !File.Exists(Path.Combine(sml,"Binaries","Win64",$"FactoryGame{store}-SML-Win64-Shipping.dll")))throw new IOException("Install SML 3.12.1 for this launcher first.");
  if(new[]{"FactoryOutpost","FactoryIndustry","FactorySounds","FactoryAnomalies"}.Any(n=>Directory.Exists(Path.Combine(g.Mods,n))))throw new IOException("Choose a separate profile without modular Overtime features.");
  return Directory.Exists(g.Mod)?g with{Version=CheckMod(g.Mod,false)}:g;
 }
 public static string Extract(Stream stream,byte[] signature,string target,string? expected,CancellationToken ct){
  using var key=ECDsa.Create();
  var asm=typeof(Game).Assembly;
  using var pem=new StreamReader(asm.GetManifestResourceStream(asm.GetManifestResourceNames().Single(n=>n.EndsWith(".Release.pub")))!);
  key.ImportSubjectPublicKeyInfo(Convert.FromBase64String(pem.ReadToEnd()),out _);
  if(signature.Length!=64||!key.VerifyHash(SHA256.HashData(stream),signature))throw new InvalidDataException("Overtime signature check failed. No changes made.");
  stream.Position=0;
  using var zip=new ZipArchive(stream,ZipArchiveMode.Read,true);
  long total=0;
  if(zip.Entries.Count>5000)throw new InvalidDataException("Unexpected package layout.");
  foreach(var e in zip.Entries){
   ct.ThrowIfCancellationRequested();
   var pieces=e.FullName.Split('/');
   if(pieces.Length<2||pieces[0]!="Windows"||pieces.Any(s=>s.Length==0||s.EndsWith('.')||s.EndsWith(' ')||s.IndexOfAny(Path.GetInvalidFileNameChars())>=0)||e.Length>3L<<30||(total+=e.Length)>5L<<30)throw new InvalidDataException("Invalid package entry.");
   string file=Path.Combine(target,Path.Combine(pieces[1..]));
   Directory.CreateDirectory(Path.GetDirectoryName(file)!);
   using var src=e.Open();using var dst=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None);
   src.CopyTo(dst);dst.Flush(true);if(dst.Length!=e.Length)throw new IOException("Incomplete extraction.");
  }
  string version=CheckMod(target,true);
  if(expected!=null&&version!=expected)throw new IOException("Release tag and package version differ.");
  foreach(string store in new[]{"Steam","EGS"}){
   string bin=Path.Combine(target,"Binaries","Win64","FactoryGame"+store);
   if(!File.Exists(bin+"-Highwater-Win64-Shipping.dll")||!File.Exists(bin+"-Win64-Shipping.modules"))throw new IOException("Missing "+store+" binaries.");
  }
  foreach(var ext in new[]{"pak","utoc","ucas"})if(!Directory.EnumerateFiles(Path.Combine(target,"Content","Paks","Windows"),"*."+ext).Any())throw new IOException("Missing game content.");
  return version;
 }

 public string[] Backups()=>!Directory.Exists(Vault)?[]:Directory.GetDirectories(Vault,"backup-*").OrderDescending().Where(d=>File.Exists(Path.Combine(d,"Highwater.uplugin"))).ToArray();
 public void Swap(string prepared){
  if(Disabled)throw new IOException("Enable Overtime before updating or restoring.");
  Safe(prepared);Safe(Mod);Safe(Vault);
  if(!Path.GetFullPath(prepared).StartsWith(Vault+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException("Invalid staging location.");
  if(Inspect(Root)!=this)throw new IOException("Installation changed. Check the path again.");
  Stopped();
  var backup=Path.Combine(Vault,"backup-"+DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fffffff")+"-"+Version);
  bool previous=Directory.Exists(Mod);
  if(previous)Directory.Move(Mod,backup);
  try{Directory.Move(prepared,Mod);}
  catch{
   if(previous)Directory.Move(backup,Mod);
   throw;
  }
 }
 public void Restore(){
  string previous=Backups().FirstOrDefault()??throw new IOException("No previous install available.");
  CheckMod(previous,false);
  Swap(previous);
 }
 public async Task Install(Release? release,string? local,IProgress<string> progress,CancellationToken ct){
  Stopped();
  if(new DriveInfo(Path.GetPathRoot(Root)!).AvailableFreeSpace<7L<<30)throw new IOException("Allow at least 7 GiB free for staging and backup.");
  Safe(Vault);Directory.CreateDirectory(Vault);
  string tmp=Path.Combine(Vault,"stage-"+Guid.NewGuid().ToString("N"));
  Directory.CreateDirectory(tmp);
  try{
   string file=local??Path.Combine(tmp,"package.zip");
   var cache=Path.Combine(Vault,"Packages");
   Safe(cache);
   string cached=Path.Combine(cache,release==null?"local.zip":Catalog.Name(release.Version));
   if(release!=null&&File.Exists(cached)&&File.Exists(cached+".sig")){
    file=cached;
    progress.Report("Using local package...");
   }else if(release!=null){
    await Catalog.Download(release.Signature,file+".sig",64,progress,ct);
    await Catalog.Download(release.Zip,file,3L<<30,progress,ct);
   }
   progress.Report("Checking signature and extracting the build...");
   string ready=Path.Combine(tmp,"Highwater");
   if(new FileInfo(file+".sig").Length!=64)throw new IOException("Missing or invalid signature.");
   using(var fs=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read))
    Extract(fs,File.ReadAllBytes(file+".sig"),ready,release?.Version,ct);
   ct.ThrowIfCancellationRequested();
   progress.Report("Switching builds...");
   Swap(ready);
  }finally{
   try{Directory.Delete(tmp,true);}catch(IOException){}catch(UnauthorizedAccessException){}
  }
 }
 public string Parked=>Path.Combine(Vault,"Disabled");
 public bool Disabled=>Directory.Exists(Parked);
 public void Toggle(){
  Stopped();Safe(Parked);
  if(Inspect(Root)!=this)throw new IOException("Installation changed. Check again.");
  if(Disabled){
   CheckMod(Parked,false);
   if(Directory.Exists(Mod))throw new IOException("Another copy is active. Move it outside Mods before enabling the saved copy.");
   Directory.Move(Parked,Mod);
  }else{
   CheckMod(Mod,false);
   Directory.CreateDirectory(Vault);
   Directory.Move(Mod,Parked);
  }
 }
 public async Task<Game> Duplicate(string parent,IProgress<string> progress,CancellationToken ct){
  Stopped();
  parent=Path.GetFullPath(parent);Safe(parent);
  var dest=Path.Combine(parent,"Satisfactory - Overtime");
  if(!Directory.Exists(parent)||(dest+"\\").StartsWith(Root.TrimEnd((char)92)+"\\",StringComparison.OrdinalIgnoreCase)
     ||Directory.Exists(dest)||File.Exists(dest))throw new IOException("Choose a separate parent folder with no existing Satisfactory - Overtime folder.");
  var files=new List<FileInfo>();
  void Walk(DirectoryInfo dir){
   ct.ThrowIfCancellationRequested();
   foreach(var item in dir.EnumerateFileSystemInfos()){
    if(item.FullName.Equals(Vault,StringComparison.OrdinalIgnoreCase))continue;
    if((item.Attributes&FileAttributes.ReparsePoint)!=0)throw new IOException("Cannot copy linked file or folder "+item.FullName);
    if(item is DirectoryInfo child)Walk(child);else files.Add((FileInfo)item);
   }
  }
  Walk(new DirectoryInfo(Root));
  if(Disabled){Safe(Parked);Walk(new DirectoryInfo(Parked));}
  long total=files.Sum(f=>f.Length),done=0;
  if(new DriveInfo(Path.GetPathRoot(parent)!).AvailableFreeSpace<total+(1L<<30))throw new IOException($"Copy requires {total/1073741824d+1:F1} GiB free.");
  var stage=Directory.CreateDirectory(Path.Combine(parent,"OT-copy-"+Guid.NewGuid().ToString("N")));
  try{
   var buffer=new byte[1048576];
   long next=0;
   foreach(var file in files){
    ct.ThrowIfCancellationRequested();
    var path=Path.Combine(stage.FullName,Path.GetRelativePath(Root,file.FullName));
    Directory.CreateDirectory(Path.GetDirectoryName(path)!);
    using var input=file.OpenRead();
    using var output=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None);
    int n;
    while((n=await input.ReadAsync(buffer,ct))>0){
     await output.WriteAsync(buffer.AsMemory(0,n),ct);
     done+=n;
     if(done>=next){progress.Report($"Copying game   {done*100/total}%");next=done+16777216;}
    }
   }
   ct.ThrowIfCancellationRequested();Stopped();
   if(Inspect(stage.FullName).Version!=Version||Inspect(Root)!=this)throw new IOException("Game changed during copy.");
   Directory.Move(stage.FullName,dest);
   return Inspect(dest);
  }finally{if(stage.Exists&&Directory.Exists(stage.FullName))stage.Delete(true);}
 }
}
