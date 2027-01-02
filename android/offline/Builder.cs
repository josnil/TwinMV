using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;

internal sealed class Builder:Form {
 static readonly string Root=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory).FullName;
 const string Output="TwinMV-Android.apk";
 readonly Label status=new Label{Left=24,Top=76,Width=508,Height=48,TextAlign=ContentAlignment.MiddleLeft};
 readonly ProgressBar progress=new ProgressBar{Left=24,Top=132,Width=488,Height=9,Style=ProgressBarStyle.Marquee};
 readonly bool quiet;
 Builder(bool silent){
  quiet=silent;
  Text="TwinMV · 安卓离线构建器 0.22.7";
  AutoScaleMode=AutoScaleMode.Dpi;ClientSize=new Size(536,196);StartPosition=FormStartPosition.CenterScreen;
  FormBorderStyle=FormBorderStyle.FixedDialog;ControlBox=false;BackColor=Color.White;
  Font=new Font("Microsoft YaHei UI",10);
  Controls.Add(new Label{Text="双世界   /   生成安卓安装包",Left=23,Top=20,Width=495,Height=40,Font=new Font(Font.FontFamily,16,FontStyle.Bold),ForeColor=Color.FromArgb(22,61,87)});
  Controls.Add(status);Controls.Add(progress);
  Controls.Add(new Label{Text="本地离线处理  ·  不上传游戏文件  ·  预览版",Left=23,Top=157,Width=490,Height=25,ForeColor=Color.DimGray});
 }
 void Report(string message){
  if(quiet){Console.WriteLine(message);return;}
  BeginInvoke((Action)(()=>status.Text=message));
 }
 static void NotLink(string file){
  if((File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0)throw new IOException("不支持链接路径 "+file);
 }
 static void Extract(ZipArchive zip,string prefix,string dest){
  long sum=0;
  if(zip.Entries.Count>50000)throw new IOException("文件条目过多");
  foreach(var e in zip.Entries){
   if(!e.FullName.StartsWith(prefix,StringComparison.Ordinal)||e.FullName.EndsWith("/"))continue;
   string rel=e.FullName.Substring(prefix.Length);
   if(rel.Length==0||rel.IndexOfAny(new[]{'\\',':'})>=0||Path.IsPathRooted(rel)||((e.ExternalAttributes>>16)&0xf000)==0xa000)throw new IOException("压缩包路径异常");
   foreach(string part in rel.Split('/')){
    if(part.Length==0||part.EndsWith(".")||part.EndsWith(" ")||Regex.IsMatch(part,@"^(con|nul|prn|aux|com\d|lpt\d)(\.|$)",RegexOptions.IgnoreCase))throw new IOException("不支持的文件名 "+part);
   }
   if(e.Length>536870912||(sum+=e.Length)>3221225472L)throw new IOException("解压大小异常");
   string file=Path.GetFullPath(Path.Combine(dest,rel));
   if(!file.StartsWith(dest+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new IOException("解压路径异常");
   Directory.CreateDirectory(Path.GetDirectoryName(file));
   using(var input=e.Open())using(var output=new FileStream(file,FileMode.CreateNew,FileAccess.Write)){
    byte[] buf=new byte[65536];int n;long count=0;
    while((n=input.Read(buf,0,buf.Length))>0){
     if((count+=n)>e.Length)throw new IOException("长度异常");
     output.Write(buf,0,n);
    }
    if(count!=e.Length)throw new IOException("文件不完整");
   }
  }
 }
 static void Clean(string dir){
  NotLink(dir);
  foreach(var file in Directory.GetFiles(dir)){NotLink(file);File.Delete(file);}
  foreach(var child in Directory.GetDirectories(dir))Clean(child);
  Directory.Delete(dir);
 }
 static string Identify(ZipArchive zip){
  var sys=zip.GetEntry("assets/www/data/System.json");
  if(sys==null||sys.Length>8388608)throw new IOException("未找到支持的 assets/www/data/System.json。请提供两款原版 APK。");
  string db;
  using(var reader=new StreamReader(sys.Open(),Encoding.UTF8))db=reader.ReadToEnd();
  var title=Regex.Match(db,"\"gameTitle\"\\s*:\\s*\"([^\"]+)\"").Groups[1].Value;
  if(title.Contains("大千世界"))return "0";
  if(title.Contains("再刷一把"))return "1";
  throw new IOException("无法识别游戏。仅支持大千世界 1 和再刷一把 1。");
 }
 void Build(){
  for(var dir=new DirectoryInfo(Root);dir!=null;dir=dir.Parent)NotLink(dir.FullName);
  string dest=Path.Combine(Root,Output);
  if(File.Exists(dest)||Directory.Exists(dest))throw new IOException(Output+" 已存在，请先移走旧安装包。");
  var inputs=Array.FindAll(Directory.GetFiles(Root),s=>string.Equals(Path.GetExtension(s),".apk",StringComparison.OrdinalIgnoreCase));
  if(inputs.Length!=2)throw new IOException("请将构建器、大千世界 1 APK、再刷一把 1 APK 放进同一文件夹。只能有两个 APK。");
  string tmp=Path.Combine(Root,".android-"+Guid.NewGuid().ToString("N").Substring(0,12));
  if(Directory.Exists(tmp))throw new IOException("请重试");
  Directory.CreateDirectory(tmp);
  try{
   string tool=Path.Combine(tmp,"tool");
   Report("检查两份 APK，文件名不限…");
   foreach(string apk in inputs){
    NotLink(apk);
    using(var zip=ZipFile.OpenRead(apk)){
     string w=Identify(zip),target=Path.Combine(tmp,w);
     if(Directory.Exists(target))throw new IOException("游戏重复，需要两款不同的 APK。");
     Report("读取"+(w=="0"?"大千世界":"再刷一把")+"副本…");
     Extract(zip,"assets/www/",target);
    }
   }
   Report("准备离线工具…");
   using(var zip=new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip")))Extract(zip,"",tool);
   var start=new ProcessStartInfo(Path.Combine(tool,"node.exe"),"compile.cjs");
   start.WorkingDirectory=tool;start.UseShellExecute=false;start.CreateNoWindow=true;
   foreach(string key in new[]{"NODE_OPTIONS","NODE_PATH","NODE_COMPILE_CACHE","NODE_EXTRA_CA_CERTS","NODE_V8_COVERAGE"})start.EnvironmentVariables.Remove(key);
   using(var p=Process.Start(start)){
    var clock=Stopwatch.StartNew();string last="";
    while(!p.WaitForExit(500)){
     if(clock.Elapsed.TotalMinutes>25){p.Kill();p.WaitForExit();throw new IOException("生成超时，请检查磁盘空间。");}
     try{var stage=File.ReadAllText(Path.Combine(tmp,"stage"));if(stage!=last){Report(stage);last=stage;}}catch(IOException){}
    }
    if(p.ExitCode!=0){
     string error=Path.Combine(tmp,"error.txt");
     throw new IOException(File.Exists(error)?File.ReadAllText(error):"规则生成失败，请确认系统为 Windows 10/11 x64。");
    }
   }
   Report("使用当前 Windows 用户的本地密钥签名…");
   string file=Path.Combine(tmp,"unsigned.apk");
   Sign.Finish(file);
   using(var z=ZipFile.OpenRead(file)){
    foreach(string name in new[]{"AndroidManifest.xml","classes.dex","resources.arsc","assets/home.html","assets/build/twin.js","assets/build/0/www/index.html","assets/build/1/www/index.html"})
     if(z.GetEntry(name)==null)throw new IOException("缺少安装包文件 "+name);
   }
   File.Move(file,dest);
   Report("正在清理构建副本…");
  }finally{
   try{Clean(tmp);}catch(Exception e){Report("请手动检查临时目录 "+tmp+" "+e.Message);}
  }
 }
 [STAThread]static int Main(string[] args){
  Application.EnableVisualStyles();
  bool silent=Array.IndexOf(args,"--quiet")>=0;
  using(var form=new Builder(silent)){
   if(silent){
    try{form.Build();return 0;}catch(Exception e){Console.Error.WriteLine(e.Message);return 1;}
   }
   form.Shown+=async delegate{
    try{
     await Task.Run((Action)form.Build);
     MessageBox.Show(form,"已生成 "+Output+"。请将它传至安卓设备安装。\n安卓预览版，请先使用新存档。","构建完成");
    }catch(Exception e){Environment.ExitCode=1;MessageBox.Show(form,e.Message,"构建已停止",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
    form.Close();
   };
   Application.Run(form);
  }
  return Environment.ExitCode;
 }
}
