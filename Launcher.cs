using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
static class Launcher {
 [STAThread] static void Main() {
  try {
   string root=AppDomain.CurrentDomain.BaseDirectory, build=Path.Combine(root,"build");
   foreach(string path in new[]{"User","User/0","User/1","User/shared","build/0/profile","build/1/profile"})
    if((Directory.CreateDirectory(Path.Combine(root,path)).Attributes&FileAttributes.ReparsePoint)!=0)
     throw new IOException("拒绝链接目录 "+path);
   using(FileStream guard=new FileStream(Path.Combine(root,"User","session.lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None)){
    string mode="cover",world="1";
    for(;;){
     string dir=Path.Combine(build,world),profile=Path.Combine(dir,"profile"),ticket=Guid.NewGuid().ToString("N");
     var start=new ProcessStartInfo(Path.Combine(dir,"Game.exe"),"--user-data-dir=\""+profile+"\"");
     start.WorkingDirectory=dir;start.UseShellExecute=false;
     foreach(string key in new[]{"USERPROFILE","APPDATA","LOCALAPPDATA","TEMP","TMP"})start.EnvironmentVariables[key]=profile;
     start.EnvironmentVariables.Remove("JOURNEY_TEST");
     start.EnvironmentVariables["TWIN_MODE"]=mode;start.EnvironmentVariables["TWIN_TICKET"]=ticket;
     using(var proc=Process.Start(start)){
      proc.WaitForExit();
      if(proc.ExitCode!=0)throw new IOException("游戏异常结束，请查看 build/"+world+"/run.log");
     }
     string file=Path.Combine(build,ticket+".route");
     if(!File.Exists(file))break;
     string route=File.ReadAllText(file);File.Delete(file);
     if(!System.Text.RegularExpressions.Regex.IsMatch(route,@"^(direct|portal)[01]\z"))throw new IOException("无效的世界编号");
     mode=route.Substring(0,6);world=route.Substring(6);
    }
   }
  }catch(Exception e){MessageBox.Show(e.Message,"双世界 · 请确认游戏没有重复启动");}
 }
}
