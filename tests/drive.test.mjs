import test from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {createRoomServer,validateSource} from '../server/index.mjs';
import {createDriveRelay,DRIVE_LIMITS,parseRange,trustedDriveURL} from '../server/drive.mjs';
const fileId='1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe';
const publicURL=`https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
const media=Buffer.alloc(256,65);media.write('ftypisom',4);
function videoResponse(range,bytes=media) {
  const {start,end}=parseRange(range,bytes.length);
  return new Response(bytes.subarray(start,end+1),{status:206,headers:{'Content-Type':'video/mp4','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${bytes.length}`}});
}
async function setup(t,options={}) {
  const calls=[];
  const app=createRoomServer({...options,driveFetch:options.driveFetch||((url,opts)=>{calls.push({url,opts});return Promise.resolve(videoResponse(opts.headers.Range));})});
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());
  const base=`http://127.0.0.1:${app.server.address().port}`;
  const room=await (await fetch(base+'/api/rooms',{method:'POST'})).json();
  const ws=new WebSocket(base.replace('http:','ws:')+`/ws?room=${room.roomId}&token=${room.memberToken}`);
  const queue=[],waiting=[];
  ws.on('message',raw=>{const m=JSON.parse(raw);const i=waiting.findIndex(x=>x.type===m.type);if(i>=0){const [w]=waiting.splice(i,1);clearTimeout(w.timer);w.resolve(m);}else queue.push(m);});
  const next=type=>{const i=queue.findIndex(m=>m.type===type);if(i>=0)return Promise.resolve(queue.splice(i,1)[0]);return new Promise((resolve,reject)=>waiting.push({type,resolve,timer:setTimeout(()=>reject(new Error('missing '+type)),1000)}));};
  await next('welcome');
  async function source(url=publicURL){ws.send(JSON.stringify({type:'set-source',source:{type:'drive',url,id:'forged'}}));return next('state');}
  await source();
  const mint=()=>fetch(`${base}/api/rooms/${room.roomId}/drive`,{method:'POST',headers:{Authorization:'Bearer '+room.memberToken}});
  const ticket=await (await mint()).json();
  return {app,base,room,ws,next,source,mint,ticket,calls,url:base+ticket.url};
}
test('Drive canonical server source derives ID from public URL and rejects wrong hosts',()=>{
  assert.equal(validateSource({type:'drive',url:publicURL,id:'forged'}).id,fileId);
  for(const url of ['https://evil.test/file/d/'+fileId,'http://drive.google.com/file/d/'+fileId,'https://drive.google.com/file/d/abc','https://drive.google.com/drive/folders/'+fileId])assert.throws(()=>validateSource({type:'drive',url}));
});
test('relay range parser supports suffix/open bounds and rejects multipart/overflow',()=>{
  assert.deepEqual(parseRange('bytes=10-19',256),{start:10,end:19});
  assert.deepEqual(parseRange('bytes=-12',256),{start:244,end:255});
  assert.deepEqual(parseRange('bytes=250-',256),{start:250,end:255});
  assert.deepEqual(parseRange('bytes=0-',256,64),{start:0,end:63});
  for(const r of ['bytes=2-1','bytes=256-','bytes=-0','bytes=0-1,4-5','items=0-2','bytes=999999999999999999999-'])assert.throws(()=>parseRange(r,256));
  for(const u of ['http://drive.google.com/a','https://drive.google.com.evil.test/a','https://drive.google.com:444/a','https://user@drive.google.com/a','https://accounts.google.com/a','https://127.0.0.1/a','https://other.googleusercontent.com/a'])assert.throws(()=>trustedDriveURL(u));
});
test('room member receives short ticket; real Range bytes and suffix are preserved',async t=>{
  let now=100000;const s=await setup(t,{now:()=>now});
  assert.equal(s.ticket.expires,now+300000);
  assert.deepEqual(await (await s.mint()).json(),s.ticket);
  const r=await fetch(s.url,{headers:{Range:'bytes=12-21',Cookie:'account=not-forwarded',Authorization:'Bearer not-forwarded'}});
  assert.equal(r.status,206);assert.equal(r.headers.get('content-range'),'bytes 12-21/256');assert.equal(r.headers.get('content-type'),'video/mp4');
  assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('set-cookie'),null);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),media.subarray(12,22));
  const short=await fetch(s.url,{headers:{Range:'bytes=0-3'}});assert.equal(short.status,206);assert.deepEqual(Buffer.from(await short.arrayBuffer()),media.subarray(0,4));
  const suffix=await fetch(s.url,{headers:{Range:'bytes=-12'}});assert.equal(suffix.headers.get('content-range'),'bytes 244-255/256');assert.equal((await suffix.arrayBuffer()).byteLength,12);
  const full=await fetch(s.url);assert.equal(full.status,200);assert.equal(full.headers.get('content-range'),null);assert.deepEqual(Buffer.from(await full.arrayBuffer()),media);
  for(const {url,opts} of s.calls){assert.equal(new URL(url).hostname,'drive.usercontent.google.com');assert.equal(new URL(url).searchParams.get('id'),fileId);assert.equal(opts.redirect,'manual');assert.equal(opts.credentials,'omit');assert.equal(opts.headers.Cookie,undefined);assert.equal(opts.headers.Authorization,undefined);}
  now+=300001;assert.equal((await fetch(s.url)).status,403);
});
test('tickets cannot access other files/rooms and invalidate on source change or disconnect',async t=>{
  const s=await setup(t);const count=s.calls.length;
  assert.equal((await fetch(s.url.replace(fileId,'A'.repeat(33)))).status,403);
  assert.equal((await fetch(s.url.replace(s.room.roomId,'B'.repeat(24)))).status,404);
  assert.equal((await fetch(s.url+'&url=https://evil.test/')).status,403);
  assert.equal((await fetch(s.url,{headers:{Origin:'https://evil.test'}})).status,403);
  assert.equal(s.calls.length,count);
  await s.source();assert.equal((await fetch(s.url)).status,403);
  const fresh=await (await s.mint()).json();
  await new Promise(r=>{s.ws.once('close',r);s.ws.close();});
  assert.equal((await fetch(s.base+fresh.url)).status,403);
  assert.equal((await s.mint()).status,403);
});
test('mint requires connected membership and malformed Range never reaches Google',async t=>{
  const s=await setup(t);const path=`${s.base}/api/rooms/${s.room.roomId}/drive`;
  assert.equal((await fetch(path,{method:'POST'})).status,403);
  assert.equal((await fetch(path,{method:'POST',headers:{Authorization:'Bearer '+'Z'.repeat(24)}})).status,403);
  assert.equal((await fetch(path)).status,405);
  const count=s.calls.length;
  const r=await fetch(s.url,{headers:{Range:'bytes=0-1,4-5'}});assert.equal(r.status,416);assert.equal(s.calls.length,count);
  const unsat=await fetch(s.url,{headers:{Range:'bytes=999-'}});assert.equal(unsat.status,416);assert.equal(unsat.headers.get('content-range'),'bytes */256');
});
test('Google access/confirmation/HTML and forged video are denied before response video headers',async t=>{
  for(const make of [()=>new Response('private',{status:403}),()=>new Response('<html>sign in</html>',{headers:{'Content-Type':'text/html'}}),()=>videoResponse('bytes=0-31',Buffer.from('<html>'+'.'.repeat(250)))]) {
    const s=await setup(t,{driveFetch:async()=>make()});const r=await fetch(s.url);
    assert.equal(r.status,403);assert.match(r.headers.get('content-type'),/json/);assert.equal((await r.json()).error,'drive_access');
  }
});
test('redirects are manual, exact-host HTTPS checked on every hop, with a finite cap',async t=>{
  let hops=0;const s=await setup(t,{driveFetch:async(url,opts)=>{
    hops++;if(new URL(url).hostname==='drive.usercontent.google.com')return new Response(null,{status:302,headers:{Location:'https://drive.google.com/uc?id='+fileId}});
    return videoResponse(opts.headers.Range);
  }});
  assert.equal((await fetch(s.url)).status,200);assert.equal(hops,4);
  for(const location of ['https://evil.test/media.mp4','http://drive.google.com/a','https://accounts.google.com/login','https://drive.usercontent.google.com:444/file']){
    let count=0;const bad=await setup(t,{driveFetch:async()=>{count++;return new Response(null,{status:302,headers:{Location:location}});}});
    assert.equal((await fetch(bad.url)).status,502);assert.equal(count,1);
  }
  let count=0;const loop=await setup(t,{driveFetch:async()=>{count++;return new Response(null,{status:302,headers:{Location:'https://drive.google.com/uc'}});}});
  assert.equal((await fetch(loop.url)).status,502);assert.equal(count,4);
});
test('oversize files, ignored ranges and lying content length fail closed',async t=>{
  for(const [status,make] of [
    [413,()=>new Response(media.subarray(0,32),{status:206,headers:{'Content-Type':'video/mp4','Content-Length':'32','Content-Range':`bytes 0-31/${DRIVE_LIMITS.fileBytes+1}`}})],
    [416,()=>new Response(media.subarray(0,32),{status:206,headers:{'Content-Type':'video/mp4','Content-Length':'32','Content-Range':`bytes 0-31/${DRIVE_LIMITS.rangeBytes+1}`}})],
    [502,()=>new Response(media,{headers:{'Content-Type':'video/mp4','Content-Length':String(media.length)}})],
    [502,()=>new Response(media,{status:206,headers:{'Content-Type':'video/mp4','Content-Length':'32','Content-Range':'bytes 0-31/256'}})]
  ]){
    const s=await setup(t,{driveFetch:async()=>make()});const r=await fetch(s.url);assert.equal(r.status,status);assert.match(r.headers.get('content-type'),/json/);
  }
});
test('Drive room rate survives ticket reissue attempts',async t=>{
  const s=await setup(t);
  for(let i=0;i<119;i++)assert.equal((await s.mint()).status,200);
  assert.equal((await s.mint()).status,429);assert.equal(s.calls.length,0);
});
test('relay caps concurrent streams and aborts slow upstream with a finite timeout',async t=>{
  const {createServer}=await import('node:http');
  let started;const pending=new Promise(resolve=>started=resolve);
  const relay=createDriveRelay({limits:{...DRIVE_LIMITS,streams:1,roomStreams:1,timeoutMs:100},fetchUpstream:(_url,{signal})=>new Promise((resolve,reject)=>{started();signal.addEventListener('abort',()=>reject(signal.reason),{once:true});})});
  const server=createServer(async(req,res)=>{try{await relay(req,res,{fileId,roomId:'room',authorized:()=>true});}catch(e){res.writeHead(e.status||502);res.end(e.code);}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
  const url=`http://127.0.0.1:${server.address().port}`;
  const first=fetch(url);await pending;
  assert.equal((await fetch(url)).status,429);
  const timeout=await first;assert.equal(timeout.status,504);assert.equal((await timeout.json()).error,'drive_timeout');
});
