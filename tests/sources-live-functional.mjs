// Real external sources, never fixtures. REAL_SOURCES=all PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/sources-live-functional.mjs
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const names=(process.env.REAL_SOURCES||'').split(',');
if(!process.env.REAL_SOURCES)throw new Error('Opt in explicitly with REAL_SOURCES=all or a provider list.');
const cases={youtube:'https://www.youtube.com/watch?v=M7lc1UVf-VE',rutube:'https://rutube.ru/video/62e86d1b2150c29bc46d8115604633ef/',vk:'https://vkvideo.ru/video-233135040_456239150',drive:'https://drive.google.com/file/d/1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe/view',direct:'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',hls:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'};
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${app.server.address().port}`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
let failures=0;
const clean=url=>{const u=new URL(url);return u.origin+u.pathname;};
try{
 for(const [name,url] of Object.entries(cases)){
  if(!names.includes('all')&&!names.includes(name))continue;
  const contexts=await Promise.all([browser.newContext(),browser.newContext()]);const network=[],errors=[];
  const result={provider:name,url,realExternal:true};let host,guest;
  try{
   for(const c of contexts)await c.addInitScript(()=>{window.testState=null;window.WebSocket=class extends window.WebSocket{constructor(...args){super(...args);this.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.state)window.testState=m.state;});}};window.rutubeEvents=[];window.addEventListener('message',e=>{if(e.origin!=='https://rutube.ru')return;try{const m=typeof e.data==='string'?JSON.parse(e.data):e.data;if(['player:adStart','player:adEnd','player:rollState','player:changeState'].includes(m?.type)){window.rutubeEvents.push({type:m.type,state:m.data?.state});if(window.rutubeEvents.length>40)window.rutubeEvents.shift();}}catch{}});});
   [host,guest]=await Promise.all(contexts.map(c=>c.newPage()));const pages=[host,guest];
   for(const p of pages){p.on('requestfailed',r=>network.push({url:clean(r.url()),error:r.failure()?.errorText}));p.on('response',async r=>{if(r.status()>=400){const item={url:clean(r.url()),status:r.status()};network.push(item);if(new URL(r.url()).origin===origin&&r.url().includes('/drive/'))try{item.reason=(await r.json()).error;}catch{}}});p.on('pageerror',e=>errors.push(e.message));}
   const ready=async p=>{await p.waitForFunction(()=>!document.querySelector('#toggle').disabled||!document.querySelector('#sourceRecovery').hidden,null,{timeout:30000});assert.equal(await p.locator('#toggle').isEnabled(),true,await p.locator('#stageHint').textContent());};
   const position=p=>p.locator('#seek').evaluate(v=>Number(v.value));
   const samples=async p=>{const videos=[];for(const f of p.frames())try{videos.push(...await f.locator('video').evaluateAll(vs=>vs.filter(v=>v.offsetWidth&&v.offsetHeight).map(v=>({time:v.currentTime,duration:v.duration,paused:v.paused,ready:v.readyState,frames:v.getVideoPlaybackQuality().totalVideoFrames}))));}catch{}return videos;};
   await host.goto(origin);await host.locator('#hostChoice').click();await host.waitForURL(/\/r\//);
   await host.locator('#sourceUrl').fill(url);await host.locator('#sourceForm button[name=open]').click();await ready(host);
   await host.waitForFunction(()=>window.testState?.playing===true);
   await host.locator('#toggle').click();
   await host.waitForFunction(()=>window.testState?.playing===false);
   await guest.goto(host.url());await guest.locator('#enterRoom').click();await ready(guest);
   await host.locator('#mute').click();await guest.locator('#mute').click();
   if(name==='drive')await Promise.all(pages.map(p=>p.waitForFunction(()=>{const v=document.querySelector('video');return v&&v.readyState>=3&&v.buffered.length===1&&v.buffered.start(0)<.1&&v.buffered.end(0)>=v.duration-.1;},null,{timeout:30000})));
   await host.locator('#toggle').click();
   let playing;
   await Promise.all(pages.map(p=>p.waitForFunction(()=>Number(document.querySelector('#seek').max)>0,null,{timeout:12000})));
   const durations=await Promise.all(pages.map(p=>p.locator('#seek').evaluate(el=>Number(el.max))));
   for(let i=0;i<(name==='rutube'?90:16);i++){
    for(const p of pages)if(await p.locator('#unlock').isVisible())await p.locator('#unlock').click();
    playing=await Promise.all(pages.map(samples));
    if(playing.every((vs,index)=>vs.some(v=>!v.paused&&v.time>.3&&v.frames>5&&Math.abs(v.duration-durations[index])<Math.max(2,durations[index]*.01))))break;
    await host.waitForTimeout(500);
   }
   result.playing=playing;
   assert(playing.every((vs,index)=>vs.some(v=>!v.paused&&v.time>.3&&v.frames>5&&Math.abs(v.duration-durations[index])<Math.max(2,durations[index]*.01))),'both clients must decode the main video; advertisements do not count');
   await host.locator('#toggle').click();await host.waitForTimeout(700);
   const stopped=await Promise.all(pages.map(position));await host.waitForTimeout(500);const stable=await Promise.all(pages.map(position));
   assert(stable.every((p,i)=>Math.abs(p-stopped[i])<.5),'pause must hold both timelines');
   const d=Number(await host.locator('#seek').getAttribute('max')),target=Math.min(10,d/3);
   await host.locator('#seek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},target);
   await Promise.all(pages.map(p=>p.waitForFunction(t=>Math.abs(Number(document.querySelector('#seek').value)-t)<.5,target,{timeout:10000})));
   result.seek=await Promise.all(pages.map(position));
   await host.locator('#toggle').click();
   await Promise.all(pages.map(p=>p.waitForFunction(t=>Number(document.querySelector('#seek').value)>t+.5,target,{timeout:10000})));
   result.resumed=await Promise.all(pages.map(samples));assert.deepEqual(errors,[]);result.status='passed';
  }catch(e){failures++;result.status='not_verified';result.failure=e.message;result.ui=[];for(const p of [host,guest])if(p&&!p.isClosed())result.ui.push(await p.evaluate(()=>({stage:document.querySelector('#stageTitle')?.textContent,hint:document.querySelector('#stageHint')?.textContent,note:document.querySelector('#playbackNote')?.textContent,rutubeEvents:window.rutubeEvents})).catch(()=>({closed:true})));}
  finally{result.network=network;result.pageErrors=errors;console.log(JSON.stringify(result));await Promise.all(contexts.map(c=>c.close()));}
 }
}finally{await browser.close();await app.close();}
if(failures)process.exitCode=1;
