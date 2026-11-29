#!/usr/bin/env node
// Run only in the checked-out release source with the intended existing key.
const fs=require('node:fs');
const fsp=require('node:fs/promises');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash,createPrivateKey,createPublicKey,sign,constants}=require('node:crypto');
const {version}=require('../native/desktop/releases.cjs');
const {verifyManifest,verifyFile,MAX_ASSET,PLAN,FORMAT}=require('../native/desktop/update.cjs');
const root=path.resolve(__dirname,'..');
const pinFile=path.join(root,'native/desktop/update-public.pem');
const androidPin=path.join(root,'native/android/app/src/main/java/io/github/romantrnt/wwatcher/UpdateTrust.java');
const manifestName='update-manifest.txt';
const cert='322c7c3fe73c6cdb7477c10e7e8b6245be24350a5e6a45f138619fa1bdeecf71';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const spki=k=>k.export({type:'spki',format:'der'});
function publicPin(file) {
 const pem=fs.readFileSync(file,'utf8');
 check(/^-----BEGIN PUBLIC KEY-----\r?\n/.test(pem),'Expected a public-only SubjectPublicKeyInfo PEM file');
 const key=createPublicKey(pem);
 check(key.asymmetricKeyType==='rsa' && key.asymmetricKeyDetails.modulusLength>=3072,'Expected RSA public key of at least 3072 bits');
 return key;
}
function pin(file) {
 const key=publicPin(file), pem=key.export({type:'spki',format:'pem'});
 const old=fs.readFileSync(pinFile,'utf8');
 check(!old.includes('BEGIN PUBLIC KEY') || spki(publicPin(pinFile)).equals(spki(key)),'Refusing to rotate an already-pinned manifest key');
 const java=fs.readFileSync(androidPin,'utf8');
 const b64=spki(key).toString('base64');
 const oldAndroid=/PUBLIC_KEY_B64 = "([^"]*)"/.exec(java)?.[1];
 check(oldAndroid!==undefined && (!oldAndroid || oldAndroid===b64),'Android pin mismatch; refusing key rotation');
 fs.writeFileSync(pinFile,pem);
 fs.writeFileSync(androidPin,java.replace(/PUBLIC_KEY_B64 = "[^"]*"/,'PUBLIC_KEY_B64 = "'+b64+'"'));
 console.log('Public update pin SHA256 '+createHash('sha256').update(spki(key)).digest('hex'));
}
function codeValue(value) {
 check(/^[1-9][0-9]{0,9}$/.test(value) && +value<=2147483647,'Invalid release code');
 return +value;
}
async function artifact(dir,tag,platform) {
 const parts=version(tag);check(parts&&tag.startsWith('v'),'Invalid version tag');
 const name='wwatcher-'+parts.slice(0,3).join('.')+'-'+PLAN[platform];
 const f=path.join(dir,name), file=await fsp.lstat(f);
 check(file.isFile() && file.size>0 && file.size<=MAX_ASSET,'Invalid artifact '+name);
 const header=Buffer.alloc(12), input=await fsp.open(f,'r');
 try{await input.read(header);}finally{await input.close();}
 const magic=platform==='linux' ? header.subarray(0,4).equals(Buffer.from([0x7f,69,76,70])) && header.subarray(8,11).equals(Buffer.from([65,73,2])) : platform==='win32' ? header.toString('ascii',0,2)==='MZ' : header.subarray(0,4).equals(Buffer.from([80,75,3,4]));
 check(magic,'Artifact magic mismatch: '+name);
 const hash=createHash('sha256');let bytes=0;
 for await(const chunk of fs.createReadStream(f)){bytes+=chunk.length;check(bytes<=file.size,'Artifact changed: '+name);hash.update(chunk);}
 check(bytes===file.size,'Artifact changed: '+name);
 return {name,file:f,bytes,sha256:hash.digest('hex')};
}
function signedApk(apk,tag,code) {
 const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT;
 check(sdk,'Set ANDROID_HOME with build-tools 35.0.0');
 const build=path.join(sdk,'build-tools','35.0.0');
 const signers=execFileSync(path.join(build,'apksigner'),['verify','--print-certs',apk],{encoding:'utf8'});
 const matches=[...signers.matchAll(/^Signer #\d+ certificate SHA-256 digest: ([a-f0-9]{64})\s*$/gm)];
 check(matches.length===1 && matches[0][1]===cert,'Android release APK must have the unchanged production signing certificate');
 const badging=execFileSync(path.join(build,'aapt'),['dump','badging',apk],{encoding:'utf8'});
 const appVersion=tag.slice(1); // Exact release tag, including its prerelease suffix.
 check(badging.includes("package: name='io.github.romantrnt.wwatcher' versionCode='"+code+"' versionName='"+appVersion+"'") && !badging.includes('application-debuggable'),'APK package, version or debug flag mismatch');
}
async function makeEnvelope(dir,tag,code,privateKey) {
 const records=await Promise.all(['linux','win32','android'].map(p=>artifact(dir,tag,p)));
 const [linux,win,android]=records;
 const p=Buffer.from([FORMAT,'tag='+tag,'code='+code,'linux_size='+linux.bytes,'linux_sha256='+linux.sha256,'windows_size='+win.bytes,'windows_sha256='+win.sha256,'android_size='+android.bytes,'android_sha256='+android.sha256,''].join('\n'),'ascii');
 const sig=sign('sha256',p,{key:privateKey,padding:constants.RSA_PKCS1_PADDING});
 return {bytes:Buffer.concat([Buffer.from(sig.toString('base64')+'\n','ascii'),p]),apk:android.file};
}
async function run() {
 const [command,a,b,c,d]=process.argv.slice(2);
 if(command==='pin' && a && !b) {pin(a);return;}
 if(command==='sign' && a && b && c && d) {
  const code=codeValue(b);
  const pub=publicPin(pinFile);
  const stat=fs.lstatSync(d);
  check(stat.isFile() && !(stat.mode&0o077) && (typeof process.getuid!=='function' || stat.uid===process.getuid()),'Private manifest key must be owner-controlled (0600 or stricter)');
  const key=createPrivateKey(fs.readFileSync(d));
  check(spki(createPublicKey(key)).equals(spki(pub)),'Private manifest key does not match pinned key');
  const apk=await artifact(c,a,'android');
  signedApk(apk.file,a,code);
  const result=await makeEnvelope(c,a,code,key);
  const manifest=verifyManifest(result.bytes,pub);
  for(const x of Object.values(manifest.assets))await verifyFile(path.join(c,x.name),x);
  await fsp.writeFile(path.join(c,manifestName),result.bytes,{flag:'wx',mode:0o644});
  console.log('Signed all three verified artifacts for '+a+' (code '+code+').');return;
 }
 if(command==='verify' && a && !b) {
  const m=verifyManifest(await fsp.readFile(path.join(a,manifestName)),publicPin(pinFile));
  for(const x of Object.values(m.assets)) await verifyFile(path.join(a,x.name),x);
  signedApk(path.join(a,m.assets.android.name),m.tag,m.code);
  console.log('Pinned signature, all asset hashes and production APK verified: '+m.tag+' (code '+m.code+').');return;
 }
 throw Error('Usage: native-update-manifest.cjs pin <public.pem> | sign <vTAG> <code> <artifact-dir> <private.pem> | verify <artifact-dir>');
}
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={makeEnvelope,codeValue};
