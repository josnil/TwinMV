using System;
using System.IO;
using System.Text;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;

// APK Signature Scheme v2 for the ZIP32 stream produced by compile.cjs.
// https://source.android.com/docs/security/features/apksigning/v2
internal static class Sign {
 static byte[] Cat(params byte[][] parts){
  using(var b=new MemoryStream()){foreach(var p in parts)b.Write(p,0,p.Length);return b.ToArray();}
 }
 static byte[] I(int n){return BitConverter.GetBytes(n);}
 static byte[] L(long n){return BitConverter.GetBytes(n);}
 static byte[] Field(byte[] b){return Cat(I(b.Length),b);}
 static byte[] Seq(byte[] b){return Field(Field(b));}
 static byte[] DerSequence(byte[] b){
  if(b.Length>65535||b.Length<256)throw new IOException("签名公钥长度错误");
  return Cat(new byte[]{0x30,0x82,(byte)(b.Length>>8),(byte)b.Length},b);
 }
 static X509Certificate2 Identity(){
  string dir=Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA"),"TwinMV-Android");
  Directory.CreateDirectory(dir);
  if((File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)throw new IOException("签名目录不支持链接");
  string file=Path.Combine(dir,"identity.dat");
  if(!File.Exists(file)){
   using(var rsa=new RSACng(3072)){
    var request=new CertificateRequest("CN=TwinMV Local Android",rsa,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
    using(var cert=request.CreateSelfSigned(DateTimeOffset.UtcNow.AddDays(-1),DateTimeOffset.UtcNow.AddYears(30))){
     var data=ProtectedData.Protect(cert.Export(X509ContentType.Pfx,""),null,DataProtectionScope.CurrentUser);
     using(var stream=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None))stream.Write(data,0,data.Length);
    }
   }
  }
  if((File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0)throw new IOException("签名文件不支持链接");
  var pfx=ProtectedData.Unprotect(File.ReadAllBytes(file),null,DataProtectionScope.CurrentUser);
  return new X509Certificate2(pfx,"",X509KeyStorageFlags.EphemeralKeySet);
 }
 static byte[] Read(Stream f,int n){
  byte[] b=new byte[n];int count=0;
  while(count<n){int read=f.Read(b,count,n-count);if(read==0)throw new EndOfStreamException();count+=read;}
  return b;
 }
 static byte[] Digest(Stream f,long cd,int length){
  using(var sha=SHA256.Create())using(var chunks=new MemoryStream()){
   f.Position=0;
   foreach(long section in new long[]{cd,length,22}){
    long left=section;
    while(left>0){
     int n=(int)Math.Min(left,1048576L);
     var h=sha.ComputeHash(Cat(new byte[]{0xa5},I(n),Read(f,n)));
     chunks.Write(h,0,h.Length);left-=n;
    }
   }
   return sha.ComputeHash(Cat(new byte[]{0x5a},I((int)(chunks.Length/32)),chunks.ToArray()));
  }
 }
 static byte[] Block(byte[] hash){
  using(var cert=Identity())using(var key=cert.GetRSAPrivateKey()){
   var alg=I(0x103);
   var data=Cat(Seq(Cat(alg,Field(hash))),Seq(cert.RawData),I(0));
   var sig=key.SignData(data,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
   if(!key.VerifyData(data,sig,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1))throw new IOException("签名校验失败");
   // SubjectPublicKeyInfo for an RSA public key in a Windows certificate.
   var pk=cert.GetPublicKey();
   var info=DerSequence(Cat(new byte[]{0x30,13,6,9,42,134,72,134,247,13,1,1,1,5,0,3,0x82,(byte)((pk.Length+1)>>8),(byte)(pk.Length+1),0},pk));
   var pair=Cat(I(0x7109871a),Seq(Cat(Field(data),Seq(Cat(alg,Field(sig))),Field(info))));
   var size=L(pair.Length+32);
   return Cat(size,L(pair.Length),pair,size,Encoding.ASCII.GetBytes("APK Sig Block 42"));
  }
 }
 public static void Finish(string file){
  using(var f=File.Open(file,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){
   f.Position=f.Length-22;
   var tail=Read(f,22);
   int cd=BitConverter.ToInt32(tail,16),len=BitConverter.ToInt32(tail,12);
   if(BitConverter.ToInt32(tail,0)!=0x06054b50||cd<0||len<0||len>64*1024*1024||cd+(long)len+22!=f.Length)throw new IOException("APK 目录不完整");
   var block=Block(Digest(f,cd,len));
   f.Position=cd;var index=Read(f,len);
   I(cd+block.Length).CopyTo(tail,16);
   f.Position=cd;
   foreach(var b in new[]{block,index,tail})f.Write(b,0,b.Length);
   f.Flush(true);
  }
 }
}
