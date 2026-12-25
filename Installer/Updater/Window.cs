using System.Diagnostics;
namespace Overtime;
class Window:Form {
 readonly ComboBox folder=new(){DropDownStyle=ComboBoxStyle.DropDown,DropDownWidth=640,FlatStyle=FlatStyle.Flat};
 readonly Button launch=new(){Text="Launch game",Enabled=false};
 void Remember(string path){
  if(Path.IsPathFullyQualified(path)&&!folder.Items.Cast<string>().Contains(path,StringComparer.OrdinalIgnoreCase))
   folder.Items.Add(path);
 }
 readonly ComboBox choices=new(){DropDownStyle=ComboBoxStyle.DropDownList};
 readonly TextBox notes=new(){Multiline=true,ReadOnly=true,ScrollBars=ScrollBars.Vertical,BackColor=Color.White,BorderStyle=BorderStyle.FixedSingle};
 readonly Label status=new(){Text="Select your Satisfactory folder to begin.",AutoEllipsis=true};
 readonly Label installed=new(){Text="Steam or Epic  |  CL 588266  |  SML 3.12.1"};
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
  Text="Overtime Updater";Font=new Font("Segoe UI",10);
  BackColor=Color.FromArgb(17,23,29);ForeColor=Color.FromArgb(237,242,245);
  ClientSize=new Size(694,654);FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
  Put(this,panel,0,0,694,591);
  panel.BackColor=Color.FromArgb(31,40,49);
  var orange=Color.FromArgb(255,163,53);
  var cyan=Color.FromArgb(128,225,228);
  var header=new Panel{BackColor=BackColor};
  Put(panel,header,0,0,694,88);
  static Bitmap Art(string name){
   using var stream=typeof(Window).Assembly.GetManifestResourceStream(name)!;
   using var image=Image.FromStream(stream);
   return new Bitmap(image);
  }
  Put(header,new PictureBox{Image=Art("Clock"),SizeMode=PictureBoxSizeMode.Zoom},24,12,62,62);
  Put(header,new PictureBox{Image=Art("Rift"),SizeMode=PictureBoxSizeMode.Zoom},552,0,132,85);
  Put(header,new Label{Text="OVERTIME",Font=new Font("Segoe UI",21,FontStyle.Bold),ForeColor=orange},100,6,366,43);
  Put(header,new Label{Text="Classic edition    /    Mod manager    1.1.2",ForeColor=cyan},103,50,420,24);
  Put(header,new Panel{BackColor=orange},0,85,694,3);
  void Heading(string title,int y)=>Put(panel,new Label{Text=title,Font=new Font("Segoe UI",11,FontStyle.Bold)},24,y,430,26);
  Heading("Game profile",101);
  installed.ForeColor=cyan;status.ForeColor=cyan;
  foreach(Control field in new Control[]{folder,notes,choices}){
   field.BackColor=BackColor;field.ForeColor=ForeColor;
  }
  folder.SelectionChangeCommitted+=(_,_)=>BeginInvoke(new Action(Check));
  folder.KeyDown+=(_,e)=>{if(e.KeyCode==Keys.Enter){e.SuppressKeyPress=true;Check();}};
  notes.BorderStyle=BorderStyle.None;
  choices.FlatStyle=FlatStyle.Flat;
  Put(panel,folder,24,135,435,31);
  ButtonAt("Browse...",467,131,102,()=>{using var pick=new FolderBrowserDialog{Description="Satisfactory game folder",UseDescriptionForTitle=true};if(pick.ShowDialog()==DialogResult.OK){folder.Text=pick.SelectedPath;Check();}});
  ButtonAt("Check",578,131,90,Check);
  folder.TextChanged+=(_,_)=>{launch.Enabled=false;toggle.Enabled=false;installed.Text="Check the selected folder before installing.";};
  Put(panel,installed,24,173,645,36);
  Heading("Overtime releases",267);
  Put(panel,choices,24,302,435,32);
  choices.SelectedIndexChanged+=(_,_)=>notes.Text=(choices.SelectedItem as Release)?.DisplayNotes??"";
  ButtonAt("Refresh",467,298,102,Fetch);
  ButtonAt("GitHub",578,298,90,()=>Process.Start(new ProcessStartInfo(Catalog.Site){UseShellExecute=true}));
  var card=new Panel{BackColor=BackColor};
  Put(panel,card,24,347,644,171);
  Put(card,notes,13,10,620,151);
  Put(panel,install,24,534,210,40);
  install.Click+=(_,_)=>{if(choices.SelectedItem is Release r)Begin(r,null);};
  ButtonAt("Signed ZIP...",250,536,162,()=>{using var pick=new OpenFileDialog{Filter="Overtime ZIP|*.zip",Title="Select the ZIP with its .sig file alongside it"};if(pick.ShowDialog()==DialogResult.OK)Begin(null,pick.FileName);});
  ButtonAt("Restore previous build",426,536,242,()=>Run(async ct=>{
   var g=Game.Inspect(folder.Text);
   string old=g.Backups().FirstOrDefault()??throw new IOException("No previous build in this game folder.");
   if(Confirm($"Restore {Game.CheckMod(old,false)} in {g.Root}? The current build will be backed up.")){
    await Task.Run(g.Restore);Check();status.Text="Previous build restored.";
   }}));
  Put(this,status,24,604,525,46);Put(this,cancel,564,604,104,36);
  Put(panel,toggle,24,211,152,40);
  Put(panel,launch,522,211,146,40);
  launch.Click+=(_,_)=>Run(ct=>{
   var game=Game.Inspect(folder.Text);
   Game.Stopped();
   var exe=Path.Combine(game.Root,"FactoryGame"+game.Store+".exe");
   if(!File.Exists(exe))throw new IOException("Game launcher missing in "+game.Root);
   Process.Start(new ProcessStartInfo(exe){WorkingDirectory=game.Root,UseShellExecute=true});
   status.Text="Launch requested from "+game.Root;
   return Task.CompletedTask;
  });
  toggle.Click+=(_,_)=>Run(async ct=>{
   var game=Game.Inspect(folder.Text);
   bool enable=game.Disabled;
   await Task.Run(game.Toggle,ct);
   Check();status.Text=enable?"Overtime enabled.":"Overtime disabled. Files kept locally.";
  });
  ButtonAt("Create second profile",184,211,179,()=>Run(async ct=>{
   var game=Game.Inspect(folder.Text);
   using var pick=new FolderBrowserDialog{Description="Choose a parent folder outside the managed game installation",UseDescriptionForTitle=true};
   if(pick.ShowDialog()!=DialogResult.OK||!Confirm($"Copy the full game and current mods to {Path.Combine(pick.SelectedPath,"Satisfactory - Overtime")}? The original stays unchanged. Saves are shared."))return;
   status.Text="Measuring game size...";
   var progress=new Progress<string>(s=>status.Text=s);
   Remember(game.Root);
   var copy=await Task.Run(()=>game.Duplicate(pick.SelectedPath,progress,ct));
   folder.Text=copy.Root;Check();status.Text="Second profile selected. Keep SMM pointed at your original game.";
   if(Confirm("Create a desktop shortcut for the second profile?")){
    try{
     var exe=Path.Combine(copy.Root,"FactoryGame"+copy.Store+".exe");
     if(!File.Exists(exe))throw new IOException("Game launcher missing in "+copy.Root);
     var desktop=Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
     if(!Directory.Exists(desktop))throw new IOException("Desktop unavailable.");
     string link=Path.Combine(desktop,"Satisfactory - Overtime.lnk");
     for(int n=2;Path.Exists(link);n++)link=Path.Combine(desktop,$"Satisfactory - Overtime ({n}).lnk");
     dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell",true)!)!;
     dynamic shortcut=shell.CreateShortcut(link);
     shortcut.TargetPath=exe;
     shortcut.WorkingDirectory=copy.Root;
     shortcut.Save();
     if(!File.Exists(link))throw new IOException("Windows did not save the shortcut.");
     status.Text="Second profile selected. Desktop shortcut created.";
    }catch(Exception ex){throw new IOException("Profile created. Shortcut failed. "+ex.Message);}
   }
   if(copy.Version=="Not installed")status.Text+=" Select Install selected to add Overtime.";
  }));
  ButtonAt("Open game folder",371,211,143,()=>Run(ct=>{
   Process.Start(new ProcessStartInfo(Game.Inspect(folder.Text).Root){UseShellExecute=true});return Task.CompletedTask;
  }));
  foreach(var button in panel.Controls.OfType<Button>().Append(cancel)){
   bool main=button==install;
   button.FlatStyle=FlatStyle.Flat;
   button.FlatAppearance.BorderSize=0;
   button.BackColor=main?orange:Color.FromArgb(53,67,80);
   button.ForeColor=main?Color.Black:ForeColor;
   button.FlatAppearance.MouseOverBackColor=main?Color.FromArgb(255,184,82):Color.FromArgb(68,89,104);
   button.Font=new Font("Segoe UI",9.5f,FontStyle.Bold);
   button.Cursor=Cursors.Hand;
  }
  launch.BackColor=cyan;launch.ForeColor=Color.Black;launch.FlatAppearance.MouseOverBackColor=Color.LightCyan;
  cancel.Click+=(_,_)=>running?.Cancel();
  FormClosing+=(_,e)=>{if(running!=null){running.Cancel();e.Cancel=true;}};
  Shown+=(_,_)=>{
   string saved=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OvertimeUpdater","game.txt");
   try{
    var profiles=Path.Combine(Path.GetDirectoryName(saved)!,"profiles.txt");
    if(File.Exists(profiles))foreach(var path in File.ReadLines(profiles))Remember(path);
    if(File.Exists(saved)){var last=File.ReadAllText(saved);Remember(last);if(Directory.Exists(last))folder.Text=last;}
    foreach(var drive in DriveInfo.GetDrives().Where(d=>d.DriveType==DriveType.Fixed))
    foreach(var suffix in new[]{@"Program Files (x86)\Steam\steamapps\common\Satisfactory",@"Program Files\Steam\steamapps\common\Satisfactory",@"SteamLibrary\steamapps\common\Satisfactory",@"Program Files\Epic Games\Satisfactory"}){
     string p=Path.Combine(drive.Name,suffix);if(Directory.Exists(p)){Remember(p);if(folder.Text=="")folder.Text=p;}
    }
   }catch(IOException){}
   if(folder.Text!="")Check();Fetch();
  };
 }
 void Check(){
  launch.Enabled=false;toggle.Enabled=false;
  try{
   var g=Game.Inspect(folder.Text);folder.Text=g.Root;
   toggle.Text=g.Disabled?"Enable Overtime":"Disable Overtime";
   toggle.Enabled=g.Disabled||Directory.Exists(g.Mod);
   install.Text=Directory.Exists(g.Mod)?"Update / reinstall":"Install selected";
   var label=g.Disabled?Game.CheckMod(g.Parked,false)+" (disabled)":g.Version;
   var count=g.Backups().Length;
   installed.Text=$"{g.Store}  |  CL 588266  |  SML 3.12.1  |  Overtime {label}  |  {count} backup{(count==1?"":"s")}";
   var dir=Directory.CreateDirectory(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"OvertimeUpdater"));
   Remember(g.Root);
   launch.Enabled=File.Exists(Path.Combine(g.Root,"FactoryGame"+g.Store+".exe"));
   File.WriteAllLines(Path.Combine(dir.FullName,"profiles.txt"),folder.Items.Cast<string>());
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
  status.Text="Checking GitHub Releases...";choices.DataSource=null;notes.Clear();
  var all=await Catalog.List(ct);choices.DataSource=all;
  if(all.Count>0){
   choices.SelectedIndex=0;
   notes.Text=all[0].DisplayNotes;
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
