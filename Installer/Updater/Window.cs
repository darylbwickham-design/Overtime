using System.Diagnostics;
namespace Overtime;
class Window:Form {
 readonly TextBox folder=new(){PlaceholderText="Select the folder containing Engine and FactoryGame"};
 readonly ComboBox choices=new(){DropDownStyle=ComboBoxStyle.DropDownList};
 readonly TextBox notes=new(){Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Vertical,BackColor=Color.White,BorderStyle=BorderStyle.FixedSingle};
 readonly Label status=new(){Text="Select your Satisfactory folder to begin.",AutoEllipsis=true};
 readonly Label installed=new(){Text="Steam or Epic  •  CL 588266  •  SML 3.12.1"};
 readonly Button toggle=new(){Text="Enable / disable",Enabled=false};
 readonly Button install=new(){Text="Download && install",BackColor=Color.FromArgb(249,163,58),FlatStyle=FlatStyle.Flat};
 readonly Button cancel=new(){Text="Cancel",Enabled=false};
 readonly Panel panel=new();
 CancellationTokenSource? running;
 static bool Confirm(string s)=>MessageBox.Show(s,"Overtime",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes;
 static void Put(Control parent,Control c,int x,int y,int w,int h){c.SetBounds(x,y,w,h);parent.Controls.Add(c);}
 void ButtonAt(string label,int x,int y,int w,Action action){
  var b=new Button{Text=label};Put(panel,b,x,y,w,36);b.Click+=(_,_)=>action();
 }
 public Window(){
  Text="Overtime Updater   /   Classic";Font=new Font("Segoe UI",10);BackColor=Color.FromArgb(242,244,246);
  ClientSize=new Size(694,606);FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
  Put(this,panel,0,0,694,532);
  Put(panel,new Label{Text="OVERTIME    /    CLASSIC",BackColor=Color.FromArgb(28,38,49),ForeColor=Color.White,TextAlign=ContentAlignment.MiddleLeft,Padding=new Padding(22,0,0,0),Font=new Font("Segoe UI",16,FontStyle.Bold)},0,0,694,62);
  Put(panel,new Label{Text="Satisfactory installation"},24,78,440,23);
  Put(panel,folder,24,106,435,31);
  ButtonAt("Browse…",467,101,102,()=>{using var pick=new FolderBrowserDialog{Description="Satisfactory game folder",UseDescriptionForTitle=true};if(pick.ShowDialog()==DialogResult.OK){folder.Text=pick.SelectedPath;Check();}});
  ButtonAt("Check",578,101,90,Check);
  folder.TextChanged+=(_,_)=>{toggle.Enabled=false;installed.Text="Check the selected folder before installing.";};
  Put(panel,installed,24,143,645,36);
  Put(panel,new Label{Text="GitHub releases   /   Classic 8.2.x builds"},24,186,510,24);
  Put(panel,choices,24,214,435,32);
  choices.SelectedIndexChanged+=(_,_)=>notes.Text=(choices.SelectedItem as Release)?.Notes??"";
  ButtonAt("Refresh",467,209,102,Fetch);
  ButtonAt("GitHub",578,209,90,()=>Process.Start(new ProcessStartInfo(Catalog.Site){UseShellExecute=true}));
  Put(panel,notes,24,254,644,146);
  Put(panel,install,24,417,210,40);
  install.Click+=(_,_)=>{if(choices.SelectedItem is Release r)Begin(r,null);};
  ButtonAt("Signed ZIP…",250,419,162,()=>{using var pick=new OpenFileDialog{Filter="Overtime ZIP|*.zip",Title="Select the ZIP with its .sig file alongside it"};if(pick.ShowDialog()==DialogResult.OK)Begin(null,pick.FileName);});
  ButtonAt("Restore previous build",426,419,242,()=>Run(async ct=>{
   var g=Game.Inspect(folder.Text);
   string old=g.Backups().FirstOrDefault()??throw new IOException("No previous build in this game folder.");
   if(Confirm($"Restore {Game.CheckMod(old,false)} in {g.Root}? The current build will be backed up.")){
    await Task.Run(g.Restore);Check();status.Text="Previous build restored.";
   }}));
  Put(this,status,24,536,525,66);Put(this,cancel,564,540,104,36);
  Put(panel,toggle,24,473,210,40);
  toggle.Click+=(_,_)=>Run(async ct=>{
   var game=Game.Inspect(folder.Text);
   bool enable=game.Disabled;
   await Task.Run(game.Toggle,ct);
   Check();status.Text=enable?"Overtime enabled.":"Overtime disabled. Files kept locally.";
  });
  ButtonAt("Copy game�",250,473,190,()=>Run(async ct=>{
   var game=Game.Inspect(folder.Text);
   using var pick=new FolderBrowserDialog{Description="Choose a parent folder outside the managed game installation",UseDescriptionForTitle=true};
   if(pick.ShowDialog()!=DialogResult.OK||!Confirm($"Copy the full game and current mods to {Path.Combine(pick.SelectedPath,"Satisfactory - Overtime")}? The original stays unchanged. Saves are shared."))return;
   status.Text="Measuring game size�";
   var progress=new Progress<string>(s=>status.Text=s);
   var copy=await Task.Run(()=>game.Duplicate(pick.SelectedPath,progress,ct));
   folder.Text=copy.Root;Check();status.Text="Copy selected. Launch from this folder and keep it outside SMM.";
  }));
  ButtonAt("Open game folder",454,473,214,()=>Run(ct=>{
   Process.Start(new ProcessStartInfo(Game.Inspect(folder.Text).Root){UseShellExecute=true});return Task.CompletedTask;
  }));
  cancel.Click+=(_,_)=>running?.Cancel();
  FormClosing+=(_,e)=>{if(running!=null){running.Cancel();e.Cancel=true;}};
  Shown+=(_,_)=>{
   string saved=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OvertimeUpdater","game.txt");
   try{if(File.Exists(saved))folder.Text=File.ReadAllText(saved);
    else foreach(var drive in DriveInfo.GetDrives().Where(d=>d.DriveType==DriveType.Fixed))
    foreach(var suffix in new[]{@"Program Files (x86)\Steam\steamapps\common\Satisfactory",@"Program Files\Steam\steamapps\common\Satisfactory",@"SteamLibrary\steamapps\common\Satisfactory",@"Program Files\Epic Games\Satisfactory"}){
     string p=Path.Combine(drive.Name,suffix);if(folder.Text==""&&Directory.Exists(p))folder.Text=p;
    }
   }catch(IOException){}
   if(folder.Text!="")Check();Fetch();
  };
 }
 void Check(){
  toggle.Enabled=false;
  try{
   var g=Game.Inspect(folder.Text);folder.Text=g.Root;
   toggle.Text=g.Disabled?"Enable Overtime":"Disable Overtime";
   toggle.Enabled=g.Disabled||Directory.Exists(g.Mod);
   install.Text=Directory.Exists(g.Mod)?"Update / reinstall":"Install selected";
   var label=g.Disabled?Game.CheckMod(g.Parked,false)+" (disabled)":g.Version;
   installed.Text=$"{g.Store}  •  CL 588266  •  SML 3.12.1  •  Overtime {label}  •  {g.Backups().Length} backups";
   var dir=Directory.CreateDirectory(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OvertimeUpdater"));
   File.WriteAllText(Path.Combine(dir.FullName,"game.txt"),g.Root);
  }catch(Exception ex){installed.Text=ex.Message;}
 }
 async void Run(Func<CancellationToken,Task> work){
  if(running!=null)return;
  running=new();panel.Enabled=false;cancel.Enabled=true;
  try{await work(running.Token);}
  catch(OperationCanceledException){status.Text="Cancelled or timed out. Check your connection and retry.";}
  catch(Exception ex){status.Text=ex.Message;MessageBox.Show(this,ex.Message,"Overtime",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
  finally{running.Dispose();running=null;panel.Enabled=true;cancel.Enabled=false;install.Enabled=choices.SelectedItem!=null;}
 }
 void Fetch()=>Run(async ct=>{
  status.Text="Checking GitHub Releases…";choices.DataSource=null;notes.Clear();
  var all=await Catalog.List(ct);choices.DataSource=all;
  if(all.Count>0){
   choices.SelectedIndex=0;
   notes.Text=all[0].Notes;
  }
  status.Text=all.Count==0?"No signed classic releases published yet. You can still install a signed local ZIP.":$"Selected {all[0]}. Close the game and SMM before installing.";
 });
 void Begin(Release? r,string? local)=>Run(async ct=>{
  var g=Game.Inspect(folder.Text);
  if(g.Disabled)throw new IOException("Enable Overtime before updating.");
  if(!Confirm($"Install {(r?.ToString()??Path.GetFileName(local))} into\n{g.Mod}\n\nCurrent build: {g.Version}\nExisting files will be backed up. Use a fresh save. SMM may overwrite manual changes when syncing."))return;
  var progress=new Progress<string>(s=>status.Text=s);
  await Task.Run(()=>g.Install(r,local,progress,ct));
  Check();status.Text="Installed successfully. Launch your selected installation with SMM closed.";
 });
 [STAThread] static void Main(){
  ApplicationConfiguration.Initialize();
  using var mutex=new Mutex(true,@"Local\OvertimeClassicUpdater",out var first);
  if(first)Application.Run(new Window());else MessageBox.Show("The updater is already open.");
 }
}
