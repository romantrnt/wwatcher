// Compare official top-level embeds with the real room entry; no TLS/network bypass.
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
import {resolveSource} from '../public/sources.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const app=createRoomServer();await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${app.server.address().port}`;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const samples=(process.env.VK_SAMPLES||'-233135040_456239150,-139800725_456239872,-22822305_456241864').split(',');
const clean=u=>{const p=new URL(u);return p.origin+p.pathname;};
try{for(const id of samples){
 const result={id,realExternal:true,modes:[]};
 for(const mode of (process.env.VK_MODES||'official-embed,official-iframe,official-sdk,wwatcher').split(',')){
  const c=await browser.newContext(),p=await c.newPage(),pending=new Map(),failures=[],errors=[],responses=[];
  await c.addInitScript(()=>{window.vkMessages=[];window.addEventListener('message',e=>{let host;try{host=new URL(e.origin).hostname;}catch{return;}if(!/^(?:www\.)?vk(video)?\.(ru|com)$/.test(host))return;let d=e.data;try{if(typeof d==='string')d=JSON.parse(d);}catch{}const event=d?.event||d?.type||d?.method;window.vkMessages.push({origin:e.origin,event:typeof event==='string'?event.slice(0,80):null});if(window.vkMessages.length>100)window.vkMessages.shift();});});
  p.on('request',r=>pending.set(r,Date.now()));p.on('requestfinished',r=>pending.delete(r));p.on('requestfailed',r=>{pending.delete(r);failures.push({url:clean(r.url()),error:r.failure()?.errorText});});p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.request().isNavigationRequest()||r.status()>=400)responses.push({url:clean(r.url()),status:r.status()});});
  const start=Date.now();let navigationError;
  try{if(mode==='official-embed')await p.goto(resolveSource(`https://vkvideo.ru/video${id}`).url,{waitUntil:'domcontentloaded',timeout:20000});else if(mode==='official-iframe'||mode==='official-sdk'){
   await p.goto(origin);await p.setContent('<body></body>');
   if(mode==='official-sdk')await p.addScriptTag({url:'https://vkvideo.ru/js/api/videoplayer.js'});
   await p.evaluate(({url,sdk})=>{const f=document.createElement('iframe');f.src=url;f.allow='autoplay; encrypted-media; fullscreen';f.width=800;f.height=450;document.body.append(f);if(sdk){window.vkControl=window.VK.VideoPlayer(f);window.vkControl.on('inited',()=>{window.vkControl.mute();window.vkControl.play();});}}, {url:resolveSource(`https://vkvideo.ru/video${id}`).url,sdk:mode==='official-sdk'});
  }else{
   await p.goto(origin);await p.locator('#hostChoice').click();await p.waitForURL(/\/r\//);await p.locator('#sourceUrl').fill(`https://vkvideo.ru/video${id}`);await p.locator('#sourceForm button[name=open]').click();
  }}catch(e){navigationError=e.message;}
  await p.waitForTimeout(Math.max(0,40000-(Date.now()-start)));
  const frames=[];for(const f of p.frames())try{frames.push({url:clean(f.url()),...await f.evaluate(()=>({ready:document.readyState,bodyLength:document.body?.textContent.length,text:document.body?.innerText.slice(0,700),messages:window.vkMessages,videos:[...document.querySelectorAll('video')].map(v=>({time:v.currentTime,ready:v.readyState,duration:v.duration,frames:v.getVideoPlaybackQuality().totalVideoFrames}))}))});}catch{}
  result.modes.push({mode,navigationError,frames,responses,failures,errors,pending:[...pending].map(([r,t])=>({url:clean(r.url()),elapsedMs:Date.now()-t}))});await c.close();
 }
 console.log(JSON.stringify(result));
}}finally{await browser.close();await app.close();}
