#!/usr/bin/env node
// Tests Android verifier on ordinary JVM using the SDK stub only for types.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {generateKeyPairSync,sign}=require('node:crypto');
const {JAVA_HOME,ANDROID_HOME}=process.env;
if(!JAVA_HOME||!ANDROID_HOME)throw Error('Set JAVA_HOME and ANDROID_HOME (SDK platform 35)');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wwatcher-android-update-test-'));
const java=path.join(__dirname,'../native/android/app/src/main/java/io/github/romantrnt/wwatcher');
const jar=path.join(ANDROID_HOME,'platforms/android-35/android.jar');
const key=generateKeyPairSync('rsa',{modulusLength:3072});
const fixture=(code,edit=x=>x)=>{
 const h='a'.repeat(64);
 const b=Buffer.from(edit('wwatcher-update-v1\ntag=v0.1.0-rc.2\ncode='+code+'\nlinux_size=111\nlinux_sha256='+h+'\nwindows_size=222\nwindows_sha256='+h+'\nandroid_size=333\nandroid_sha256='+h+'\n'));
 return Buffer.concat([Buffer.from(sign('sha256',b,key.privateKey).toString('base64')+'\n'),b]);
};
try{
 fs.writeFileSync(path.join(tmp,'public.der'),key.publicKey.export({format:'der',type:'spki'}));
 fs.writeFileSync(path.join(tmp,'ok'),fixture(2));
 fs.writeFileSync(path.join(tmp,'downgrade'),fixture(1));
 const bad=fixture(2);bad[bad.length-2]=98;fs.writeFileSync(path.join(tmp,'bad'),bad);
 fs.writeFileSync(path.join(tmp,'duplicated'),fixture(2,x=>x+x));
 fs.writeFileSync(path.join(tmp,'oversize'),fixture(2,x=>x.replace('android_size=333','android_size=536870913')));
 fs.writeFileSync(path.join(tmp,'Verify.java'),`
package io.github.romantrnt.wwatcher;
import java.nio.file.*;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
public final class Verify {
 public static void main(String[] args) throws Exception {
  var p=Path.of(args[0]);
  var key=KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Files.readAllBytes(p.resolve("public.der"))));
  var valid=Updates.verify(Files.readAllBytes(p.resolve("ok")),"v0.1.0-rc.2",1,2,"v0.1.0-rc.1",key);
  if(valid.code!=2||valid.bytes!=333||!valid.name.equals("wwatcher-0.1.0-android-release.apk")) throw new AssertionError();
  for(String f:new String[]{"downgrade","bad","duplicated","oversize"}) {
   try{Updates.verify(Files.readAllBytes(p.resolve(f)),"v0.1.0-rc.2",1,2,"v0.1.0-rc.1",key);throw new AssertionError(f);}
   catch(SecurityException rejected){}
  }
  for(int floor:new int[]{3,400}){
   try{Updates.verify(Files.readAllBytes(p.resolve("ok")),"v0.1.0-rc.2",1,floor,"v0.1.0-rc.1",key);throw new AssertionError("replay");}
   catch(SecurityException rejected){}
  }
  try{Updates.verify(Files.readAllBytes(p.resolve("ok")),"v0.1.0-rc.3",1,1,"v0.1.0-rc.1",key);throw new AssertionError("tag mismatch");}
  catch(SecurityException rejected){}
  long now=1700000000000L;
  if(UpdateDiscovery.shouldDiscover(now,"v0.1.0","v0.1.0",now))throw new AssertionError("cooldown");
  if(!UpdateDiscovery.shouldDiscover(now,"v0.1.0","v0.2.0",now))throw new AssertionError("new build cooldown");
  if(!UpdateDiscovery.shouldDiscover(now-UpdateDiscovery.INTERVAL_MS,"v0.1.0","v0.1.0",now))throw new AssertionError("expired cooldown");
  if(!UpdateDiscovery.availableHint("v0.1.0-rc.2","v0.1.0-rc.1").equals("v0.1.0-rc.2"))throw new AssertionError("verified update notice");
  if(!UpdateDiscovery.availableHint("v0.2.0-rc.1","v0.1.0").isEmpty())throw new AssertionError("stable channel");
  System.out.println("Android verifier: accepted Node-signed fixture; rejected tampering, schema errors, rollback, replay and tag mismatch. Discovery cooldown and channel policy passed.");
 }
}
`);
 execFileSync(path.join(JAVA_HOME,'bin/javac'),['--release','17','-cp',jar,'-d',tmp,...['Updates.java','UpdateTrust.java','Releases.java','UpdateDiscovery.java'].map(f=>path.join(java,f)),path.join(tmp,'Verify.java')],{stdio:'inherit'});
 execFileSync(path.join(JAVA_HOME,'bin/java'),['-cp',tmp+path.delimiter+jar,'io.github.romantrnt.wwatcher.Verify',tmp],{stdio:'inherit'});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
