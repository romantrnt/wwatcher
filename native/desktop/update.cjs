const {createHash, verify, createPublicKey, constants} = require('node:crypto');
const {COPYFILE_EXCL} = require('node:fs').constants;
const fs = require('node:fs/promises');
const {createReadStream} = require('node:fs');
const path = require('node:path');
const {BUILD_TAG, ORIGIN, version, compare} = require('./releases.cjs');
const KEYFILE = path.join(__dirname,'update-public.pem');
const CURRENT_CODE = 1;
const FORMAT = 'wwatcher-update-v1';
const MAX_MANIFEST = 16 * 1024;
const MAX_ASSET = 512 * 1024 * 1024;
const PLAN = Object.freeze({linux:'linux-x86_64.AppImage',win32:'win-x64.exe',android:'android-release.apk'});
const hostSet = new Set(['github.com','objects.githubusercontent.com','release-assets.githubusercontent.com']);
function assert(ok, reason) { if (!ok) throw Error(reason); }
function manifestUrl(tag) { assert(version(tag) && tag.startsWith('v'),'Unexpected release tag'); return ORIGIN + '/download/' + tag + '/update-manifest.txt'; }
function numeric(text, max) {
  assert(/^[1-9][0-9]{0,9}$/.test(text), 'Invalid update integer');
  const n = Number(text); assert(n <= max, 'Update integer outside bounds'); return n;
}
function verifyManifest(bytes, key) {
  assert(Buffer.isBuffer(bytes) && bytes.length > 0 && bytes.length <= MAX_MANIFEST,'Manifest outside bounds');
  const split = bytes.indexOf(10);
  assert(split > 0,'Missing update signature');
  const signed = bytes.subarray(split+1), sigText = bytes.subarray(0,split).toString('latin1');
  const sig = Buffer.from(sigText,'base64');
  assert(sig.length >= 256 && sig.toString('base64') === sigText,'Invalid signature encoding');
  assert(verify('sha256',signed,{key,padding:constants.RSA_PKCS1_PADDING},sig),'Invalid update signature');
  const p = signed.toString('latin1');
  const m = /^wwatcher-update-v1\ntag=([^\n]+)\ncode=([^\n]+)\nlinux_size=([^\n]+)\nlinux_sha256=([a-f0-9]{64})\nwindows_size=([^\n]+)\nwindows_sha256=([a-f0-9]{64})\nandroid_size=([^\n]+)\nandroid_sha256=([a-f0-9]{64})\n$/.exec(p);
  assert(m && m[0] === p,'Invalid update manifest layout');
  const tag = m[1], v=version(tag);
  assert(v && tag.startsWith('v'),'Invalid update version');
  const code = numeric(m[2], 2147483647);
  const make = (os,i) => {
    const name = 'wwatcher-' + v.slice(0,3).join('.') + '-' + PLAN[os];
    return {bytes:numeric(m[i],MAX_ASSET), sha256:m[i+1],name,url:ORIGIN+'/download/'+tag+'/'+name};
  };
  return {tag,version:v,code,assets:{linux:make('linux',3),win32:make('win32',5),android:make('android',7)}};
}
async function gitHubResponse(url,{timeout,fetcher=fetch}={}) {
  const signal = AbortSignal.timeout(timeout || 120000);
  for (let i=0;i<6;i++) {
    const parsed = new URL(url);
    assert(parsed.protocol === 'https:' && !parsed.port && !parsed.username && !parsed.password && hostSet.has(parsed.hostname),'Unexpected update host');
    const response = await fetcher(url,{redirect:'manual',signal,headers:{'user-agent':'wwatcher-update'}});
    if ([301,302,303,307,308].includes(response.status)) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      assert(location,'Missing update redirect');
      url = new URL(location,url).href; continue;
    }
    assert(response.ok && response.body,'Update download unavailable'); return response;
  }
  throw Error('Too many update redirects');
}
async function collect(response, limit) {
  let total=0;const chunks=[];
  for await (const chunk of response.body) {
    total+=chunk.length; assert(total<=limit,'Update response too large'); chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
async function checkSigned(tag,platform,{floor=0,buildTag=BUILD_TAG,buildCode=CURRENT_CODE,fetcher=fetch,key}={}) {
  const response = await gitHubResponse(manifestUrl(tag),{timeout:9000,fetcher});
  const verified = verifyManifest(await collect(response,MAX_MANIFEST),key || createPublicKey(await fs.readFile(KEYFILE)));
  const current=version(buildTag);
  assert(current && verified.tag === tag && compare(verified.version,current)>0 && verified.code>buildCode && verified.code>=floor && (current[3]!==3 || verified.version[3]===3),'Update is not newer or was rolled back');
  assert(verified.assets[platform],'Unsupported update platform');
  return {tag:verified.tag,code:verified.code,asset:verified.assets[platform]};
}
async function downloadVerified(asset,cache,{fetcher=fetch}={}) {
  await fs.mkdir(cache,{recursive:true,mode:0o700});
  const dir=await fs.mkdtemp(path.join(cache,'update-'));
  const file=path.join(dir,asset.name), f=await fs.open(file,'wx',0o600);
  try {
    try {
      const res=await gitHubResponse(asset.url,{fetcher});
      let bytes=0;const hash=createHash('sha256');
      for await (const chunk of res.body) {
        bytes+=chunk.length; assert(bytes<=asset.bytes,'Update exceeds signed size');
        hash.update(chunk); await f.writeFile(chunk);
      }
      assert(bytes===asset.bytes && hash.digest('hex')===asset.sha256,'Update size or SHA256 mismatch');
      await f.sync();
    } finally { await f.close(); }
    return {file,dir};
  } catch(e) { await fs.rm(dir,{recursive:true,force:true}); throw e; }
}
async function verifyFile(file,asset) {
  const h=createHash('sha256');let bytes=0;
  for await(const chunk of createReadStream(file)) {
    bytes+=chunk.length; assert(bytes<=asset.bytes,'Staged update exceeds signed size'); h.update(chunk);
  }
  assert(bytes===asset.bytes && h.digest('hex')===asset.sha256,'Staged update size or SHA256 mismatch');
}
async function replaceAppImage(source,asset,target) {
  assert(path.isAbsolute(target) && target.endsWith('.AppImage'),'Running AppImage location not available');
  const parent=path.dirname(target);
  const [old,dir,resolved]=await Promise.all([fs.lstat(target),fs.lstat(parent),fs.realpath(target)]);
  const uid=process.getuid();
  assert(old.isFile() && old.nlink===1 && old.uid===uid && !(old.mode&0o022) && dir.isDirectory() && dir.uid===uid && !(dir.mode&0o022) && resolved===path.normalize(target),'AppImage or folder not safely user-owned');
  const stage=await fs.mkdtemp(path.join(parent,'.wwatcher-update-'));
  const next=path.join(stage,'new'), backup=path.join(stage,'previous.AppImage');
  let swapped=false;
  try {
    await fs.copyFile(source,next,COPYFILE_EXCL);
    await verifyFile(next,asset);
    await fs.chmod(next,old.mode&0o755);
    await fs.copyFile(target,backup,COPYFILE_EXCL);
    await fs.chmod(backup,0o700);
    for(const f of [next,backup]) { const handle=await fs.open(f,'r');try{await handle.sync();}finally{await handle.close();} }
    const current=await fs.lstat(target);
    assert(current.ino===old.ino && current.dev===old.dev && current.nlink===1 && current.size===old.size && current.mtimeMs===old.mtimeMs,'AppImage changed during update');
    await fs.rename(next,target);
    swapped=true;
    for(const suffix of [stage,parent]) {const handle=await fs.open(suffix,'r');try{await handle.sync();}finally{await handle.close();}}
    return backup;
  } catch(e) { if(!swapped) await fs.rm(stage,{recursive:true,force:true}); else return backup; throw e; }
}
module.exports = {FORMAT,MAX_MANIFEST,MAX_ASSET,PLAN,CURRENT_CODE,verifyManifest,manifestUrl,gitHubResponse,checkSigned,downloadVerified,verifyFile,replaceAppImage};
