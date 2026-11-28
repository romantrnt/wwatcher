const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'), os=require('node:os'), path=require('node:path');
const {createHash, generateKeyPairSync, sign}=require('node:crypto');
const {verifyManifest,checkSigned,gitHubResponse,downloadVerified,verifyFile,replaceAppImage}=require('./update.cjs');
const {makeEnvelope,codeValue}=require('../../scripts/native-update-manifest.cjs');
const keys=generateKeyPairSync('rsa',{modulusLength:3072});
const TAG='v0.1.0-rc.2';
const body=Buffer.concat([Buffer.from([127,69,76,70,2,1,1,0,65,73,2,0]),Buffer.from('synthetic appimage bytes, not an executable')]);
const hash=createHash('sha256').update(body).digest('hex');
function envelope(tag=TAG,code=2,payloadEdit=p=>p) {
 const signed=Buffer.from(payloadEdit('wwatcher-update-v1\ntag='+tag+'\ncode='+code+'\nlinux_size='+body.length+'\nlinux_sha256='+hash+'\nwindows_size='+body.length+'\nwindows_sha256='+hash+'\nandroid_size='+body.length+'\nandroid_sha256='+hash+'\n'),'ascii');
 return Buffer.concat([Buffer.from(sign('sha256',signed,keys.privateKey).toString('base64')+'\n'),signed]);
}
const response=bytes=>async()=>new Response(bytes);
test('manifest verifies exact bytes, canonical fields, safe versions and derived names',()=>{
 const m=verifyManifest(envelope(),keys.publicKey);
 assert.equal(m.code,2); assert.equal(m.assets.linux.sha256,hash);
 assert.equal(m.assets.win32.url,'https://github.com/romantrnt/wwatcher/releases/download/v0.1.0-rc.2/wwatcher-0.1.0-win-x64.exe');
 const tamper=Buffer.from(envelope());tamper[tamper.length-2]=65;
 assert.throws(()=>verifyManifest(tamper,keys.publicKey),/signature/i);
 for(const edit of [x=>x.replace('linux_size=','linux_size=0'),x=>x+x,x=>x.replaceAll('\n','\r\n'),x=>x.replace('linux_size='+body.length,'linux_size=536870913')])
  assert.throws(()=>verifyManifest(envelope(TAG,2,edit),keys.publicKey));
 assert.throws(()=>verifyManifest(envelope('v0.01.0'),keys.publicKey));
 assert.throws(()=>verifyManifest(Buffer.alloc(17*1024),keys.publicKey));
 assert.equal(codeValue('2147483647'),2147483647);
 for(const x of ['00','1e2','2147483648','0'])assert.throws(()=>codeValue(x));
});
test('check rejects rollback, wrong tag, rc on stable and missing signature',async()=>{
 const check=(tag,options={})=>checkSigned(tag,'linux',{fetcher:response(envelope()),key:keys.publicKey,buildTag:"v0.1.0-rc.1",buildCode:1,...options});
 assert.equal((await check(TAG)).code,2);
 assert.equal((await check(TAG,{floor:2})).tag,TAG);
 await assert.rejects(()=>check(TAG,{floor:3}),/roll/);
 await assert.rejects(()=>check(TAG,{buildCode:2}),/newer/);
 await assert.rejects(()=>check(TAG,{buildTag:'v0.0.9'}),/newer/);
 await assert.rejects(()=>check('v0.1.0-rc.3'));
 await assert.rejects(()=>check(TAG,{fetcher:response(Buffer.from('unsigned\nbody'))}));
});
test('fetch permits GitHub release CDN only and bounds redirects',async()=>{
 const seen=[];
 const redirect=(loc)=>new Response(null,{status:302,headers:{location:loc}});
 const got=await gitHubResponse('https://github.com/release',{fetcher:async u=>{seen.push(u);return seen.length===1?redirect('https://release-assets.githubusercontent.com/asset'):new Response(body)}});
 assert.ok(got.ok); assert.equal(seen.length,2);
 for(const loc of ['http://github.com/','https://github.com.evil.example/','https://github.com@evil.example/','https://github.com:1234/'])
  await assert.rejects(()=>gitHubResponse('https://github.com/start',{fetcher:async()=>redirect(loc)}),/Unexpected/);
 await assert.rejects(()=>gitHubResponse('https://github.com/start',{fetcher:async()=>redirect('/next')}),/Too many/);
});
test('staging rejects excess, truncation and changed payload; Linux swap retains independent backup',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'wwatcher-test-update-'));
 try{
  const a=verifyManifest(envelope(),keys.publicKey).assets.linux;
  const cache=path.join(dir,'cache');
  for(const fake of [Buffer.concat([body,Buffer.from('X')]),body.subarray(1),Buffer.alloc(body.length)])
   await assert.rejects(()=>downloadVerified(a,cache,{fetcher:response(fake)}));
  assert.deepEqual(await fs.readdir(cache),[]);
  const staged=await downloadVerified(a, cache,{fetcher:response(body)});
  const old=path.join(dir,'wwatcher.AppImage');await fs.writeFile(old,'old inert bytes',{mode:0o700});
  const link=path.join(dir,'linked.AppImage');await fs.symlink(old,link);
  if(process.platform==='linux'){
   await assert.rejects(()=>replaceAppImage(staged.file,a,link),/safely/);
   const backup=await replaceAppImage(staged.file,a,old);
   assert.equal(await fs.readFile(backup,'utf8'),'old inert bytes');await verifyFile(old,a);
   assert.notEqual((await fs.stat(backup)).ino,(await fs.stat(old)).ino);
  }
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('release tool emits exact compatible format using inert files and ephemeral key',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'wwatcher-test-manifest-'));
 try{
  await fs.writeFile(path.join(dir,'wwatcher-0.1.0-linux-x86_64.AppImage'),body);
  await fs.writeFile(path.join(dir,'wwatcher-0.1.0-win-x64.exe'),'MZ synthetic inert file');
  await fs.writeFile(path.join(dir,'wwatcher-0.1.0-android-release.apk'),Buffer.from([80,75,3,4,0,0,0,0,0]));
  const signed=await makeEnvelope(dir,TAG,2,keys.privateKey);
  const m=verifyManifest(signed.bytes,keys.publicKey);
  for(const a of Object.values(m.assets))await verifyFile(path.join(dir,a.name),a);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
