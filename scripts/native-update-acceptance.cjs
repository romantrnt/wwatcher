#!/usr/bin/env node
// Uses real built packages with an in-memory test manifest key and fixture HTTPS transport.
// Never changes the production pin, publishes metadata, or opens a Windows executable.
const fs=require('node:fs/promises'), sync=require('node:fs');
const path=require('node:path'), assert=require('node:assert/strict');
const {Readable}=require('node:stream');
const {generateKeyPairSync,createPublicKey,createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {verifyManifest,verifyFile,checkSigned,downloadVerified,replaceAppImage}=require('../native/desktop/update.cjs');
const {makeEnvelope}=require('./native-update-manifest.cjs');
const {version}=require('../native/desktop/releases.cjs');
const [baseDir,nextDir,tag,codeText,outputDir]=process.argv.slice(2);
if(!baseDir||!nextDir||!version(tag)||!/^\d+$/.test(codeText)||!outputDir)throw Error('Usage: native-update-acceptance.cjs <published-dir> <candidate-dir> <vTAG> <code> <new-evidence-dir>');
const code=+codeText;
async function sha(file){const h=createHash('sha256');for await(const c of sync.createReadStream(file))h.update(c);return h.digest('hex');}
function apkIdentity(file){
 const sdk=process.env.ANDROID_HOME;if(!sdk)throw Error('Set ANDROID_HOME with build-tools 35.0.0');
 const tools=path.join(sdk,'build-tools/35.0.0');
 const sig=execFileSync(path.join(tools,'apksigner'),['verify','--print-certs',file],{encoding:'utf8'});
 const cert=[...sig.matchAll(/^Signer #\d+ certificate SHA-256 digest: ([a-f0-9]{64})\s*$/gm)];assert.equal(cert.length,1);
 const info=execFileSync(path.join(tools,'aapt'),['dump','badging',file],{encoding:'utf8'});
 assert.ok(info.includes("package: name='io.github.romantrnt.wwatcher'"));assert.ok(!info.includes('application-debuggable'));
 return {cert:cert[0][1],info};
}
(async()=>{
 await fs.mkdir(outputDir,{recursive:false,mode:0o700});
 const key=createPublicKey(await fs.readFile(path.join(__dirname,'../native/desktop/update-public.pem')));
 const base=verifyManifest(await fs.readFile(path.join(baseDir,'update-manifest.txt')),key);
 for(const a of Object.values(base.assets))await verifyFile(path.join(baseDir,a.name),a);
 const oldApk=apkIdentity(path.join(baseDir,base.assets.android.name));
 const fixtureKeys=generateKeyPairSync('rsa',{modulusLength:3072});
 const {bytes}=await makeEnvelope(nextDir,tag,code,fixtureKeys.privateKey);
 const next=verifyManifest(bytes,fixtureKeys.publicKey);
 assert.ok(code>base.code);
 const apk=apkIdentity(path.join(nextDir,next.assets.android.name));
 assert.equal(apk.cert,oldApk.cert);assert.equal(apk.cert,'322c7c3fe73c6cdb7477c10e7e8b6245be24350a5e6a45f138619fa1bdeecf71');
 assert.ok(apk.info.includes(`versionCode='${code}' versionName='${version(tag).slice(0,3).join('.')}'`));
 const checks=[];
 const fetchManifest=body=>async()=>new Response(body);
 const options={key:fixtureKeys.publicKey,buildTag:base.tag,buildCode:base.code};
 for(const body of [bytes.subarray(bytes.indexOf(10)+1),Buffer.concat([bytes.subarray(0,-1),Buffer.from('X')])])
  await assert.rejects(()=>checkSigned(tag,'linux',{...options,fetcher:fetchManifest(body)}));
 checks.push('unsigned and modified metadata rejected before download');
 await assert.rejects(()=>checkSigned(tag,'linux',{...options,floor:code+1,fetcher:fetchManifest(bytes)}));
 checks.push('authenticated replay floor rejects older candidate');
 const installed=path.resolve(outputDir,'installed');await fs.mkdir(installed,{mode:0o700});
 const target=path.join(installed,'wwatcher.AppImage');await fs.copyFile(path.join(baseDir,base.assets.linux.name),target);await fs.chmod(target,0o700);
 const profile=path.join(installed,'server.json');const originalProfile=JSON.stringify({acceptance:'existing profile marker'});await fs.writeFile(profile,originalProfile,{mode:0o600});
 for(const platform of ['linux','win32','android']){
  const candidate=await checkSigned(tag,platform,{...options,fetcher:fetchManifest(bytes)});
  const source=path.join(nextDir,candidate.asset.name);
  const cache=path.join(outputDir,'cache-'+platform);
  const beforeSha=await sha(target);
  const broken=async()=>new Response(Readable.toWeb(Readable.from((async function*(){let first=true;for await(const c of sync.createReadStream(source)){if(first){const b=Buffer.from(c);b[0]^=1;first=false;yield b;}else yield c;}})())));
  await assert.rejects(()=>downloadVerified(candidate.asset,cache,{fetcher:broken}));assert.deepEqual(await fs.readdir(cache),[]);
  assert.equal(await sha(target),beforeSha);assert.equal(await fs.readFile(profile,'utf8'),originalProfile);
  const fetched=await downloadVerified(candidate.asset,cache,{fetcher:async()=>new Response(Readable.toWeb(sync.createReadStream(source)))});
  await verifyFile(fetched.file,candidate.asset);
  if(platform==='linux'){
   const backup=await replaceAppImage(fetched.file,candidate.asset,target);
   await verifyFile(target,candidate.asset);await verifyFile(backup,base.assets.linux);
   assert.equal(await fs.readFile(profile,'utf8'),originalProfile);
   checks.push('real AppImage atomically replaced; original backup and profile marker preserved');
  }
  checks.push(`${platform}: real artifact staging passed; corrupted bytes rejected and cleaned`);
 }
 const report={baseTag:base.tag,baseCode:base.code,candidateTag:tag,candidateCode:code,androidCertificate:apk.cert,transport:'fixture HTTPS responses; ephemeral in-memory manifest key; production pin unchanged',candidateAssets:next.assets,checks,limits:['Linux replacement is exercised through the production updater function; native confirmation UI is separate','Windows payload is verified/staged here; no native Windows runtime claim','Android APK signatures verified by SDK; emulator runner covers PackageManager/installer'],linuxTarget:target};
 await fs.writeFile(path.join(outputDir,'acceptance.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
