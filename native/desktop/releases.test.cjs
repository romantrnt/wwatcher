const {test}=require('node:test');
const assert=require('node:assert/strict');
const {BUILD_TAG,ORIGIN,version,compare,bestRelease}=require('./releases.cjs');
function release(tag, suffix='-linux-x86_64.AppImage', patch={}) {
 const name='wwatcher-'+version(tag).slice(0,3).join('.')+suffix;
 return {tag_name:tag,draft:false,prerelease:tag.includes('-'),assets:[{name,browser_download_url:ORIGIN+'/download/'+tag+'/'+name,state:'uploaded',size:120}],...patch};
}
test('release checks compare numeric components, rc order and stable',()=>{
 assert.ok(compare(version('v0.1.10'),version('0.1.9'))>0);
 assert.ok(compare(version('v0.1.0'),version('v0.1.0-rc.9'))>0);
 assert.ok(compare(version('v0.1.0-rc.10'),version('v0.1.0-rc.9'))>0);
 assert.equal(version('nightly/latest'),null);
 assert.equal(version('v0.01.0'),null);
 const selected=bestRelease([release('v0.1.0-rc.9'),release('v0.1.0-rc.11'),release('v0.1.0')],'linux','v0.1.0-rc.1');
 assert.equal(selected.tag,'v0.1.0'); assert.equal(selected.newer,true);
 assert.equal(bestRelease([release(BUILD_TAG)],'linux').newer,false);
});
test('shows only uploaded official downloads for installed platform and channel',()=>{
 const fake=release('v0.9.0');fake.assets[0].browser_download_url='https://github.com.evil.example/'+fake.assets[0].name;
 const pending=release('v0.3.0');pending.assets[0].state='new';
 const valid=release('v0.1.1');
 const selected=bestRelease([fake,pending,release('v0.6.1-rc.1'),release('v0.5.1',undefined,{draft:true}),release('v0.2.0','-win-x64.exe'),valid],'linux','v0.1.0');
 assert.equal(selected.tag,valid.tag_name);
 assert.equal(bestRelease([fake,pending],'linux'),null);
 assert.equal(bestRelease([valid],'darwin'),null);
 assert.equal(bestRelease([release('v0.1.1','-android-release.apk')],'android','v0.1.0').newer,true);
});
