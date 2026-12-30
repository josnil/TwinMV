package local.twinmv.android21;
import android.app.*;
import android.os.*;
import android.util.Base64;
import android.util.Log;
import android.webkit.*;
import android.view.*;
import android.net.Uri;
import java.io.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.zip.InflaterInputStream;
import static java.nio.charset.StandardCharsets.UTF_8;

public final class Main extends Activity {
 static final String ORIGIN="https://appassets.androidplatform.net/";
 WebView web;
 static void trace(String s){Log.i("TwinMV21",s);}
 static boolean allowed(Uri u){return u.toString().startsWith(ORIGIN)&&!u.getPath().contains("..");}
 static String mime(String p){
  String ext=p.substring(p.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
  if(ext.equals("js"))return "application/javascript";
  if(ext.equals("json"))return "application/json";
  if(ext.equals("ttf"))return "font/ttf";
  String s=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
  return s==null?"application/octet-stream":s;
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().getDecorView().setSystemUiVisibility(5894);
  web=new WebView(this);setContentView(web);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setMediaPlaybackRequiresUserGesture(false);
  s.setCacheMode(WebSettings.LOAD_NO_CACHE);
  web.addJavascriptInterface(new Bridge(),"TwinHost");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !allowed(r.getUrl());}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    if(allowed(u))try{
     String p=u.getPath().substring(1);
     return new WebResourceResponse(mime(p),null,getAssets().open(p));
    }catch(IOException e){trace("missing "+u.getPath());}
    return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
   }
   public void onPageFinished(WebView v,String url){trace("PAGE "+url);}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onConsoleMessage(ConsoleMessage m){trace(m.messageLevel()+" "+m.message()+" @"+m.sourceId()+":"+m.lineNumber());return true;}
  });
  web.loadUrl(ORIGIN+"home.html");
 }
 @Override public void onBackPressed(){web.evaluateJavascript("window.androidBack ? androidBack() : TwinHost.exit()",null);}
 @Override protected void onPause(){web.onPause();web.pauseTimers();super.onPause();}
 @Override protected void onResume(){super.onResume();web.resumeTimers();web.onResume();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
 final class Bridge {
  File store(String p)throws IOException{
   if(!p.matches("/(User/(0|1|shared)/[a-zA-Z0-9_.@-]+|build/ui-icons[01][.](png|json))")||p.contains(".."))throw new IOException("path");
   File f=new File(getFilesDir(),p.substring(1));
   Files.createDirectories(f.toPath().getParent());return f;
  }
  boolean asset(String p){return p.startsWith("/build/")&&!p.contains("..")&&!p.startsWith("/build/ui-icons");}
  byte[] readAll(InputStream in)throws IOException{
   try(InputStream s=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buf=new byte[16384];int n;
    while((n=s.read(buf))!=-1){if(out.size()+n>67108864)throw new IOException("limit");out.write(buf,0,n);}
    return out.toByteArray();
   }
  }
  @JavascriptInterface public boolean exists(String p){
   if(asset(p)){try(InputStream in=getAssets().open(p.substring(1))){return true;}catch(Exception e){return false;}}
   try{return store(p).isFile();}catch(Exception e){return false;}
  }
  @JavascriptInterface public String read(String p,boolean binary){
   try{byte[] b=asset(p)?readAll(getAssets().open(p.substring(1))):Files.readAllBytes(store(p).toPath());
    return binary?Base64.encodeToString(b,Base64.NO_WRAP):new String(b,UTF_8);
   }catch(Exception e){trace("read "+p+" "+e);return null;}
  }
  @JavascriptInterface public String write(String p,String data,boolean binary){
   try{
    File f=store(p),tmp=File.createTempFile("save",".tmp",f.getParentFile());
    try(FileOutputStream o=new FileOutputStream(tmp)){
     o.write(binary?Base64.decode(data,Base64.DEFAULT):data.getBytes(UTF_8));o.getFD().sync();
    }
    Files.move(tmp.toPath(),f.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);return "";
   }catch(Exception e){return e.toString();}
  }
  @JavascriptInterface public String op(String op,String a,String b){
   try{
    File x=store(a);
    if(op.equals("delete"))Files.deleteIfExists(x.toPath());
    else if(op.equals("copy"))Files.copy(x.toPath(),store(b).toPath(),StandardCopyOption.REPLACE_EXISTING);
    else if(op.equals("move"))Files.move(x.toPath(),store(b).toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
    else throw new IOException("operation");
    return "";
   }catch(Exception e){return e.toString();}
  }
  @JavascriptInterface public String stat(String p){
   try{File f=store(p);return f.length()+","+f.lastModified();}catch(Exception e){return "0,0";}
  }
  @JavascriptInterface public String digest(String s)throws Exception{
   byte[] raw=MessageDigest.getInstance("SHA-256").digest(s.getBytes(UTF_8));
   StringBuilder b=new StringBuilder();for(byte x:raw)b.append(String.format(Locale.ROOT,"%02x",x&255));return b.toString();
  }
  @JavascriptInterface public String inflate(String b)throws Exception{
   return new String(readAll(new InflaterInputStream(new ByteArrayInputStream(Base64.decode(b,Base64.DEFAULT)))),UTF_8);
  }
  @JavascriptInterface public void exit(){runOnUiThread(()->finish());}
 }
}
