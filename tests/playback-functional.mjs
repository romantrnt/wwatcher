// Optional WWATCHER_ELECTRON_APPIMAGE uses a disposable AppImage copy/profile; its media fixture stays HTTP.
// Fixtures only. Run with PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/playback-functional.mjs
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,copyFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createServer as secureServer} from 'node:https';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const temp=await mkdtemp(join(tmpdir(),'wwatcher-playback-'));
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=256x144:rate=24','-t','18','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',join(temp,'fixture.mp4')]);
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-i',join(temp,'fixture.mp4'),'-c','copy','-hls_time','2','-hls_playlist_type','vod',join(temp,'vod.m3u8')]);
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',join(temp,'key.pem'),'-out',join(temp,'cert.pem'),'-subj','/CN=media.example','-days','1'],{stdio:'ignore'});
const mp4=await readFile(join(temp,'fixture.mp4')),manifest=await readFile(join(temp,'vod.m3u8'),'utf8');
const mediaFiles=new Map([['/first.mp4',[mp4,'video/mp4']],['/second.mp4',[mp4,'video/mp4']],['/vod.m3u8',[Buffer.from(manifest),'application/vnd.apple.mpegurl']]]);
for(const seg of manifest.split('\n').filter(x=>x.endsWith('.ts')))mediaFiles.set('/'+seg,[await readFile(join(temp,seg)),'video/mp2t']);
const serve=(req,res)=>{
  const item=mediaFiles.get(new URL(req.url,'http://media.example').pathname);
  if(!item)return res.writeHead(404).end();
  const [bytes,type]=item,range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start=range?+range[1]:0,end=range&&range[2]?Math.min(+range[2],bytes.length-1):bytes.length-1;
  if(start>end)return res.writeHead(416).end();
  res.writeHead(range?206:200,{'Content-Type':type,'Access-Control-Allow-Origin':'*','Accept-Ranges':'bytes','Content-Length':end-start+1,...(range?{'Content-Range':`bytes ${start}-${end}/${bytes.length}`}:{})});res.end(bytes.subarray(start,end+1));
};
const http=createServer(serve),https=secureServer({key:await readFile(join(temp,'key.pem')),cert:await readFile(join(temp,'cert.pem'))},serve);
const room=createRoomServer();
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r(s.address().port)));
const [roomPort,httpPort,httpsPort]=await Promise.all([listen(room.server),listen(http),listen(https)]);
const native=process.env.WWATCHER_ELECTRON_APPIMAGE;
const origin=`http://127.0.0.1:${roomPort}`,direct=`http://media.example:${httpPort}/first.mp4`,tls=native?`http://media.example:${httpPort}/second.mp4`:`https://media.example:${httpsPort}/second.mp4`,hls=`http://media.example:${httpPort}/vod.m3u8`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--host-resolver-rules=MAP media.example 127.0.0.1','--no-proxy-server']});
let a,b,desktop,desktopBrowser,desktopLog='';const results=[],errors=[];
const log=(phase,details={})=>{results.push({phase,...details});console.log(JSON.stringify(results.at(-1)));};
try {
  const contexts=await Promise.all([browser.newContext({ignoreHTTPSErrors:true}),browser.newContext({ignoreHTTPSErrors:true})]);
  let desktopContext;
  if(native){
    const copy=join(temp,'wwatcher.AppImage');await copyFile(native,copy);
    desktop=spawn(copy,['--appimage-extract-and-run',`--user-data-dir=${join(temp,'desktop-profile')}`,'--remote-debugging-port=0','--host-resolver-rules=MAP media.example 127.0.0.1','--no-proxy-server'],{env:{...process.env,WWATCHER_URL:origin},detached:true,stdio:['ignore','pipe','pipe']});
    for(const stream of [desktop.stdout,desktop.stderr])stream.on('data',chunk=>desktopLog+=chunk);
    const deadline=Date.now()+20000;let port;while(Date.now()<deadline){port=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(desktopLog)?.[1];if(port)break;await new Promise(r=>setTimeout(r,100));}
    assert(port,'AppImage must expose its own disposable debug port');
    desktopBrowser=await chromium.connectOverCDP(`http://127.0.0.1:${port}`);desktopContext=desktopBrowser.contexts()[0];
  }
  for(const context of [...contexts,...(desktopContext?[desktopContext]:[])])await context.addInitScript(()=>{
    window.testSockets=[];window.testState=null;
    window.WebSocket=class extends window.WebSocket {constructor(...args){super(...args);window.testSockets.push(this);this.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.state)window.testState=m.state;});}};
  });
  [a,b]=await Promise.all(contexts.map(c=>c.newPage()));
  if(desktopContext){await a.close();a=desktopContext.pages()[0]||await desktopContext.newPage();}
  for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
  const pages=[a,b];
  const ready=p=>p.waitForFunction(()=>!document.querySelector('#toggle').disabled,null,{timeout:12000});
  const playing=async ps=>Promise.all(ps.map(p=>p.waitForFunction(()=>{const v=document.querySelector('video');return v&&!v.paused&&v.currentTime>.5&&v.getVideoPlaybackQuality().totalVideoFrames>3;},null,{timeout:12000})));
  const seek=async(p,t)=>p.locator('#seek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},t);
  const choose=async(p,url,queue=false)=>{
    if(!await p.locator('#sourceDialog').isVisible())await p.locator('#chooseVideo').click();
    await p.locator('#sourceUrl').fill(url);await p.locator(`#sourceForm button[name=${queue?'queue':'open'}]`).click();
    if(queue)await p.keyboard.press('Escape');
  };
  const waitSource=(url,version)=>Promise.all(pages.map(p=>p.waitForFunction(({url,version})=>window.testState?.source?.url===url&&(!version||window.testState.sourceVersion>=version)&&!document.querySelector('#toggle').disabled,{url,version},{timeout:12000})));
  await a.goto(origin);await a.locator('#hostChoice').click();await a.waitForURL(/\/r\//);
  const roomURL=a.url();
  if(native)assert.equal(await a.evaluate(()=>typeof require+'/'+typeof process),'undefined/undefined');
  await choose(a,direct);await ready(a);await playing([a]);
  await b.goto(roomURL);await b.locator('#enterRoom').click();await ready(b);await b.locator('#mute').click();await playing([b]);
  const times=await Promise.all(pages.map(p=>p.locator('video').evaluate(v=>v.currentTime)));
  assert(Math.abs(times[0]-times[1])<1.2);log('http-start-and-late-join',{times});
  await b.locator('#toggle').click();await Promise.all(pages.map(p=>p.waitForFunction(()=>document.querySelector('video').paused)));
  await seek(a,8);await Promise.all(pages.map(p=>p.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-8)<.35)));
  log('pause-and-seek');
  const beforeToken=await b.evaluate(()=>sessionStorage.getItem('room-member:'+location.pathname.split('/').pop()));
  await b.reload();await ready(b);await b.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-8)<.35);
  assert.equal(await b.locator('video').evaluate(v=>v.paused),true);log('paused-reload');
  await b.evaluate(()=>window.testSockets.at(-1).close());
  await b.waitForFunction(()=>window.testSockets.length>1&&window.testSockets.at(-1).readyState===WebSocket.OPEN);
  assert.equal(await b.evaluate(()=>sessionStorage.getItem('room-member:'+location.pathname.split('/').pop())),beforeToken);
  await a.locator('#toggle').click();await playing(pages);log('websocket-reconnect-and-resume');
  await choose(a,hls,true);await Promise.all(pages.map(p=>p.waitForFunction(()=>window.testState.queue.length===1)));
  await b.locator('#showQueue').click();await b.locator('#queueNext').click();await b.keyboard.press('Escape');
  await waitSource(hls);await playing(pages);log('shared-queue-next-to-hls');
  await choose(a,tls,true);await seek(a,17.1);
  await waitSource(tls);await playing(pages);
  assert.equal((await a.evaluate(()=>window.testState.queue)).length,0);log(native?'single-end-advance-in-desktop':'single-end-advance-to-https');
  await a.locator('#toggle').click();await Promise.all(pages.map(p=>p.waitForFunction(()=>document.querySelector('video').paused)));
  await choose(a,direct);await waitSource(direct);log('manual-source-replacement');
  await choose(a,tls,true);const version=await a.evaluate(()=>window.testState.sourceVersion);
  await seek(a,17);await a.locator('#toggle').click();await a.waitForFunction(()=>document.querySelector('video').currentTime>17.1);
  await Promise.all(pages.map(p=>p.goto('about:blank')));
  const returnGap=Number(process.env.WWATCHER_RETURN_GAP_MS||6500);assert(returnGap>=1000&&returnGap<=15000);
  await new Promise(r=>setTimeout(r,returnGap));
  await a.goto(roomURL);await ready(a);
  await a.waitForFunction(({tls,version})=>window.testState.sourceVersion>version&&window.testState.source.url===tls,{tls,version},{timeout:5000});
  log('return-after-end-while-both-disconnected');
  assert.deepEqual(errors,[]);log('PASS',{fixtureOnly:true,desktopAppImage:Boolean(native),httpsFixture:!native,base:'4d14a110f0b2b8d8ce413e0cff4147a60e0b3dad'});
}catch(e){
  for(const [name,p] of [['host',a],['guest',b]])if(p&&!p.isClosed())console.error(name,await p.evaluate(()=>({state:window.testState,stage:document.querySelector('#stageTitle')?.textContent,hint:document.querySelector('#stageHint')?.textContent,video:(()=>{const v=document.querySelector('video');return v?{time:v.currentTime,duration:v.duration,paused:v.paused,ended:v.ended,ready:v.readyState,error:v.error?.message}:null;})()})).catch(()=>({closed:true})));
  if(native)console.error(desktopLog.slice(-1500));console.error(e);process.exitCode=1;
}finally{
  await desktopBrowser?.close().catch(()=>{});if(desktop&&desktop.exitCode===null)try{process.kill(-desktop.pid,'SIGTERM');}catch{}
  await browser.close();await room.close();
  await Promise.all([http,https].map(s=>new Promise(r=>{s.close(r);s.closeAllConnections();})));
  await rm(temp,{recursive:true,force:true});
}
