// Real Chromium tabs, cloned sessionStorage, restarts and auth failure recovery. Own server/profile only.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
import {enterHost,closeInitialSourceDialog} from './functional-ui-actions.mjs';
const out=process.env.IDENTITY_ARTIFACT_DIR;assert(out);await mkdir(out,{recursive:true});const profile=await mkdtemp(join(out,'profile-'));
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${app.server.address().port}`;
let context,page;const result={base:process.env.WWATCHER_CANDIDATE_SHA,identityOverlay:true,checks:[],errors:[]};const record=name=>result.checks.push(name);
async function launch(){context=await chromium.launchPersistentContext(profile,{executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});context.setDefaultTimeout(15000);await context.addInitScript(()=>{window.identitySockets=[];window.identityClosed=[];window.identityWelcome=null;window.WebSocket=class extends window.WebSocket{constructor(...args){super(...args);window.identitySockets.push(this);this.addEventListener('close',e=>window.identityClosed.push(e.code));this.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.type==='welcome')window.identityWelcome=m;});}};});context.on('page',p=>p.on('pageerror',e=>result.errors.push(e.message)));page=context.pages()[0];return page;}
const welcomed=async p=>{await p.waitForFunction(()=>window.identityWelcome!==null);return await p.evaluate(()=>window.identityWelcome.clientId);};
const joinGuest=async p=>{await p.locator('#enterRoom:not([disabled])').click();return await welcomed(p);};
const savedHash=p=>p.evaluate(async()=>{const raw=localStorage.getItem('wwatcher-room-member:'+location.pathname.split('/').at(-1))||'';return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))].map(x=>x.toString(16).padStart(2,'0')).join('');});
try{
 await launch();await enterHost(page,origin);await closeInitialSourceDialog(page);const roomURL=page.url(),roomId=new URL(roomURL).pathname.split('/').at(-1),room=app.rooms.get(roomId),hostId=await welcomed(page);assert.equal(hostId,room.hostId);const remembered=await savedHash(page);
 const noRawLockNames=await page.evaluate(async()=>{const roomId=location.pathname.split('/').at(-1),raw=JSON.parse(localStorage.getItem('wwatcher-room-member:'+roomId)).token;return !(await navigator.locks.query()).held.some(l=>l.name.includes(raw));});assert(noRawLockNames);record('primary host is remembered; lock names contain no bearer token');
 const guest=await context.newPage();await guest.goto(roomURL);const guestId=await joinGuest(guest);assert.notEqual(guestId,hostId);
 const popupPromise=context.waitForEvent('page');await page.evaluate(()=>window.open(location.href,'_blank'));const clone=await popupPromise;const cloneId=await joinGuest(clone);assert.notEqual(cloneId,hostId);assert.notEqual(cloneId,guestId);await page.waitForTimeout(1200);
 for(const p of [page,guest,clone])assert(!await p.evaluate(()=>window.identityClosed.includes(4001)));assert.equal(await savedHash(guest),remembered);record('ordinary and opener-cloned tabs get distinct identities with no credential replacement');
 await page.reload();assert.equal(await welcomed(page),hostId);await guest.reload();assert.equal(await welcomed(guest),guestId);record('primary and secondary reload retain their own identities');
 const socketCount=await page.evaluate(()=>window.identitySockets.length);await page.evaluate(()=>window.identitySockets.at(-1).close());await page.waitForFunction(n=>window.identitySockets.length>n&&window.identitySockets.at(-1).readyState===WebSocket.OPEN,socketCount);assert.equal(await welcomed(page),hostId);record('WS reconnect retains primary identity');
 await page.close();await guest.reload();assert.equal(await welcomed(guest),guestId);assert.notEqual(guestId,room.hostId);assert.equal(await savedHash(guest),remembered);record('secondary reload after primary close never becomes host or overwrites its credential');
 await context.close();context=null;await launch();await page.goto(roomURL);assert.equal(await welcomed(page),hostId);record('normal browser process restart restores host automatically');
 const lookup=origin+'/api/rooms/'+roomId;
 await page.route(lookup,route=>route.fulfill({status:503,contentType:'application/json',body:'{"exists":true}'}));await page.reload();assert.equal(await welcomed(page),hostId);assert.equal(await savedHash(page),remembered);await page.unroute(lookup);record('503 retains valid credential and role');
 await page.route(lookup,route=>route.abort('timedout'));await page.reload();assert.equal(await welcomed(page),hostId);assert.equal(await savedHash(page),remembered);await page.unroute(lookup);record('simulated network timeout retains valid credential and role');
 const other=await context.newPage();await other.goto(roomURL.replace('127.0.0.1','localhost'));const otherId=await joinGuest(other);assert.notEqual(otherId,hostId);record('different origins never inherit a remembered host');await other.close();
 await context.close();context=null;await launch();await context.addInitScript(id=>{sessionStorage.removeItem('room-member:'+id);sessionStorage.removeItem('room-member-secondary:'+id);localStorage.setItem('wwatcher-room-member:'+id,JSON.stringify({v:1,token:'Z'.repeat(24)}));},roomId);await page.goto(roomURL);await page.locator('#enterRoom:not([disabled])').waitFor();assert.equal(await page.evaluate(()=>window.identitySockets.length),0);assert.equal(await page.evaluate(id=>localStorage.getItem('wwatcher-room-member:'+id),roomId),null);assert.notEqual(await joinGuest(page),hostId);record('explicit invalid credential yields ordinary invitation gate without autojoining or host promotion');
 assert.deepEqual(result.errors,[]);result.status='passed';
}catch(e){result.status='failed';result.failure=e.stack;process.exitCode=1;}
finally{await context?.close();await app.close();await writeFile(join(out,'browser-identity-result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));}
