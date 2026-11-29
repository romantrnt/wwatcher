package io.github.romantrnt.wwatcher;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.security.cert.Certificate;
import javax.net.ssl.HttpsURLConnection;

/** Emulator acceptance only; never included in the production APK. */
public final class UpdateAcceptance extends Instrumentation {
 private Bundle options;
 private byte[] served;
 // Explicit test-only geometry, with no text, draft, URL or credentials.
 private org.json.JSONObject geometry(android.view.View view)throws Exception {
  org.json.JSONObject value=new org.json.JSONObject();int[] xy=new int[2];view.getLocationOnScreen(xy);
  value.put("class",view.getClass().getName()).put("id",view.getId()).put("x",xy[0]).put("y",xy[1]).put("width",view.getWidth()).put("height",view.getHeight()).put("visibility",view.getVisibility());
  value.put("padding",new org.json.JSONArray(new int[]{view.getPaddingLeft(),view.getPaddingTop(),view.getPaddingRight(),view.getPaddingBottom()}));
  if(view.getId()!=android.view.View.NO_ID)try{value.put("resource",view.getResources().getResourceEntryName(view.getId()));}catch(Exception ignored){}
  if(view instanceof android.view.ViewGroup){org.json.JSONArray children=new org.json.JSONArray();android.view.ViewGroup group=(android.view.ViewGroup)view;for(int i=0;i<group.getChildCount();i++)children.put(geometry(group.getChildAt(i)));value.put("children",children);}
  return value;
 }
 private void captureLayout(MainActivity activity,File target)throws Exception {
  String[] value=new String[1];runOnMainSync(()->{try{value[0]=geometry(activity.getWindow().getDecorView()).toString();}catch(Exception e){value[0]="{}";}});
  try(FileOutputStream out=new FileOutputStream(target)){out.write(value[0].getBytes(java.nio.charset.StandardCharsets.UTF_8));}
 }
 @Override public void onCreate(Bundle args) { options=args==null?new Bundle():args;start(); }
 private byte[] asset(String name)throws Exception {
  try(InputStream in=getContext().getAssets().open(name);ByteArrayOutputStream out=new ByteArrayOutputStream()){in.transferTo(out);return out.toByteArray();}
 }
 private String hash(byte[] bytes)throws Exception {
  StringBuilder s=new StringBuilder();for(byte b:MessageDigest.getInstance("SHA-256").digest(bytes))s.append(String.format("%02x",b&255));return s.toString();
 }
 private Updates.Candidate candidate(byte[] bytes)throws Exception {
  return new Updates.Candidate("v0.2.1-rc.1","wwatcher-0.2.1-android-release.apk",hash(bytes),3,bytes.length);
 }
 private void require(boolean ok,String message){if(!ok)throw new AssertionError(message);}
 private void reject(Updates.Candidate c,byte[] bytes,Context context)throws Exception {
  served=bytes;
  try{File f=Updates.download(c,context);f.delete();throw new AssertionError("Untrusted APK accepted");}catch(SecurityException expected){}
 }
 @Override public void onStart() {
  Bundle result=new Bundle();
  try {
   Context context=getTargetContext();
   if("audio-input".equals(options.getString("mode"))) {
    require(android.os.Build.PRODUCT.contains("sdk"),"Disposable emulator required");
    require(context.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED,"Grant microphone through the app first");
    startActivitySync(new Intent(context,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    int minimum=android.media.AudioRecord.getMinBufferSize(48000,android.media.AudioFormat.CHANNEL_IN_MONO,android.media.AudioFormat.ENCODING_PCM_16BIT);
    android.media.AudioRecord recorder=new android.media.AudioRecord(android.media.MediaRecorder.AudioSource.VOICE_COMMUNICATION,48000,android.media.AudioFormat.CHANNEL_IN_MONO,android.media.AudioFormat.ENCODING_PCM_16BIT,Math.max(minimum,19200));
    try {
     result.putInt("initialization",recorder.getState());
     require(recorder.getState()==android.media.AudioRecord.STATE_INITIALIZED,"Native AudioRecord initialization failed");
     recorder.startRecording();result.putInt("recording",recorder.getRecordingState());
     short[] samples=new short[4800];int count=0;double energy=0;long deadline=System.nanoTime()+java.util.concurrent.TimeUnit.SECONDS.toNanos(2);
     while(System.nanoTime()<deadline&&count<4800){int n=recorder.read(samples,0,samples.length,android.media.AudioRecord.READ_NON_BLOCKING);if(n<0)throw new IllegalStateException("AudioRecord read error "+n);for(int i=0;i<n;i++)energy+=(double)samples[i]*samples[i];count+=n;if(n==0)Thread.sleep(20);}
     result.putInt("samples",count);result.putDouble("energy",energy);require(count>0,"No native audio input buffers");
     result.putString("checks","Disposable AVD AudioRecord input only; no audio saved or transmitted; not a physical microphone claim");
    } finally {if(recorder.getRecordingState()==android.media.AudioRecord.RECORDSTATE_RECORDING)recorder.stop();recorder.release();}
    finish(Activity.RESULT_OK,result);return;
   }
   if("room-contract".equals(options.getString("mode"))) {
    RoomContract contract=new RoomContract(context);
    String request="{\"version\":1,\"requestId\":\"android_1\",\"type\":\"playPause\",\"sourceVersion\":0}";
    require(contract.parse("request",request)!=null,"Valid room request rejected");
    require(contract.parse("request",request.replace("playPause","executeJavaScript"))==null,"Unknown command accepted");
    require(contract.parse("request",request.replace("\"sourceVersion\":0","\"sourceVersion\":-2"))==null,"Invalid source version accepted");
    require(contract.parse("request",request.replace("}",",\"script\":\"arbitrary\"}"))==null,"Extra command parameter accepted");
    require(contract.parse("request","{\"version\":1,\"requestId\":\"zh_1\",\"type\":\"chat\",\"text\":\"一起观看\"}")!=null,"Unicode plaintext rejected");
    require(contract.parse("snapshot","{\"version\":1,\"token\":\"forbidden\"}")==null,"Unbounded snapshot accepted");
    require(contract.parse("request","[".repeat(1000)+"]".repeat(1000))==null,"Excessive nesting accepted");
    result.putString("checks","Packaged room schema rejects unknown commands, extra fields, invalid versions and nesting; Unicode plaintext accepted; no Activity or network opened");
    finish(Activity.RESULT_OK,result);return;
   }
   if("ui-cdp".equals(options.getString("mode"))) {
    require(android.os.Build.PRODUCT.contains("sdk"),"Disposable emulator required");
    final String qaOrigin=options.getString("qaOrigin","https://10.0.2.2:19840/");
    require("https://10.0.2.2:19840/".equals(qaOrigin)||"https://10.0.2.2:19847/".equals(qaOrigin),"Explicit isolated QA origin required");
    runOnMainSync(()->android.webkit.WebView.setWebContentsDebuggingEnabled(true));
    MainActivity activity=(MainActivity)startActivitySync(new Intent(context,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    String[] url=new String[1];
    long readyDeadline=System.nanoTime()+java.util.concurrent.TimeUnit.SECONDS.toNanos(30);
    do {
     runOnMainSync(()->{try {
      var field=MainActivity.class.getDeclaredField("web");field.setAccessible(true);
      url[0]=((android.webkit.WebView)field.get(activity)).getUrl();
     }catch(Exception e){throw new RuntimeException(e);}});
     if(url[0]!=null && url[0].startsWith(qaOrigin))break;
     Thread.sleep(100);
    }while(System.nanoTime()<readyDeadline);
    require(url[0]!=null && url[0].startsWith(qaOrigin),"Open the trusted local QA origin through normal native settings first");
    File stop=new File(context.getCacheDir(),"stop-ui-qa");stop.delete();
    result.putString("checks","androidTest-only WebView inspection; release APK and TLS policy unchanged");
    result.putString("origin",qaOrigin);sendStatus(0,result);
    long deadline=System.nanoTime()+java.util.concurrent.TimeUnit.MINUTES.toNanos(20);
    File layout=new File(context.getCacheDir(),"native-qa-layout.json");long lastLayout=0;
    while(!stop.exists() && System.nanoTime()<deadline){
     if("1".equals(options.getString("nativeLayout")) && System.nanoTime()-lastLayout>java.util.concurrent.TimeUnit.SECONDS.toNanos(2)){captureLayout(activity,layout);lastLayout=System.nanoTime();}
     Thread.sleep(250);
    }
    runOnMainSync(()->android.webkit.WebView.setWebContentsDebuggingEnabled(false));
    finish(Activity.RESULT_OK,result);return;
   }
   if("client".equals(options.getString("mode"))) {
    MainActivity activity=(MainActivity)startActivitySync(new Intent(context,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    String[] ua=new String[4];long deadline=System.nanoTime()+java.util.concurrent.TimeUnit.SECONDS.toNanos(30);
    do {
     java.util.concurrent.CountDownLatch ready=new java.util.concurrent.CountDownLatch(1);
     runOnMainSync(()->{try {
      var field=MainActivity.class.getDeclaredField("web");field.setAccessible(true);android.webkit.WebView web=(android.webkit.WebView)field.get(activity);
      ua[0]=web.getSettings().getUserAgentString();
      web.evaluateJavascript("JSON.stringify({ua:navigator.userAgent,url:location.href,ready:document.readyState})",value->{try{
       var page=new org.json.JSONObject(new org.json.JSONTokener(value).nextValue().toString());
       ua[1]=page.getString("ua");ua[2]=page.getString("url");ua[3]=page.getString("ready");
      }catch(Exception e){ua[1]="invalid";ua[2]="";ua[3]="";}finally{ready.countDown();}});
     }catch(Exception e){throw new RuntimeException(e);}});
     require(ready.await(5,java.util.concurrent.TimeUnit.SECONDS),"WebView evaluation timed out");
     if(ua[2]!=null && ua[2].startsWith("https://") && "complete".equals(ua[3])) break;
     Thread.sleep(250);
    }while(System.nanoTime()<deadline);
    result.putString("settingsUserAgent",ua[0]);result.putString("navigatorUserAgent",ua[1]);result.putString("documentUrl",ua[2]);result.putString("documentState",ua[3]);
    require(ua[2]!=null && ua[2].startsWith("https://") && "complete".equals(ua[3]),"Committed HTTPS document not ready");
    require(ua[0].endsWith(" wwatcher/android") && ua[1].endsWith(" wwatcher/android"),"Android client layout suffix missing");
    result.putString("checks","real WebSettings and navigator identify Android layout; room URL and trust policies unchanged");
    finish(Activity.RESULT_OK,result);return;
   }
   require(context.getPackageManager().getPackageInfo(context.getPackageName(),0).getLongVersionCode()==2,"Install published code 2 baseline first");
   // Only the instrumentation process substitutes transport; production trust and PackageManager stay real.
   URL.setURLStreamHandlerFactory(protocol->"https".equals(protocol)?new URLStreamHandler(){
    @Override protected URLConnection openConnection(URL url){return new HttpsURLConnection(url){
     @Override public void connect(){} @Override public void disconnect(){} @Override public boolean usingProxy(){return false;}
     @Override public int getResponseCode(){return 200;}
     @Override public InputStream getInputStream(){return new ByteArrayInputStream(served);}
     @Override public String getCipherSuite(){return "acceptance fixture";}
     @Override public Certificate[] getLocalCertificates(){return null;}
     @Override public Certificate[] getServerCertificates(){return null;}
    };}
   }:null);
   byte[] valid=asset("valid.apk"),unsigned=asset("unsigned.apk");
   Updates.Candidate update=candidate(valid);
   served=valid;File verified=Updates.download(update,context);require(verified.isFile(),"Verified file missing");verified.delete();
   reject(candidate(unsigned),unsigned,context); // Correct hash: signer gate must reject.
   byte[] damaged=valid.clone();damaged[damaged.length/2]^=1;reject(update,damaged,context);
   File cache=new File(context.getCacheDir(),Updates.DIRECTORY);
   require(cache.listFiles()!=null&&cache.listFiles().length==0,"Rejected APK left in cache");
   context.getSharedPreferences("wwatcher",Context.MODE_PRIVATE).edit().putString("native_acceptance","preserve-through-update").commit();
   result.putString("checks","production APK accepted; unsigned APK rejected with correct SHA; corrupted APK rejected; failed staging cleaned");
   if("install".equals(options.getString("mode"))) {
    served=valid;File staged=Updates.download(update,context);
    MainActivity activity=(MainActivity)startActivitySync(new Intent(context,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    runOnMainSync(()->{try{
     var field=MainActivity.class.getDeclaredField("stagedUpdate");field.setAccessible(true);field.set(activity,staged);
     var method=MainActivity.class.getDeclaredMethod("installPending",boolean.class);method.setAccessible(true);method.invoke(activity,true);
    }catch(Exception e){throw new RuntimeException(e);}});
    result.putString("installer","normal installPending handler; awaiting Android permission and installer confirmation");
    sendStatus(0,result); // Keep provider alive until the operator confirms or cancels the system UI.
   }else finish(Activity.RESULT_OK,result);
  }catch(Throwable error){result.putString("failure",error.toString());finish(Activity.RESULT_CANCELED,result);}
 }
}
