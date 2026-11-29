// Offline Google-byte fixture over the production room/Drive route; not a real Drive success.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const dir=await mkdtemp(join(tmpdir(),'wwatcher-drive-reconnect-'));
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=640x360:rate=24','-t','30','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',join(dir,'fixture.mp4')]);
const file=await readFile(join(dir,'fixture.mp4'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const app=createRoomServer({driveFetch:async(_url,{headers,signal})=>{
 const match=/^bytes=(\d+)-(\d+)$/.exec(headers.Range),start=Number(match[1]),end=Math.min(Number(match[2]),file.length-1);let at=start;
 const body=new ReadableStream({async pull(c){if(end-start>32)await delay(35);if(signal.aborted){c.error(new Error('aborted'));return;}if(at>end){c.close();return;}const next=Math.min(at+8192,end+1);c.enqueue(file.subarray(at,next));at=next;}});
 return new Response(body,{status:206,headers:{'Content-Type':'video/mp4','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${file.length}`}});
}});
await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
let a,b;let tickets=0;
try{
 const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 for(const c of contexts)await c.addInitScript(()=>{window.testSockets=[];window.WebSocket=class extends window.WebSocket{constructor(...args){super(...args);window.testSockets.push(this);}};});
 [a,b]=await Promise.all(contexts.map(c=>c.newPage()));
 b.on('request',r=>{if(r.method()==='POST'&&/\/drive$/.test(new URL(r.url()).pathname))tickets++;});
 await a.goto(`http://127.0.0.1:${app.server.address().port}`);await a.locator('#hostChoice').click();await a.waitForURL(/\/r\//);
 await a.locator('#sourceUrl').fill('https://drive.google.com/file/d/'+'A'.repeat(33)+'/view');await a.locator('#sourceForm button[name=open]').click();
 await a.waitForFunction(()=>(()=>{const v=document.querySelector('video');return v&&v.currentTime>.4&&!v.paused&&v.getVideoPlaybackQuality().totalVideoFrames>3;})());
 await b.goto(a.url());await b.locator('#enterRoom').click();await b.waitForFunction(()=>(()=>{const v=document.querySelector('video');return v&&v.currentTime>.4&&!v.paused&&v.getVideoPlaybackQuality().totalVideoFrames>3;})());
 const before=await b.locator('video').evaluate(v=>({time:v.currentTime,frames:v.getVideoPlaybackQuality().totalVideoFrames,buffered:Array.from({length:v.buffered.length},(_,i)=>[v.buffered.start(i),v.buffered.end(i)])}));
 const version=[...app.rooms.values()][0].state.sourceVersion;
 await b.evaluate(()=>window.testSockets.at(-1).close());
 await b.waitForFunction(()=>window.testSockets.length>1&&window.testSockets.at(-1).readyState===WebSocket.OPEN);
 await b.waitForFunction(t=>{const v=document.querySelector('video');return v&&!document.querySelector('#toggle').disabled&&!v.error&&!v.paused&&v.readyState>=3&&v.getVideoPlaybackQuality().totalVideoFrames>3&&v.currentTime>t+.5;},before.time,{timeout:12000});
 assert.equal([...app.rooms.values()][0].state.sourceVersion,version);
 assert(tickets>=2,'a revoked Drive ticket must be renewed on reconnect');
 const after=await b.locator('video').evaluate(v=>({time:v.currentTime,frames:v.getVideoPlaybackQuality().totalVideoFrames}));
 console.log(JSON.stringify({status:'passed',fixtureOnly:true,fileBytes:file.length,before,after,tickets}));
}catch(e){if(b)console.error(await b.evaluate(()=>({stage:document.querySelector('#stageTitle')?.textContent,hint:document.querySelector('#stageHint')?.textContent,video:(()=>{const v=document.querySelector('video');return v?{time:v.currentTime,error:v.error?.code,paused:v.paused}:null;})()})));console.error({tickets});console.error(e);process.exitCode=1;}
finally{await browser.close();await app.close();await rm(dir,{recursive:true,force:true});}
