// Local real WebRTC with Chromium fake microphones. Not a physical microphone, VPN or cross-network test.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createRoomServer} from '../server/index.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const room=createRoomServer();await new Promise(r=>room.server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const results=[],errors=[];let a,b;
const log=(phase,info={})=>{results.push({phase,...info});console.log(JSON.stringify(results.at(-1)));};
try{
 const contexts=await Promise.all([browser.newContext(),browser.newContext(),browser.newContext()]);
 for(const c of contexts)await c.addInitScript(()=>{
  window.testSockets=[];window.testVoiceCalls=[];window.socketCloses=[];
  window.WebSocket=class extends window.WebSocket{constructor(...args){super(...args);window.testSockets.push(this);this.addEventListener('close',e=>window.socketCloses.push({code:e.code,reason:e.reason}));}};
  window.RTCPeerConnection=class extends window.RTCPeerConnection{constructor(...args){super(...args);window.testVoiceCalls.push(this);}};
 });
 [a,b]=await Promise.all(contexts.slice(0,2).map(c=>c.newPage()));
 for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
 const flow=async(p,minimum=0)=>{
  const deadline=Date.now()+15000;
  while(Date.now()<deadline){
   const result=await p.evaluate(async minimum=>{
    for(const pc of window.testVoiceCalls.slice(minimum)){if(pc.connectionState!=='connected')continue;const s=[...(await pc.getStats()).values()],inbound=s.filter(x=>x.type==='inbound-rtp'&&x.kind==='audio'),outbound=s.filter(x=>x.type==='outbound-rtp'&&x.kind==='audio');if(inbound.some(x=>x.packetsReceived>5)&&outbound.some(x=>x.packetsSent>5))return {inbound:inbound.map(x=>({packets:x.packetsReceived,energy:x.totalAudioEnergy})),outbound:outbound.map(x=>({packets:x.packetsSent}))};}return false;
   },minimum);
   if(result)return result;
   await p.waitForTimeout(100);
  }
  throw new Error('No measured bidirectional RTP on the required peer connection');
 };
 const snapshot=p=>p.evaluate(async()=>{
  const pcs=[];for(const pc of window.testVoiceCalls){if(pc.connectionState!=='connected')continue;const stats=[...(await pc.getStats()).values()];pcs.push({state:pc.connectionState,inbound:stats.filter(x=>x.type==='inbound-rtp'&&x.kind==='audio').map(x=>({packets:x.packetsReceived,energy:x.totalAudioEnergy})),outbound:stats.filter(x=>x.type==='outbound-rtp'&&x.kind==='audio').map(x=>({packets:x.packetsSent})),tracks:pc.getSenders().map(s=>s.track?{kind:s.track.kind,enabled:s.track.enabled,state:s.track.readyState}:null)});}return {mic:document.querySelector('#voice').getAttribute('aria-pressed'),audio:[...document.querySelectorAll('audio')].map(x=>({volume:x.volume,muted:x.muted})),pcs};
 });
 const mix=()=>b.locator('#peopleList .peer-mix');
 await a.goto(`http://127.0.0.1:${room.server.address().port}`);await a.locator('#hostChoice').click();await a.waitForURL(/\/r\//);await a.locator('#sourceDialog').waitFor();await a.keyboard.press('Escape');
 await b.goto(a.url());await b.locator('#enterRoom').click();
 if(process.env.VOICE_SIMULTANEOUS==='1')await Promise.all([a,b].map(p=>p.locator('#voice').click()));
 else{await a.locator('#voice').click();await b.locator('#voice').click();}
 const initialRtp=await Promise.all([a,b].map(p=>flow(p)));
 await a.waitForTimeout(1000);for(const p of [a,b])assert.deepEqual(await p.evaluate(()=>window.socketCloses),[]);
 log('two-way-rtp',{simultaneous:process.env.VOICE_SIMULTANEOUS==='1',rtp:initialRtp,host:await snapshot(a),guest:await snapshot(b)});
 await b.locator('#showPeople').click();await mix().locator('input').evaluate(el=>{el.value='45';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await mix().locator('button').click();
 assert.deepEqual(await b.locator('audio').evaluateAll(vs=>vs.map(v=>[v.volume,v.muted])),[[.45,true]]);
 assert.deepEqual(await a.locator('audio').evaluateAll(vs=>vs.map(v=>[v.volume,v.muted])),[[1,false]]);
 const aTracks=await a.evaluate(()=>window.testVoiceCalls.filter(pc=>pc.connectionState==='connected').flatMap(pc=>pc.getSenders().map(s=>s.track?.enabled)).filter(x=>x!==undefined));assert(aTracks.length&&aTracks.every(Boolean));
 log('peer-gain-and-mute-are-local');
 const c=await contexts[2].newPage();await c.goto(a.url());await c.locator('#enterRoom').click();
 await b.waitForFunction(()=>document.querySelectorAll('audio').length===2);
 assert.deepEqual(await b.locator('audio').evaluateAll(vs=>vs.map(v=>[v.volume,v.muted]).sort((a,b)=>a[0]-b[0])),[[.45,true],[1,false]]);
 await b.keyboard.press('Escape');await b.locator('#settingsButton').click();
 const master=b.getByRole('slider',{name:'громкость голоса',exact:true});await master.focus();await master.press('Home');for(let i=0;i<5;i++)await master.press('PageUp');
 await b.waitForFunction(()=>document.querySelector('#voiceVolume').value==='50');
 const gains=await b.locator('audio').evaluateAll(vs=>vs.map(v=>[Number(v.volume.toFixed(3)),v.muted]).sort((a,b)=>a[0]-b[0]));assert.deepEqual(gains,[[.225,true],[.5,false]]);
 assert.equal(await a.locator('audio').first().evaluate(v=>v.volume),1);await b.keyboard.press('Escape');log('third-peer-default-and-master-composition',{gains});
 const beforeReconnect=await Promise.all([a,b].map(p=>p.evaluate(()=>window.testVoiceCalls.length)));
 await b.evaluate(()=>window.testSockets.at(-1).close());await b.waitForFunction(()=>window.testSockets.length>1&&window.testSockets.at(-1).readyState===WebSocket.OPEN);
 const reconnectRtp=await Promise.all([a,b].map((p,i)=>flow(p,beforeReconnect[i])));
 assert.deepEqual(await b.locator('audio').evaluateAll(vs=>vs.map(v=>[Number(v.volume.toFixed(3)),v.muted]).sort((a,b)=>a[0]-b[0])),[[.225,true],[.5,false]]);
 log('voice-reconnect-preserves-peer-mix',{rtp:reconnectRtp,guest:await snapshot(b)});
 await contexts[2].close();await b.waitForFunction(()=>document.querySelectorAll('audio').length===1);
 await b.locator('#voice').click();await b.waitForFunction(()=>document.querySelector('#voice').getAttribute('aria-pressed')==='false'&&window.testVoiceCalls.filter(pc=>pc.connectionState==='connected').every(pc=>pc.getSenders().every(s=>!s.track)));
 assert.equal(await a.locator('#voice').getAttribute('aria-pressed'),'true');
 await b.locator('#voice').click();await Promise.all([a,b].map(p=>flow(p)));log('microphone-stop-and-reenable');
 await b.reload();await b.waitForFunction(()=>document.querySelectorAll('audio').length===1);
 assert.equal(await b.locator('#voice').getAttribute('aria-pressed'),'false');
 assert.deepEqual(await b.locator('audio').evaluateAll(vs=>vs.map(v=>[Number(v.volume.toFixed(3)),v.muted])),[[.225,true]]);
 await b.locator('#showPeople').click();assert.equal(await mix().locator('input').inputValue(),'45');assert.equal(await mix().locator('button').getAttribute('aria-pressed'),'true');await b.keyboard.press('Escape');
 await b.locator('#voice').click();await Promise.all([a,b].map(p=>flow(p)));log('reload-restores-mix-without-auto-enabling-microphone');
 const denied=await browser.newContext();await denied.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('test denial','NotAllowedError');};});
 const d=await denied.newPage();await d.goto(a.url());await d.locator('#enterRoom').click();await d.locator('#voice').click();
 await d.waitForFunction(()=>document.querySelector('#voiceStatus').textContent.includes('микрофон недоступен'));
 assert.equal(await d.locator('#voice').getAttribute('aria-pressed'),'false');await denied.close();log('simulated-permission-denial-is-recoverable');
 assert.deepEqual(errors,[]);log('PASS',{fakeMicrophones:true,sameMachine:true,crossNetwork:false,physicalDevices:false});
}catch(e){for(const [name,p] of [['host',a],['guest',b]])if(p&&!p.isClosed())console.error(name,JSON.stringify(await p.evaluate(async()=>({status:document.querySelector('#voiceStatus')?.textContent,sockets:window.socketCloses,pcs:await Promise.all(window.testVoiceCalls.map(async pc=>({connection:pc.connectionState,signaling:pc.signalingState,ice:pc.iceConnectionState,transceivers:pc.getTransceivers().map(t=>({mid:t.mid,direction:t.direction,current:t.currentDirection,stopped:t.stopped,track:t.sender.track?{enabled:t.sender.track.enabled,muted:t.sender.track.muted,state:t.sender.track.readyState}:null})),stats:[...(await pc.getStats()).values()].filter(s=>['inbound-rtp','outbound-rtp','media-source','media-playout'].includes(s.type)).map(s=>({type:s.type,kind:s.kind,mediaType:s.mediaType,packetsReceived:s.packetsReceived,packetsSent:s.packetsSent,bytesSent:s.bytesSent,totalAudioEnergy:s.totalAudioEnergy}))})))})).catch(()=>({closed:true}))));console.error(e);process.exitCode=1;}
finally{await browser.close();await room.close();}
