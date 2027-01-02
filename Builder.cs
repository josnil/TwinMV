using System;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Text;
using System.Text.RegularExpressions;
class Builder:Form {
 const string name="nwjs-v0.54.0-win-x64";
 const string digest="0F082671B67B711F783D98CC989CF5AEBACFC9BCE3BEF78875B57D08FC2A6E86";
 static string root=AppDomain.CurrentDomain.BaseDirectory;
 static Assembly app=Assembly.GetExecutingAssembly();
 Label status=new Label{Dock=DockStyle.Fill,TextAlign=System.Drawing.ContentAlignment.MiddleCenter};
 void Report(string s){BeginInvoke((Action)(()=>status.Text=s));}
 static void Extract(ZipArchive zip,string prefix,string dest){
  long sum=0;
  foreach(var e in zip.Entries){
   if(!e.FullName.StartsWith(prefix,StringComparison.Ordinal)||e.FullName.EndsWith("/"))continue;
   string rel=e.FullName.Substring(prefix.Length);
   if(rel.Length==0||rel.IndexOfAny(new[]{'\\',':'})>=0||Path.IsPathRooted(rel))throw new IOException("压缩包路径异常");
   foreach(var part in rel.Split('/'))
    if(part.Length==0||part.EndsWith(".")||part.EndsWith(" ")||Regex.IsMatch(part,@"^(con|nul|prn|aux|com\d|lpt\d)(\.|$)",RegexOptions.IgnoreCase))throw new IOException("文件名不受支持 "+part);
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
 static bool Valid(string path){
  using(var sha=SHA256.Create())using(var file=File.OpenRead(path))
   return BitConverter.ToString(sha.ComputeHash(file)).Replace("-","")==digest;
 }
 void Runtime(string tmp){
  string z=Path.Combine(tmp,name+".zip"),local=Path.Combine(root,name+".zip");
  using(var embedded=app.GetManifestResourceStream("nw.zip")){
   if(embedded!=null){using(var file=File.Create(z))embedded.CopyTo(file);}
   else if(File.Exists(local))File.Copy(local,z);
   else {
    ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
    foreach(var host in new[]{"https://registry.npmmirror.com/-/binary/nwjs/","https://dl.nwjs.io/"}){
     Report("正在下载 NW.js 运行环境（约 100 MB）\n"+host);
     try{using(var web=new WebClient())web.DownloadFile(host+"v0.54.0/"+name+".zip",z);if(Valid(z))break;}
     catch(WebException){continue;}
    }
   }
  }
  if(!File.Exists(z)||!Valid(z))throw new IOException("运行环境下载或校验失败。请把官方 "+name+".zip 放在构建器旁重试。");
  using(var zip=ZipFile.OpenRead(z))Extract(zip,name+"/",Path.Combine(tmp,name));
 }
 void Build(){
  string dest=Path.Combine(root,"TwinMV");
  if(File.Exists(dest)||Directory.Exists(dest))throw new IOException("TwinMV 已存在，为保护进度已停止。请打开其中的 TwinMV.exe 或在全新目录构建。");
  var apks=Directory.GetFiles(root,"*.apk");
  if(apks.Length!=2)throw new IOException("请把构建器与两个游戏的 APK 单独放入同一个文件夹。");
  string tmp=Path.Combine(root,".twin-"+Guid.NewGuid().ToString("N").Substring(0,12));
  Directory.CreateDirectory(tmp);
  try{
   string tool=Path.Combine(tmp,"tool"),output=Path.Combine(tmp,"out");
   using(var zip=new ZipArchive(app.GetManifestResourceStream("tool.zip")))Extract(zip,"",tool);
   Report("正在校验运行环境…");Runtime(tmp);
   foreach(string apk in apks)using(var zip=ZipFile.OpenRead(apk)){
    var sys=zip.GetEntry("assets/www/data/System.json");
    if(sys==null||sys.Length>8388608)throw new IOException("未找到支持的游戏数据 "+Path.GetFileName(apk));
    string db;
    using(var reader=new StreamReader(sys.Open(),Encoding.UTF8))db=reader.ReadToEnd();
    var match=Regex.Match(db,"\"gameTitle\"\\s*:\\s*\"([^\"]+)\"");
    string title=match.Groups[1].Value;
    string w=title.Contains("大千世界")?"0":title.Contains("再刷一把")?"1":null;
    if(w==null||Directory.Exists(Path.Combine(tmp,w)))throw new IOException("无法识别或游戏重复 "+Path.GetFileName(apk));
    Report("解压游戏副本　·　"+title);
    Extract(zip,"assets/www/",Path.Combine(tmp,w));
   }
   Report("生成双向兼容规则并验证…\n请等待构建完成");
   var start=new ProcessStartInfo(Path.Combine(tmp,name,"nw.exe"),"--user-data-dir=\""+Path.Combine(tmp,"profile")+"\" \""+tool+"\"");
   start.WorkingDirectory=tmp;start.UseShellExecute=false;start.WindowStyle=ProcessWindowStyle.Hidden;
   start.EnvironmentVariables["TWIN_OUTPUT"]=output;
   using(var process=Process.Start(start)){
    if(!process.WaitForExit(900000)){process.Kill();throw new IOException("构建超时");}
   }
   if(!File.Exists(Path.Combine(tmp,"done"))){
    string err=Path.Combine(tmp,"error.txt");
    throw new IOException(File.Exists(err)?File.ReadAllText(err):"构建未完成，请检查磁盘空间及目录长度。");
   }
   File.Copy(Path.Combine(tool,"TwinMV.exe"),Path.Combine(output,"TwinMV.exe"));
   Directory.Move(output,dest);
   Report("正在清理临时文件…");
  }finally{
   // NW.js helper processes can briefly retain nw.exe and nw_elf.dll.
   if(Path.GetDirectoryName(tmp).TrimEnd('\\')==root.TrimEnd('\\') && Path.GetFileName(tmp).StartsWith(".twin-")){
    for(int attempt=0;attempt<12 && Directory.Exists(tmp);attempt++){
     try{
      if((File.GetAttributes(tmp)&FileAttributes.ReparsePoint)!=0)break;
      Directory.Delete(tmp,true);
      break;
     }catch(IOException){}catch(UnauthorizedAccessException){}
     System.Threading.Thread.Sleep(100+attempt*50);
    }
    if(Directory.Exists(tmp))Console.Error.WriteLine("临时目录仍在使用，稍后可手动清理："+tmp);
   }
  }
 }
 [STAThread] static int Main(string[] args){
  bool silent=Array.IndexOf(args,"--quiet")>=0;
  Application.EnableVisualStyles();
  using(var form=new Builder()){
   form.Text="双世界   /   TwinMV  0.22.7";form.Width=480;form.Height=164;
   form.StartPosition=FormStartPosition.CenterScreen;form.ControlBox=false;
   form.Controls.Add(form.status);
   form.Controls.Add(new ProgressBar{Dock=DockStyle.Bottom,Style=ProgressBarStyle.Marquee});
   form.Shown+=async delegate{
    try{await Task.Run((Action)form.Build);
     if(!silent)MessageBox.Show("构建完成。请运行 TwinMV 文件夹里的 TwinMV.exe。","双世界");
    }catch(Exception e){
     Environment.ExitCode=1;
     if(!silent)MessageBox.Show(e.Message,"构建已停止");
     else Console.Error.WriteLine(e.Message);
    }
    form.Close();
   };
   if(silent){form.ShowInTaskbar=false;form.Opacity=0;}
   Application.Run(form);
  }
  return Environment.ExitCode;
 }
}
