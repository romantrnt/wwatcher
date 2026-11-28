/* Run: PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/browser-smoke.mjs */
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import { pathToFileURL } from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const tmp=await mkdtemp(join(tmpdir(),'smotrelka-browser-'));
const fixture=join(tmp,'fixture.mp4');
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=256x144:rate=24','-t','30','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',fixture]);
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i',fixture,'-c','copy','-hls_time','2','-hls_playlist_type','vod',join(tmp,'vod.m3u8')]);
const mp4=await readFile(fixture);
const manifest=await readFile(join(tmp,'vod.m3u8'),'utf8');
const mediaFiles=new Map([['/test.mp4',[mp4,'video/mp4']],['/vod.m3u8',[Buffer.from(manifest),'application/vnd.apple.mpegurl']]]);
for(const seg of manifest.split('\n').filter(x=>x.endsWith('.ts')))mediaFiles.set('/'+seg,[await readFile(join(tmp,seg)),'video/mp2t']);
const media=createServer((req,res)=>{
  const item=mediaFiles.get(req.url);
  if(!item){res.writeHead(404).end();return;}
  const [bytes,type]=item;
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=range?+range[1]:0,end=range&&range[2]?Math.min(+range[2],bytes.length-1):bytes.length-1;
  if(start>end){res.writeHead(416).end();return;}
  res.writeHead(range?206:200,{'Content-Type':type,'Access-Control-Allow-Origin':'*','Accept-Ranges':'bytes','Content-Length':end-start+1,...(range?{'Content-Range':`bytes ${start}-${end}/${bytes.length}`}:{})});
  res.end(bytes.subarray(start,end+1));
});
const room=createRoomServer();
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(s.address().port)));
const [roomPort,mediaPort]=await Promise.all([listen(room.server),listen(media)]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--host-resolver-rules=MAP media.example 127.0.0.1','--no-proxy-server','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{
  const one=await browser.newContext({viewport:{width:1220,height:900}});
  const two=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  const a=await one.newPage(),b=await two.newPage();
  const errors=[];
  for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
  const origin='http://127.0.0.1:'+roomPort;
  const video='http://media.example:'+mediaPort+'/test.mp4';
  await a.goto(origin);await a.locator('#firstUrl').fill(video);
  await a.locator('#start button').click();
  await a.waitForURL(/\/r\//);
  await a.waitForFunction(()=>!document.querySelector('#toggle').disabled);
  await a.locator('#toggle').click();
  await a.waitForFunction(()=>document.querySelector('video').currentTime>1);
  await b.goto(a.url());await b.waitForFunction(()=>document.querySelector('video')?.currentTime>1);
  const at=await a.locator('video').evaluate(v=>v.currentTime),bt=await b.locator('video').evaluate(v=>v.currentTime);
  assert(Math.abs(at-bt)<1.2,`late join skew ${at} / ${bt}`);
  await b.locator('#toggle').click();
  for(const p of [a,b])await p.waitForFunction(()=>document.querySelector('video').paused);
  await a.locator('#seek').evaluate(s=>{s.value='12';s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));});
  for(const p of [a,b])await p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-12)<.3);
  await b.reload();await b.waitForFunction(()=>Math.abs((document.querySelector('video')?.currentTime??0)-12)<.3);
  await b.locator('#message').fill('слышно?'); await b.locator('#chat button').click();
  await a.getByText('слышно?',{exact:true}).waitFor();
  await a.locator('#invite').click();assert.equal(await a.locator('#inviteLink').inputValue(),b.url());
  const overflow=await b.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);
  await a.locator('#share button').first().click();
  await a.locator('#voice').click();
  await a.waitForFunction(()=>document.querySelector('#voice').getAttribute('aria-pressed')==='true');
  await b.waitForFunction(()=>document.querySelector('audio')?.srcObject?.getAudioTracks().length===1);
  await a.waitForFunction(()=>document.querySelector('#voiceStatus').textContent==='голос подключён');
  await a.locator('#sourceUrl').fill('http://media.example:'+mediaPort+'/vod.m3u8');
  await a.locator('#sourceForm button').click();
  for(const p of [a,b])await p.waitForFunction(()=>!document.querySelector('#toggle').disabled && document.querySelector('video').currentTime<1);
  await a.locator('#toggle').click();
  for(const p of [a,b])await p.waitForFunction(()=>document.querySelector('video').currentTime>1);
  await b.locator('#mute').click();
  assert.equal(await b.locator('video').evaluate(v=>v.muted),true);
  assert.equal(await a.locator('video').evaluate(v=>v.muted),false);
  assert.deepEqual(errors,[]);
  console.log('OK: 2 Chromium contexts; create/invite, late join, play/pause, seek, reload, chat, mobile width, test-microphone RTC, HLS source switch and local mute.');
} finally {
  await browser.close();
  await new Promise(r=>{media.close(r);media.closeAllConnections();});
  await new Promise(r=>room.server.close(r));
  await rm(tmp,{recursive:true,force:true});
}
