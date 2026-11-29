// Real Linux AppImage, isolated copy/profile, local backend. No Android/Windows/network acceptance implied.
import assert from 'node:assert/strict';
import {mkdtemp,copyFile,mkdir,writeFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
import {enterHost,closeInitialSourceDialog} from './functional-ui-actions.mjs';
const appImage=process.env.WWATCHER_ELECTRON_APPIMAGE,out=process.env.WWATCHER_NATIVE_ARTIFACT_DIR;
assert(appImage&&out,'Set AppImage and a dedicated artifact directory');await mkdir(out,{recursive:true});
const dir=await mkdtemp(join(out,'isolated-')),copy=join(dir,'wwatcher.AppImage');await copyFile(appImage,copy);
const hash=createHash('sha256');for await(const chunk of createReadStream(copy))hash.update(chunk);const appSha=hash.digest('hex');if(process.env.WWATCHER_APPIMAGE_SHA256)assert.equal(appSha,process.env.WWATCHER_APPIMAGE_SHA256);
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${app.server.address().port}`;
let child,browser,desktopOutput='';const evidence={candidate:process.env.WWATCHER_CANDIDATE_SHA,appImageSha256:appSha,platform:'real Linux AppImage',localLoopback:true,checks:[],errors:[]};
async function stop(force=false){
 if(child&&child.exitCode===null){const exited=once(child,'exit');
  if(browser)for(const context of browser.contexts())for(const page of context.pages())await page.close({runBeforeUnload:true}).catch(()=>{});
  await Promise.race([exited,new Promise(r=>setTimeout(r,5000))]);
  if(child.exitCode===null){if(!force)throw new Error('Normal native window close did not exit; restart persistence is unverified');try{process.kill(-child.pid,'SIGTERM');}catch{}}
 }
 await browser?.close().catch(()=>{});browser=null;child=null;
}
async function launch(url){
 desktopOutput='';child=spawn(copy,['--appimage-extract-and-run',`--user-data-dir=${join(dir,'profile')}`,'--remote-debugging-port=0'],{env:{...process.env,WWATCHER_URL:url},detached:true,stdio:['ignore','pipe','pipe']});for(const stream of [child.stdout,child.stderr])stream.on('data',s=>desktopOutput+=s);
 const deadline=Date.now()+30000;let port;while(Date.now()<deadline){port=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(desktopOutput)?.[1];if(port)break;await new Promise(r=>setTimeout(r,100));}assert(port,'Own AppImage CDP port');browser=await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
 const context=browser.contexts()[0];context.setDefaultTimeout(15000);let page;
 for(let i=0;i<120;i++){page=context.pages().find(p=>p.url().startsWith(origin));if(page)break;await new Promise(r=>setTimeout(r,100));}assert(page,'Native remote view must use the agreed loopback origin');page.on('pageerror',e=>evidence.errors.push(e.message));await page.locator('#language .locale-trigger').waitFor();assert.equal(await page.evaluate(()=>typeof require+'/'+typeof process),'undefined/undefined');return page;
}
async function selected(page,language){await page.waitForFunction(l=>document.documentElement.lang===l,language,{timeout:15000});assert.equal((await page.locator('#language .locale-trigger').innerText()).trim(),{ru:'RU',en:'EN',zh:'中文'}[language]);await page.getByRole('listbox').waitFor({state:'hidden',timeout:5000});}
async function choose(page,language){await page.locator('#language .locale-trigger').click();await page.getByRole('option',{name:{ru:'Русский',en:'English',zh:'中文'}[language],exact:true}).click();await selected(page,language);await page.evaluate(()=>document.fonts.ready);}
try{
 let page=await launch(origin);await enterHost(page,origin);await closeInitialSourceDialog(page);const roomURL=page.url(),roomId=new URL(roomURL).pathname.split('/').at(-1),room=app.rooms.get(roomId);
 assert(room);assert.equal(await page.locator('#sourceDialog').evaluate(d=>d.open),false);evidence.emptyRoomHasNoAutoDialog=true;
 await page.locator('#showPeople').click();const control=page.getByRole('switch',{name:/только ведущий управляет видео/i});await control.click();await page.waitForFunction(()=>document.querySelector('#hostOnly').checked===true);for(let i=0;i<100&&!room.state.hostOnly;i++)await new Promise(r=>setTimeout(r,10));assert.equal(room.state.hostOnly,true);await page.keyboard.press('Escape');
 await page.locator('#settingsButton').click();await page.locator('#settings:modal').waitFor();await page.locator('#settings [role=radio][data-value=public]').click();await page.locator('#roomTitleInput').fill('Host restart acceptance');await page.locator('#saveRoomVisibility').click();await page.waitForFunction(()=>document.querySelector('#saveRoomVisibility').disabled&&!document.querySelector('#saveRoomVisibility').hasAttribute('aria-busy'));await page.keyboard.press('Escape');
 const before={activeHost:[...room.members.values()].some(m=>m.id===room.hostId&&m.ws?.readyState===1),hostOnly:room.state.hostOnly,visibility:room.state.visibility};assert(before.activeHost&&before.hostOnly&&before.visibility==='public');
 if(await page.locator('html').getAttribute('data-theme')!=='light'){await page.locator('#theme button').click();await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');}
 const appearance=await page.evaluate(()=>{const v=document.querySelector('#ambientAscii');return {theme:document.documentElement.dataset.theme,bodyBackground:getComputedStyle(document.body).backgroundColor,ambient:v?{currentSrc:v.currentSrc,readyState:v.readyState,paused:v.paused,currentTime:v.currentTime,poster:v.poster,frames:v.getVideoPlaybackQuality().totalVideoFrames}:null,resources:performance.getEntriesByType('resource').filter(r=>/devault.*\.(mp4|webp)/.test(r.name)).map(r=>({path:new URL(r.name).pathname,status:r.responseStatus,bytes:r.transferSize})),overflow:[...document.querySelectorAll('#roomDrawer,#roomChat,#chatForm')].map(e=>({id:e.id,clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,margin:getComputedStyle(e).margin}))};});
 await page.screenshot({path:join(out,'linux-empty-room-light.png')});evidence.before=before;evidence.appearance=appearance;
 await stop();page=await launch(roomURL);await page.waitForFunction(()=>!document.querySelector('#room').hidden||document.querySelector('#enterRoom').offsetWidth>0,null,{timeout:15000});const invitationGateAfterRestart=await page.locator('#enterRoom').isVisible();if(invitationGateAfterRestart)await page.locator('#enterRoom').click();await page.locator('#room').waitFor();await page.locator('#settingsButton').click();await page.locator('#settings:modal').waitFor();
 const after={invitationGateAfterRestart,activeHost:[...room.members.values()].some(m=>m.id===room.hostId&&m.ws?.readyState===1),hostOnly:room.state.hostOnly,visibility:room.state.visibility,hostVisibilityControl:await page.locator('#saveRoomVisibility').count()===1};evidence.after=after;await page.screenshot({path:join(out,'linux-room-role-after-restart.png')});assert(after.activeHost&&after.hostVisibilityControl,'Host identity/authority must survive normal native process restart');evidence.status='passed';
}catch(e){evidence.status='failed';evidence.failure=e.stack;evidence.desktopLog=desktopOutput.slice(-1500);process.exitCode=1;}
finally{await stop(true);await app.close();await writeFile(join(out,'identity-result.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));}
