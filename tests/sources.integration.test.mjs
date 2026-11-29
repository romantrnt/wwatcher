// Opt in: WWATCHER_LIVE_SOURCES=drive,vk WWATCHER_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node --test tests/sources.integration.test.mjs
// Use a running wwatcher at WWATCHER_BASE_URL (default http://127.0.0.1:8787).
import {test} from 'node:test';
import assert from 'node:assert/strict';
const examples={
  youtube:'https://www.youtube.com/watch?v=M7lc1UVf-VE', // Official IFrame API example.
  rutube:'https://rutube.ru/video/62e86d1b2150c29bc46d8115604633ef/', // Public Big Buck Bunny.
  vk:'https://vkvideo.ru/video-233135040_456239150', // Linked by vk.company.ru/ru/press/releases/12491/.
  hls:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', // hls.js README example.
  drive:'https://drive.google.com/file/d/1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe/view?usp=sharing', // Public small.mp4: sites.google.com/view/call2027ry/resources/using-google-drive
};
const selected=process.env.WWATCHER_LIVE_SOURCES?.split(',')||[];
for(const [name,url] of Object.entries(examples))test(`live ${name}: two browsers play, pause, seek and resume through room UI`,{skip:!selected.includes(name)&&!selected.includes('all'),timeout:100000},async t=>{
  const {chromium}=await import(process.env.WWATCHER_PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch({executablePath:process.env.WWATCHER_CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const network=[];let host,guest;
  try {
    host=await browser.newPage();guest=await browser.newPage();
    for(const page of [host,guest]) {
      page.on('requestfailed',r=>network.push({url:new URL(r.url()).origin+new URL(r.url()).pathname,error:r.failure()?.errorText}));
      page.on('response',async r=>{if(r.status()>=400){const item={url:new URL(r.url()).origin+new URL(r.url()).pathname,status:r.status()};network.push(item);if(new URL(r.url()).pathname.includes('/drive/'))try{item.reason=(await r.json()).error;}catch{}}});
    }
    const ready=async page=>{
      await page.waitForFunction(()=>!document.querySelector('#toggle').disabled||document.querySelector('#stageTitle').textContent==='видео не открылось',null,{timeout:35000});
      assert.equal(await page.locator('#toggle').isEnabled(),true,await page.locator('#stageHint').textContent());
    };
    const position=page=>page.locator('#seek').evaluate(el=>Number(el.value));
    const frames=async page=>{
      const result=[];
      for(const frame of page.frames())try{result.push(...await frame.locator(frame===page.mainFrame()?'#player video':'video').evaluateAll(vs=>vs.map(v=>({time:v.currentTime,paused:v.paused,ready:v.readyState,frames:v.getVideoPlaybackQuality().totalVideoFrames}))));}catch{}
      return result;
    };
    await host.goto(process.env.WWATCHER_BASE_URL||'http://127.0.0.1:8787');
    await host.getByRole('button',{name:'Начать просмотр',exact:true}).click();await host.locator('#hostChoice').click();await host.waitForURL(/\/r\//);await host.locator('#chooseVideo').click();await host.locator('#sourceDialog').waitFor();await host.locator('#sourceUrl').fill(url);await host.locator('#sourceForm button[name=open]').click();
    await guest.goto(host.url());await guest.locator('#enterRoom').click();await Promise.all([ready(host),ready(guest)]);if(await host.locator('#toggle').getAttribute('aria-label')==='Пауза')await host.locator('#toggle').click();
    // The public Drive fixture is only 5.568 seconds long: let both copies buffer before play.
    if(name==='drive')await Promise.all([host,guest].map(page=>page.waitForFunction(()=>{const v=document.querySelector('#player video');return v&&v.readyState>=3&&v.buffered.length===1&&v.buffered.start(0)<.1&&v.buffered.end(0)>=v.duration-.1;},null,{timeout:30000})));
    // Muting grants the guest a local gesture before remote playback begins.
    await guest.locator('#mute').click();
    await host.locator('#toggle').click();
    await guest.waitForFunction(()=>!document.querySelector('#unlock').hidden||Number(document.querySelector('#seek').value)>.2,null,{timeout:8000});
    const unlock=guest.locator('#unlock');
    if(await unlock.isVisible())await unlock.click();
    const duration=Number(await host.locator('#seek').getAttribute('max'));
    // Provider readiness precedes media buffering; require progress instead of assuming a two-second cold start.
    await Promise.all([host,guest].map(page=>page.waitForFunction(()=>Number(document.querySelector('#seek').value)>1,null,{timeout:25000})));
    await host.waitForTimeout(Math.min(400,duration*1000/10));
    const before=await Promise.all([position(host),position(guest)]),media=await Promise.all([frames(host),frames(guest)]);
    t.diagnostic(JSON.stringify({phase:'playing',positions:before,media}));
    assert(before.every(p=>p>1),'both room timelines must advance');
    assert(media.every(vs=>vs.some(v=>!v.paused&&v.frames>10)),'both browsers must decode frames');
    await host.locator('#toggle').click();
    const target=Math.min(10,duration/2);
    await host.locator('#seek').evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},target);
    await host.waitForTimeout(2200);
    const paused=await Promise.all([position(host),position(guest)]);
    await host.waitForTimeout(1000);
    const stable=await Promise.all([position(host),position(guest)]);
    t.diagnostic(JSON.stringify({phase:'paused-seek',target,positions:paused,stable}));
    assert(paused.every(p=>Math.abs(p-target)<1),'seek must reach both participants');
    assert(stable.every((p,i)=>Math.abs(p-paused[i])<.5),'pause must hold both timelines');
    await host.locator('#toggle').click();
    await Promise.all([host,guest].map((page,i)=>page.waitForFunction(anchor=>Number(document.querySelector('#seek').value)>anchor+1,stable[i],{timeout:8000})));
    const resumed=await Promise.all([position(host),position(guest)]);
    assert(resumed.every((p,i)=>p>stable[i]+1),'both participants must resume');
    t.diagnostic(JSON.stringify({phase:'resumed',positions:resumed}));
  }finally{
    for(const page of [host,guest])if(page&&!page.isClosed())t.diagnostic(JSON.stringify(await page.evaluate(()=>({stage:document.querySelector('#stageTitle')?.textContent,hint:document.querySelector('#stageHint')?.textContent,note:document.querySelector('#playbackNote')?.textContent,video:(()=>{const v=document.querySelector('#player video');return v?{time:v.currentTime,duration:v.duration,paused:v.paused,ended:v.ended,ready:v.readyState,frames:v.getVideoPlaybackQuality().totalVideoFrames,buffered:Array.from({length:v.buffered.length},(_,i)=>[v.buffered.start(i),v.buffered.end(i)])}:null;})()})).catch(()=>({closed:true}))));
    t.diagnostic(JSON.stringify({network}));await browser.close();
  }
});
