package io.github.romantrnt.wwatcher;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import java.util.Base64;
import java.security.PublicKey;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.net.ssl.HttpsURLConnection;

final class Updates {
 static final int MAX_MANIFEST=16*1024;
 static final int MAX_ASSET=512*1024*1024;
 static final String DIRECTORY="verified-updates";
 private static final Pattern PAYLOAD=Pattern.compile("wwatcher-update-v1\ntag=([^\\n]+)\ncode=([^\\n]+)\nlinux_size=([^\\n]+)\nlinux_sha256=([a-f0-9]{64})\nwindows_size=([^\\n]+)\nwindows_sha256=([a-f0-9]{64})\nandroid_size=([^\\n]+)\nandroid_sha256=([a-f0-9]{64})\n");
 static final class Candidate {
  final String tag, name, sha;
  final int code, bytes;
  Candidate(String tag,String name,String sha,int code,int bytes){this.tag=tag;this.name=name;this.sha=sha;this.code=code;this.bytes=bytes;}
 }
 static Candidate verify(byte[] bytes, String tag, int installed, int floor) throws Exception {
  if(UpdateTrust.PUBLIC_KEY_B64.isEmpty()) throw new SecurityException("Update public key has not been pinned");
  return verify(bytes,tag,installed,floor,Releases.BUILD_TAG,KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(UpdateTrust.PUBLIC_KEY_B64))));
 }
 static Candidate verify(byte[] bytes, String tag, int installed, int floor, String installedTag, PublicKey publicKey) throws Exception {
  if(bytes.length>MAX_MANIFEST) throw new SecurityException("Manifest too large");
  int newline=-1;for(int i=0;i<bytes.length;i++) if(bytes[i]==10){newline=i;break;}
  if(newline<=0) throw new SecurityException("Missing signature");
  String text=new String(bytes,0,newline,StandardCharsets.ISO_8859_1);
  byte[] sig=Base64.getDecoder().decode(text);
  if(sig.length<256 || !text.equals(Base64.getEncoder().encodeToString(sig))) throw new SecurityException("Bad signature encoding");
  byte[] signed=Arrays.copyOfRange(bytes,newline+1,bytes.length);
  java.security.Signature verifier=java.security.Signature.getInstance("SHA256withRSA");
  verifier.initVerify(publicKey);
  verifier.update(signed);
  if(!verifier.verify(sig)) throw new SecurityException("Bad update signature");
  Matcher m=PAYLOAD.matcher(new String(signed,StandardCharsets.ISO_8859_1));
  if(!m.matches() || !tag.equals(m.group(1))) throw new SecurityException("Manifest layout or URL mismatch");
  int[] version=Releases.version(tag), current=Releases.version(installedTag);
  if(version==null || current==null || !tag.startsWith("v") || Releases.compare(version,current)<=0 || (current[3]==3 && version[3]!=3)) throw new SecurityException("Version rollback or invalid channel");
  int code=number(m.group(2),Integer.MAX_VALUE);
  if(code<=installed || code<floor) throw new SecurityException("Update code rollback");
  number(m.group(3),MAX_ASSET); number(m.group(5),MAX_ASSET);
  return new Candidate(tag,"wwatcher-"+version[0]+"."+version[1]+"."+version[2]+"-android-release.apk",m.group(8),code,number(m.group(7),MAX_ASSET));
 }
 private static int number(String text,int max) {
  if(text==null || !text.matches("[1-9][0-9]{0,9}")) throw new SecurityException("Invalid integer");
  long n=Long.parseLong(text);if(n>max) throw new SecurityException("Integer outside bounds");return (int)n;
 }
 private static HttpsURLConnection response(String href) throws Exception {
  URL u=new URL(href);
  for(int i=0;i<6;i++) {
   String host=u.getHost();
   if(!"https".equals(u.getProtocol()) || u.getUserInfo()!=null || (u.getPort()!=-1 && u.getPort()!=443) ||
    !(host.equals("github.com") || host.equals("objects.githubusercontent.com") || host.equals("release-assets.githubusercontent.com"))) throw new SecurityException("Unexpected download host");
   HttpsURLConnection c=(HttpsURLConnection)u.openConnection();
   try {
    c.setConnectTimeout(8000);c.setReadTimeout(12000);c.setInstanceFollowRedirects(false);c.setRequestProperty("User-Agent","wwatcher-update");
    int code=c.getResponseCode();
    if(code==200) return c;
    if(code!=301 && code!=302 && code!=303 && code!=307 && code!=308) throw new IllegalStateException("Asset unavailable");
    String next=c.getHeaderField("Location");
    if(next==null) throw new SecurityException("Invalid redirect");
    u=new URL(u,next);
   } catch(Exception e){c.disconnect();throw e;}
   c.disconnect();
  }
  throw new SecurityException("Too many redirects");
 }
 static Candidate check(String tag, Context context, int floor) throws Exception {
  if(Releases.version(tag)==null || !tag.startsWith("v")) throw new SecurityException("Invalid GitHub tag");
  PackageInfo installed=context.getPackageManager().getPackageInfo(context.getPackageName(),signFlag());
  if(!UpdateTrust.APK_CERT_SHA256.equals(signer(installed))) throw new SecurityException("Installed APK is not signed by production key");
  HttpsURLConnection conn=response(Releases.ORIGIN+"/download/"+tag+"/update-manifest.txt");
  try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()) {
   long deadline=android.os.SystemClock.elapsedRealtime()+20000;
   byte[] b=new byte[4096];for(int n;(n=in.read(b))!=-1;){if(out.size()+n>MAX_MANIFEST || android.os.SystemClock.elapsedRealtime()>deadline)throw new SecurityException("Manifest exceeds size/time limit");out.write(b,0,n);}
   return verify(out.toByteArray(),tag,code(installed),floor);
  } finally {conn.disconnect();}
 }
 static File download(Candidate candidate,Context context) throws Exception {
  File dir=new File(context.getCacheDir(),DIRECTORY);if(!dir.isDirectory() && !dir.mkdir()) throw new IllegalStateException("Cannot create update cache");
  File staged=File.createTempFile("wwatcher-",".apk",dir);
  boolean complete=false;
  try {
   HttpsURLConnection c=response(Releases.ORIGIN+"/download/"+candidate.tag+"/"+candidate.name);
   try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(staged)) {
    MessageDigest md=MessageDigest.getInstance("SHA-256");byte[] b=new byte[32768];int seen=0;
    long deadline=android.os.SystemClock.elapsedRealtime()+120000;
    for(int n;(n=in.read(b))!=-1;) {
     seen+=n;if(seen>candidate.bytes || Thread.currentThread().isInterrupted() || android.os.SystemClock.elapsedRealtime()>deadline)throw new SecurityException("Download exceeds size/time limit");
     md.update(b,0,n);out.write(b,0,n);
    }
    if(seen!=candidate.bytes || !candidate.sha.equals(hex(md.digest()))) throw new SecurityException("APK checksum or size mismatch");
    out.getFD().sync();
   } finally {c.disconnect();}
   PackageInfo apk=context.getPackageManager().getPackageArchiveInfo(staged.getPath(),signFlag());
   if(apk==null || !context.getPackageName().equals(apk.packageName) || code(apk)!=candidate.code ||
      !UpdateTrust.APK_CERT_SHA256.equals(signer(apk)) || apk.applicationInfo==null ||
      (apk.applicationInfo.flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0) throw new SecurityException("APK identity, code, signer or variant mismatch");
   int[] tag=Releases.version(candidate.tag);
   String expected=tag[0]+"."+tag[1]+"."+tag[2];
   if(!expected.equals(apk.versionName)) throw new SecurityException("APK versionName mismatch");
   complete=true;return staged;
  } finally {if(!complete)staged.delete();}
 }
 private static int signFlag(){return Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;}
 @SuppressWarnings("deprecation") private static int code(PackageInfo info){long n=Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode;if(n<1 || n>Integer.MAX_VALUE)throw new SecurityException("APK version code out of range");return (int)n;}
 @SuppressWarnings("deprecation") private static String signer(PackageInfo info)throws Exception {
  Signature[] signatures=Build.VERSION.SDK_INT>=28 && info.signingInfo!=null?info.signingInfo.getApkContentsSigners():info.signatures;
  if(signatures==null || signatures.length!=1) return "";
  return hex(MessageDigest.getInstance("SHA-256").digest(signatures[0].toByteArray()));
 }
 private static String hex(byte[] bytes){StringBuilder out=new StringBuilder();for(byte b:bytes){int v=b&255;out.append(Character.forDigit(v>>>4,16)).append(Character.forDigit(v&15,16));}return out.toString();}
}
