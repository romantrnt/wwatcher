// One real client per device/network. See HTTPS-ACCEPTANCE.md; this does not simulate external networks.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const {TARGET_URL,CDP_ENDPOINT,INTEGRATION_SHA,FRONTEND_SHA,CLIENT_LABEL,NETWORK_LABEL}=process.env;
assert(TARGET_URL&&new URL(TARGET_URL).protocol==='https:','TARGET_URL must be the agreed HTTPS candidate room');
for(const [key,value] of Object.entries({CDP_ENDPOINT,INTEGRATION_SHA,FRONTEND_SHA,CLIENT_LABEL,NETWORK_LABEL}))assert(value,`${key} is required`);
assert(/^[a-f0-9]{40}$/.test(INTEGRATION_SHA)&&/^[a-f0-9]{40}$/.test(FRONTEND_SHA),'Record full reviewed candidate SHAs');
const seconds=Number(process.env.CHECK_SECONDS||90);assert(seconds>=30&&seconds<=600);
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.connectOverCDP(CDP_ENDPOINT);
try{
 const context=browser.contexts()[0];assert(context,'Open the native/browser client first');
 await context.addInitScript(()=>{
  const Original=window.RTCPeerConnection;window.acceptanceDocument=crypto.randomUUID();window.acceptancePeers=[];
  window.RTCPeerConnection=class extends Original{constructor(config,...rest){super(config,...rest);window.acceptancePeers.push(this);}};
 });
 const page=context.pages().find(p=>p.url().startsWith(new URL(TARGET_URL).origin))||context.pages()[0];assert(page,'No client page');
 await page.goto(TARGET_URL,{waitUntil:'domcontentloaded'}); // Existing client, normal TLS validation.
 console.error('Join the agreed room and enable microphones on both devices. Exercise play/pause/seek, local mixer and reconnect during the observation window.');
 const snapshots=[];
 for(let t=0;t<=seconds;t+=5){
  const state=await page.evaluate(async()=>{
   const peers=[];
   for(const [index,pc] of (window.acceptancePeers||[]).entries()){
    const stats=await pc.getStats(),audio={sent:0,received:0,energy:0},route=[];
    stats.forEach(s=>{if((s.kind||s.mediaType)==='audio'){if(s.type==='outbound-rtp')audio.sent+=s.packetsSent||0;if(s.type==='inbound-rtp'){audio.received+=s.packetsReceived||0;audio.energy+=s.totalAudioEnergy||0;}}
     if(s.type==='transport'&&s.selectedCandidatePairId){const pair=stats.get(s.selectedCandidatePairId),local=stats.get(pair?.localCandidateId),remote=stats.get(pair?.remoteCandidateId);route.push({localType:local?.candidateType,remoteType:remote?.candidateType,protocol:local?.protocol,relayProtocol:local?.relayProtocol});}});
    peers.push({id:`${window.acceptanceDocument}:${index}`,state:pc.connectionState,audio,route});
   }
   const video=[];for(const v of document.querySelectorAll('video'))video.push({time:v.currentTime,paused:v.paused,frames:v.getVideoPlaybackQuality().totalVideoFrames});
   return {peers,video,visibility:document.visibilityState};
  });snapshots.push({elapsed:t,...state});if(t<seconds)await page.waitForTimeout(5000);
 }
 const verified=[];
 for(const last of snapshots.at(-1).peers){if(last.state!=='connected')continue;const samples=snapshots.flatMap(s=>s.peers.filter(p=>p.id===last.id&&p.state==='connected'));if(samples.length<2)continue;const a=samples[0].audio,b=samples.at(-1).audio;if(b.sent-a.sent>5&&b.received-a.received>5)verified.push({id:last.id,sentDelta:b.sent-a.sent,receivedDelta:b.received-a.received,energyDelta:b.energy-a.energy,route:last.route});}
 const relay=verified.some(p=>p.route.some(r=>r.localType==='relay'||r.remoteType==='relay'));
 console.log(JSON.stringify({origin:new URL(TARGET_URL).origin,integrationSha:INTEGRATION_SHA,frontendSha:FRONTEND_SHA,clientLabel:CLIENT_LABEL,networkLabel:NETWORK_LABEL,labelsAreOperatorSupplied:true,verifiedBidirectionalPeers:verified,relayObserved:relay,snapshots}));
 assert(verified.length,'No connected peer with increasing inbound AND outbound audio packets');
 if(process.env.REQUIRE_RELAY==='1')assert(relay,'TURN relay was required but no selected relay candidate was observed');
}finally{await browser.close();}
