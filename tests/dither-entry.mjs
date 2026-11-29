/* Real loading, then real decoded video. No product-side timer to stage the effect. */
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const base=process.env.WWATCHER_BASE||'http://127.0.0.1:19832';
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
const out='/tmp/wwatcher-dither-entry';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);
 await p.locator('#homeChoice[data-revealed=true]').waitFor();
 await p.screenshot({path:out+'/02-home-revealed.png'});
 await p.getByRole('button',{name:'Начать просмотр',exact:true}).click();
 let releaseVideo,videoRequested;const videoGate=new Promise(r=>releaseVideo=r),videoSeen=new Promise(r=>videoRequested=r);
 const bytes=await readFile(new URL('../public/art/devault-tiles.mp4',import.meta.url));
 await p.route('https://media.example/dither-check.mp4',async route=>{videoRequested();await videoGate;await route.fulfill({status:200,contentType:'video/mp4',headers:{'access-control-allow-origin':'*'},body:bytes});});
 await p.locator('#quickUrl').fill('https://media.example/dither-check.mp4');await p.locator('#watchLink').click();await p.waitForURL(/\/r\//);let requestTimeout;await Promise.race([videoSeen,new Promise((_,reject)=>requestTimeout=setTimeout(()=>reject(new Error('No video request after launch')),15000))]);clearTimeout(requestTimeout);
 await p.locator('.stage-boundary[data-loading] .ars-dither').waitFor();
 await p.screenshot({path:out+'/03-video-skeleton.png'});releaseVideo();
 await p.locator('.stage-boundary[data-revealed=true]:not([data-loading])').waitFor();
 await p.waitForFunction(()=>{const v=document.querySelector('#player video');return v?.currentTime>1.4&&v?.getVideoPlaybackQuality().totalVideoFrames>0;});
 await p.locator('#player video').evaluate(v=>new Promise(resolve=>v.requestVideoFrameCallback(()=>resolve())));
 assert(await p.locator('#player').evaluate(el=>getComputedStyle(el).opacity==='1'&&getComputedStyle(el).visibility==='visible'));
 await p.screenshot({path:out+'/04-video-revealed.png'});
 assert.equal(await p.locator('.stage-skeleton').count(),0);
 assert(await p.locator('#viewingSurface').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
 assert(await p.locator('#roomCompanion').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
 assert.deepEqual(errors,[]);console.log('PASS: real video loading shows library dither skeletons; completion reveals the working home/player; decoded frames; room tray stays in the desktop viewport.');
}finally{await b.close();}
